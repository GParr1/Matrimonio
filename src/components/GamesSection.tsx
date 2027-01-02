import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Camera,
  Coins,
  Flower2,
  KeyRound,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { DEFAULT_DEMO_TABLES, WEDDING_CONFIG } from '../config/weddingConfig';
import { useInvite } from '../context/InviteContext';
import type { GameScoreRecord, RunnerCharacter, WeddingTable } from '../types/wedding';
import { findAssignedTableForGuest } from '../utils/tableauMatcher';
import {
  aggregateGuestLeaderboard,
  aggregateTableLeaderboard,
  buildGameScorePayload,
  calculateMissionPoints,
  loadLocalGameProgress,
  sanitizeMissionIds,
  saveLocalGameProgress,
  type LocalGameProgress,
} from '../utils/gameLeaderboard';
import { PhotoHuntGame } from './Games/PhotoHuntGame';
import { CoinPlatformerGame } from './Games/CoinPlatformerGame';
import { CoupleRunnerGame } from './Games/CoupleRunnerGame';
import { BouquetTossGame } from './Games/BouquetTossGame';
import { TableLeaderboard } from './Games/TableLeaderboard';

type GameTab = 'caccia' | 'monete' | 'corsa' | 'bouquet' | 'classifica';

function parseInitialTab(value: string | null): GameTab {
  if (value === 'monete' || value === 'agrumi') return 'monete';
  if (value === 'corsa' || value === 'bouquet' || value === 'classifica' || value === 'caccia') {
    return value;
  }
  return 'caccia';
}

export function GamesSection() {
  const { invitation, localRsvp, openModal } = useInvite();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState<GameTab>(() =>
    parseInitialTab(searchParams.get('tab'))
  );
  const [progress, setProgress] = useState<LocalGameProgress>(() => loadLocalGameProgress());
  const [muted, setMuted] = useState(false);

  const [tables, setTables] = useState<WeddingTable[]>([]);
  const [scores, setScores] = useState<GameScoreRecord[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(true);
  const [syncNotice, setSyncNotice] = useState('');

  // Keep activeTab synced when URL query param changes
  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab) {
      setActiveTab(parseInitialTab(paramTab));
    }
  }, [searchParams]);

  const panelRef = useRef<HTMLDivElement>(null);

  const handleSelectTab = (tab: GameTab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
    window.requestAnimationFrame(() => {
      const el = panelRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      if (typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  // Load tables once for table selector & auto-matching
  useEffect(() => {
    let active = true;
    async function loadTables() {
      try {
        const [{ collection, getDocs, limit, orderBy, query }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('../lib/firebase'),
        ]);
        const q = query(collection(db, 'tables'), orderBy('ordine', 'asc'), limit(40));
        const snap = await getDocs(q);
        if (!active) return;
        if (!snap.empty) {
          setTables(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<WeddingTable, 'id'>),
            }))
          );
        } else {
          setTables(DEFAULT_DEMO_TABLES);
        }
      } catch {
        if (active) setTables(DEFAULT_DEMO_TABLES);
      }
    }
    void loadTables();
    return () => {
      active = false;
    };
  }, []);

  // Auto-match assigned table from Tableau when available
  const assignedTable = useMemo(() => {
    if (!invitation || tables.length === 0) return null;
    return findAssignedTableForGuest(tables, invitation, localRsvp);
  }, [invitation, localRsvp, tables]);

  const effectiveTable = useMemo(() => {
    if (assignedTable) {
      return { id: assignedTable.id, name: assignedTable.nome };
    }
    if (progress.selectedTableId) {
      const matched = tables.find((t) => t.id === progress.selectedTableId);
      if (matched) return { id: matched.id, name: matched.nome };
      if (progress.selectedTableName) {
        return { id: progress.selectedTableId, name: progress.selectedTableName };
      }
    }
    return { id: '', name: '' };
  }, [assignedTable, progress.selectedTableId, progress.selectedTableName, tables]);

  // Real-time leaderboard subscription (bounded to 100 entries)
  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | undefined;

    async function subscribeBoard() {
      try {
        const [{ collection, limit, onSnapshot, query }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('../lib/firebase'),
        ]);
        if (cancelled) return;
        const q = query(collection(db, 'game_scores'), limit(100));
        unsub = onSnapshot(
          q,
          (snap) => {
            if (cancelled) return;
            const loaded = snap.docs.map((d) => d.data() as GameScoreRecord);
            setScores(loaded);
            setLoadingBoard(false);
          },
          () => {
            if (!cancelled) setLoadingBoard(false);
          }
        );
      } catch {
        if (!cancelled) setLoadingBoard(false);
      }
    }

    void subscribeBoard();
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  // Sync personal best to Firestore when invite code & table are active
  const syncScoreToCloud = useCallback(
    async (nextProgress: LocalGameProgress, overrideTable?: { id: string; name: string }) => {
      const table = overrideTable ?? effectiveTable;
      if (!invitation || !table.id || !table.name) {
        return;
      }

      const existing = scores.find((s) => s.codiceInvito === invitation.codice) ?? null;
      const payload = buildGameScorePayload({
        codiceInvito: invitation.codice,
        nomeVisualizzato: invitation.nomeVisualizzato,
        tavoloId: table.id,
        tavoloNome: table.name,
        citrusBest: nextProgress.citrusBest,
        runnerBest: nextProgress.runnerBest,
        bouquetBest: nextProgress.bouquetBest,
        runnerCharacter: nextProgress.runnerCharacter,
        missionsCompleted: nextProgress.missionsCompleted,
        existing,
      });

      if (!payload) return;

      // Avoid no-op writes if nothing improved and table didn't change
      if (
        existing &&
        existing.tavoloId === payload.tavoloId &&
        existing.citrusBest === payload.citrusBest &&
        existing.runnerBest === payload.runnerBest &&
        (existing.bouquetBest ?? 0) === (payload.bouquetBest ?? 0) &&
        existing.missionPoints === payload.missionPoints &&
        existing.runnerCharacter === payload.runnerCharacter
      ) {
        return;
      }

      try {
        const [{ doc, setDoc }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('../lib/firebase'),
        ]);
        await setDoc(doc(db, 'game_scores', payload.codiceInvito), payload);
        setSyncNotice(`Punteggio salvato nella classifica per il tavolo ${payload.tavoloNome}.`);
      } catch {
        setSyncNotice('Record salvato sul tuo dispositivo (la sincronizzazione online richiede un codice invito registrato).');
      }
    },
    [effectiveTable, invitation, scores]
  );

  const updateProgress = useCallback(
    (updater: (prev: LocalGameProgress) => LocalGameProgress, tableOverride?: { id: string; name: string }) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveLocalGameProgress(next);
        void syncScoreToCloud(next, tableOverride);
        return next;
      });
    },
    [syncScoreToCloud]
  );

  const handleCompleteMission = useCallback(
    (missionId: string) => {
      updateProgress((prev) => {
        if (prev.missionsCompleted.includes(missionId)) return prev;
        return {
          ...prev,
          missionsCompleted: sanitizeMissionIds([...prev.missionsCompleted, missionId]),
        };
      });
    },
    [updateProgress]
  );

  const handleToggleMission = useCallback(
    (missionId: string) => {
      updateProgress((prev) => {
        const has = prev.missionsCompleted.includes(missionId);
        const nextIds = has
          ? prev.missionsCompleted.filter((id) => id !== missionId)
          : sanitizeMissionIds([...prev.missionsCompleted, missionId]);
        return { ...prev, missionsCompleted: nextIds };
      });
    },
    [updateProgress]
  );

  const handleCoinFinish = useCallback(
    (score: number, character: RunnerCharacter) => {
      updateProgress((prev) => ({
        ...prev,
        runnerCharacter: character,
        citrusBest: Math.max(prev.citrusBest, score),
      }));
    },
    [updateProgress]
  );

  const handleRunnerFinish = useCallback(
    (score: number, character: RunnerCharacter) => {
      updateProgress((prev) => ({
        ...prev,
        runnerCharacter: character,
        runnerBest: Math.max(prev.runnerBest, score),
      }));
    },
    [updateProgress]
  );

  const handleBouquetFinish = useCallback(
    (score: number) => {
      updateProgress((prev) => ({
        ...prev,
        bouquetBest: Math.max(prev.bouquetBest, score),
      }));
    },
    [updateProgress]
  );

  const handleSelectCharacter = useCallback((character: RunnerCharacter) => {
    setProgress((prev) => {
      const next = { ...prev, runnerCharacter: character };
      saveLocalGameProgress(next);
      return next;
    });
  }, []);

  const handleTableChange = (tableId: string) => {
    const found = tables.find((t) => t.id === tableId);
    const nextTable = found ? { id: found.id, name: found.nome } : { id: '', name: '' };
    updateProgress(
      (prev) => ({
        ...prev,
        selectedTableId: nextTable.id,
        selectedTableName: nextTable.name,
      }),
      nextTable.id ? nextTable : undefined
    );
  };

  const leaderboardRows = useMemo(() => aggregateTableLeaderboard(scores), [scores]);
  const guestLeaderboardRows = useMemo(() => aggregateGuestLeaderboard(scores), [scores]);

  const personalTotal = useMemo(() => {
    return (
      progress.citrusBest +
      progress.runnerBest +
      progress.bouquetBest +
      calculateMissionPoints(progress.missionsCompleted)
    );
  }, [progress.bouquetBest, progress.citrusBest, progress.missionsCompleted, progress.runnerBest]);

  const tabs: Array<{ id: GameTab; label: string; icon: typeof Camera }> = [
    { id: 'caccia', label: 'Caccia al Tesoro', icon: Camera },
    { id: 'monete', label: 'Salto delle Monete', icon: Coins },
    { id: 'corsa', label: 'Corsa degli Sposi', icon: Zap },
    { id: 'bouquet', label: 'Lancio del Bouquet', icon: Flower2 },
    { id: 'classifica', label: 'Classifica', icon: Trophy },
  ];

  return (
    <section id="giochi" className="bg-[#F8F2E4]">
      {/* Header Band */}
      <div className="bg-[#10324E] text-[#F8F2E4] py-14 md:py-20 px-6 border-b-4 border-[#C48F1A]">
        <div className="max-w-5xl mx-auto text-center">
          <p className="font-classical text-xs tracking-[0.26em] uppercase text-[#F3D27A] mb-3">
            {WEDDING_CONFIG.tema} · Sfida degli Invitati
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-medium text-white leading-[1.05]">
            Giochi &amp; Classifica
          </h1>
          <div
            className="greek-meander-border w-64 sm:w-80 md:w-[26rem] max-w-full mx-auto my-5"
            aria-hidden="true"
          />
          <p className="text-[15px] text-[#F8F2E4]/90 max-w-2xl mx-auto leading-relaxed">
            Divertitevi insieme mentre festeggiamo tra Lamezia Terme e Maida: ogni missione completata e ogni record personale fa salire il vostro tavolo verso il premio del viaggio di nozze.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="py-12 md:py-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Player & Table Binding Bar */}
          <div className="rounded-2xl bg-[#FCF9F1] border border-[#CDB88E] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#10324E]">
                {invitation ? invitation.nomeVisualizzato : 'Modalità ospite'}
                <span className="font-normal text-[#4E4536] tabular-nums">
                  {' '}
                  · I tuoi punti: <strong className="text-[#2E4420]">{personalTotal} pt</strong>
                </span>
              </p>
              <p className="text-xs text-[#4E4536]">
                {syncNotice
                  ? syncNotice
                  : invitation
                    ? effectiveTable.name
                      ? `Stai giocando per il tavolo ${effectiveTable.name}.`
                      : 'Scegli il tuo tavolo qui accanto per entrare in classifica.'
                    : 'Puoi giocare subito: inserisci il codice invito per salvare i punti nella classifica dei tavoli.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {invitation ? (
                assignedTable ? (
                  <span className="text-xs font-semibold text-[#194B73] px-3.5 py-2 rounded-full bg-[#EAF0F5] border border-[#194B73]/20 whitespace-nowrap">
                    Tavolo: {assignedTable.nome}
                  </span>
                ) : (
                  <select
                    aria-label="Scegli il tuo tavolo"
                    value={effectiveTable.id}
                    onChange={(e) => handleTableChange(e.target.value)}
                    className="px-3.5 py-2 rounded-full text-xs font-semibold bg-[#F8F2E4] border border-[#CDB88E] text-[#10324E] focus:outline-none focus:border-[#194B73] cursor-pointer"
                  >
                    <option value="">Scegli il tuo tavolo...</option>
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nome}
                      </option>
                    ))}
                  </select>
                )
              ) : (
                <button
                  type="button"
                  onClick={openModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#194B73] text-[#F8F2E4] text-xs font-semibold hover:bg-[#10324E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Inserisci codice</span>
                </button>
              )}

              <button
                type="button"
                aria-label={muted ? 'Attiva suoni' : 'Silenzia suoni'}
                onClick={() => setMuted((prev) => !prev)}
                className="w-9 h-9 rounded-full border border-[#CDB88E] bg-[#F8F2E4] text-[#10324E] flex items-center justify-center hover:border-[#194B73] transition-colors cursor-pointer shrink-0"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Segmented Game Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Sezioni giochi"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 p-1.5 rounded-2xl bg-[#EFE5CE] border border-[#CDB88E]"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                    isSelected
                      ? 'bg-[#FCF9F1] text-[#194B73] shadow-sm'
                      : 'text-[#4E4536] hover:text-[#10324E]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Panel */}
          <div
            ref={panelRef}
            tabIndex={-1}
            className="scroll-mt-24 md:scroll-mt-28 rounded-3xl bg-[#FCF9F1] border border-[#CDB88E] p-3.5 sm:p-8 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[#194B73]/40"
          >
            {activeTab === 'caccia' && (
              <PhotoHuntGame
                completedIds={progress.missionsCompleted}
                onToggleMission={handleToggleMission}
                onCompleteMission={handleCompleteMission}
                invitation={invitation}
                onOpenInviteModal={openModal}
                muted={muted}
              />
            )}

            {activeTab === 'monete' && (
              <CoinPlatformerGame
                bestScore={progress.citrusBest}
                initialCharacter={progress.runnerCharacter}
                onSelectCharacter={handleSelectCharacter}
                onFinishGame={handleCoinFinish}
                muted={muted}
              />
            )}

            {activeTab === 'corsa' && (
              <CoupleRunnerGame
                bestScore={progress.runnerBest}
                initialCharacter={progress.runnerCharacter}
                onSelectCharacter={handleSelectCharacter}
                onFinishGame={handleRunnerFinish}
                muted={muted}
              />
            )}

            {activeTab === 'bouquet' && (
              <BouquetTossGame
                bestScore={progress.bouquetBest}
                onFinishGame={handleBouquetFinish}
                muted={muted}
              />
            )}

            {activeTab === 'classifica' && (
              <TableLeaderboard
                rows={leaderboardRows}
                guestRows={guestLeaderboardRows}
                loading={loadingBoard}
                activeTableId={effectiveTable.id}
                activeInviteCode={invitation?.codice || ''}
                hasInvite={Boolean(invitation)}
                onOpenInviteModal={openModal}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
