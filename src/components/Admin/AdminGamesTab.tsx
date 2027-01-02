import { useMemo, useState } from 'react';
import { deleteDoc, doc } from 'firebase/firestore';
import { Download, Medal, Search, Trash2, Trophy, User, Users } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { GameScoreRecord } from '../../types/wedding';
import {
  aggregateGuestLeaderboard,
  aggregateTableLeaderboard,
} from '../../utils/gameLeaderboard';
import { getCaricatureSrc } from '../Games/caricatureSprites';

type AdminLeaderboardMode = 'invitati' | 'tavoli';

interface AdminGamesTabProps {
  scores: GameScoreRecord[];
  onRefresh: () => Promise<void>;
}

function sanitizeCell(value: string | number): string | number {
  if (typeof value === 'number') return value;
  const str = String(value ?? '');
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function escapeCsvValue(val: string | number): string {
  const str = String(sanitizeCell(val));
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportLeaderboardsToCsv(scores: GameScoreRecord[]): void {
  const guests = aggregateGuestLeaderboard(scores);
  const tables = aggregateTableLeaderboard(scores);
  if (guests.length === 0 && tables.length === 0) return;

  const lines: string[] = [
    'CLASSIFICA INVITATI',
    ['Posizione', 'Invitato', 'Codice', 'Tavolo', 'Monete', 'Corsa', 'Bouquet', 'Caccia', 'Totale'].join(';'),
    ...guests.map((g, i) =>
      [
        i + 1,
        g.nomeVisualizzato,
        g.codiceInvito,
        g.tavoloNome,
        g.citrusBest,
        g.runnerBest,
        g.bouquetBest,
        g.missionPoints,
        g.totalScore,
      ]
        .map(escapeCsvValue)
        .join(';')
    ),
    '',
    'CLASSIFICA TAVOLI',
    ['Posizione', 'Tavolo', 'Partecipanti', 'Monete', 'Corsa', 'Bouquet', 'Caccia', 'Miglior Giocatore', 'Punti Miglior Giocatore', 'Totale'].join(';'),
    ...tables.map((t, i) =>
      [
        i + 1,
        t.tavoloNome,
        t.playersCount,
        t.citrusScore,
        t.runnerScore,
        t.bouquetScore,
        t.missionScore,
        t.topPlayer,
        t.topPlayerScore,
        t.totalScore,
      ]
        .map(escapeCsvValue)
        .join(';')
    ),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `classifiche-giochi-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminGamesTab({ scores, onRefresh }: AdminGamesTabProps) {
  const [mode, setMode] = useState<AdminLeaderboardMode>('invitati');
  const [search, setSearch] = useState('');
  const [deletingCode, setDeletingCode] = useState<string | null>(null);

  const guestRows = useMemo(() => aggregateGuestLeaderboard(scores), [scores]);
  const tableRows = useMemo(() => aggregateTableLeaderboard(scores), [scores]);

  const totalPoints = useMemo(
    () => guestRows.reduce((sum, g) => sum + g.totalScore, 0),
    [guestRows]
  );

  const topTable = tableRows[0] ?? null;

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guestRows;
    return guestRows.filter(
      (g) =>
        g.nomeVisualizzato.toLowerCase().includes(q) ||
        g.codiceInvito.toLowerCase().includes(q) ||
        g.tavoloNome.toLowerCase().includes(q)
    );
  }, [guestRows, search]);

  const filteredTables = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tableRows;
    return tableRows.filter(
      (t) =>
        t.tavoloNome.toLowerCase().includes(q) ||
        t.topPlayer.toLowerCase().includes(q)
    );
  }, [search, tableRows]);

  const handleDeleteScore = async (code: string) => {
    setDeletingCode(code);
    try {
      await deleteDoc(doc(db, 'game_scores', code));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `game_scores/${code}`);
    } finally {
      setDeletingCode(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#194B73] text-white p-5 rounded-2xl border-b-4 border-[#C48F1A]">
          <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
            Partecipanti
          </p>
          <p className="mt-2 font-serif text-4xl font-medium tabular-nums">
            {guestRows.length}
          </p>
        </div>

        <div className="bg-[#2E4420] text-white p-5 rounded-2xl border-b-4 border-[#C48F1A]">
          <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
            Tavoli attivi
          </p>
          <p className="mt-2 font-serif text-4xl font-medium tabular-nums">
            {tableRows.length}
          </p>
        </div>

        <div className="bg-[#10324E] text-white p-5 rounded-2xl border-b-4 border-[#C48F1A]">
          <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
            Punti totali
          </p>
          <p className="mt-2 font-serif text-4xl font-medium tabular-nums">
            {totalPoints}
          </p>
        </div>

        <div className="bg-[#C48F1A] text-[#10324E] p-5 rounded-2xl border-b-4 border-[#10324E]">
          <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#10324E]">
            Tavolo in testa
          </p>
          <p className="mt-2 font-serif text-2xl font-semibold truncate leading-tight">
            {topTable ? topTable.tavoloNome : '—'}
          </p>
          {topTable && (
            <p className="text-xs font-semibold tabular-nums mt-0.5">
              {topTable.totalScore} pt
            </p>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Seleziona classifica"
          className="inline-flex p-1 rounded-xl bg-[#EFE5CE] border border-[#CDB88E] w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'invitati'}
            onClick={() => setMode('invitati')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'invitati'
                ? 'bg-[#FCF9F1] text-[#194B73] shadow-sm'
                : 'text-[#4E4536] hover:text-[#10324E]'
            }`}
          >
            <User className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Classifica Invitati ({guestRows.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'tavoli'}
            onClick={() => setMode('tavoli')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'tavoli'
                ? 'bg-[#FCF9F1] text-[#194B73] shadow-sm'
                : 'text-[#4E4536] hover:text-[#10324E]'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Classifica Tavoli ({tableRows.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search
              className="w-4 h-4 text-[#4E4536] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                mode === 'invitati'
                  ? 'Cerca invitato, codice o tavolo...'
                  : 'Cerca tavolo o miglior giocatore...'
              }
              className="w-full pl-9 pr-3.5 py-2 rounded-full bg-white border border-[#CDB88E] text-xs sm:text-sm focus:border-[#194B73] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => exportLeaderboardsToCsv(scores)}
            disabled={scores.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#CDB88E] bg-white text-xs font-semibold text-[#10324E] hover:border-[#C48F1A] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Esporta CSV</span>
          </button>
        </div>
      </div>

      {/* Table Views */}
      {scores.length === 0 ? (
        <div className="bg-white border-2 border-[#CDB88E] rounded-2xl p-12 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#EAF0F5] flex items-center justify-center text-[#194B73]">
            <Trophy className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="mt-4 font-serif text-2xl text-[#194B73]">
            Nessun punteggio registrato
          </p>
          <p className="mt-2 text-sm text-[#4E4536] max-w-md mx-auto">
            Appena gli invitati inizieranno a giocare con il proprio codice invito, vedrai qui le classifiche complete e il dettaglio di ogni sfida.
          </p>
        </div>
      ) : mode === 'invitati' ? (
        <div className="bg-white border-2 border-[#194B73]/30 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-[#194B73] border-b-2 border-[#C48F1A] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
                <th className="px-4 py-3.5 w-16">#</th>
                <th className="px-4 py-3.5">Invitato</th>
                <th className="px-4 py-3.5">Tavolo</th>
                <th className="px-4 py-3.5 text-right">Monete</th>
                <th className="px-4 py-3.5 text-right">Corsa</th>
                <th className="px-4 py-3.5 text-right">Bouquet</th>
                <th className="px-4 py-3.5 text-right">Caccia</th>
                <th className="px-4 py-3.5 text-right">Totale</th>
                <th className="px-4 py-3.5 text-right">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CDB88E]/70 text-sm">
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-[#4E4536] italic">
                    Nessun invitato corrisponde alla ricerca.
                  </td>
                </tr>
              ) : (
                filteredGuests.map((guest, idx) => {
                  const rank = idx + 1;
                  return (
                    <tr
                      key={guest.codiceInvito}
                      className={
                        rank === 1
                          ? 'bg-[#FDF6E2] hover:bg-[#FAF0D4] transition-colors'
                          : 'hover:bg-[#F8F2E4] transition-colors'
                      }
                    >
                      <td className="px-4 py-3.5 tabular-nums font-serif text-lg font-semibold text-[#10324E]">
                        {rank <= 3 ? (
                          <span
                            className={`inline-flex items-center justify-center w-8 h-8 rounded-full ${
                              rank === 1
                                ? 'bg-[#C48F1A] text-[#10324E]'
                                : rank === 2
                                  ? 'bg-[#194B73] text-[#F8F2E4]'
                                  : 'bg-[#8C5B2B] text-[#F8F2E4]'
                            }`}
                          >
                            <Medal className="w-4 h-4" aria-hidden="true" />
                          </span>
                        ) : (
                          `${rank}°`
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={getCaricatureSrc(guest.runnerCharacter)}
                            alt={`Avatar ${guest.runnerCharacter === 'alma' ? 'Alma' : 'Giovanni'}`}
                            width={34}
                            height={34}
                            className="w-8 h-8 rounded-full object-cover object-top border border-[#1F1B14] bg-[#F7F5F0] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-[#10324E] truncate">
                              {guest.nomeVisualizzato}
                            </p>
                            <p className="text-[11px] font-mono text-[#6B4A08]">
                              {guest.codiceInvito}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#4E4536]">{guest.tavoloNome}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-[#4E4536]">
                        {guest.citrusBest}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-[#4E4536]">
                        {guest.runnerBest}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-[#4E4536]">
                        {guest.bouquetBest}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-[#4E4536]">
                        {guest.missionPoints}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-serif text-xl font-semibold text-[#194B73]">
                        {guest.totalScore}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={deletingCode === guest.codiceInvito}
                          aria-label={`Elimina punteggio di ${guest.nomeVisualizzato}`}
                          onClick={() => void handleDeleteScore(guest.codiceInvito)}
                          className="p-1.5 rounded-full text-[#4E4536] hover:bg-[#F9EBE8] hover:text-[#9E2118] disabled:opacity-40 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border-2 border-[#194B73]/30 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[#194B73] border-b-2 border-[#C48F1A] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
                <th className="px-4 py-3.5 w-16">#</th>
                <th className="px-4 py-3.5">Tavolo</th>
                <th className="px-4 py-3.5 text-right">Giocatori</th>
                <th className="px-4 py-3.5 text-right">Monete</th>
                <th className="px-4 py-3.5 text-right">Corsa</th>
                <th className="px-4 py-3.5 text-right">Bouquet</th>
                <th className="px-4 py-3.5 text-right">Caccia</th>
                <th className="px-4 py-3.5">Miglior contributo</th>
                <th className="px-4 py-3.5 text-right">Totale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CDB88E]/70 text-sm">
              {filteredTables.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-[#4E4536] italic">
                    Nessun tavolo corrisponde alla ricerca.
                  </td>
                </tr>
              ) : (
                filteredTables.map((row, idx) => {
                  const rank = idx + 1;
                  return (
                    <tr
                      key={row.tavoloId}
                      className={
                        rank === 1
                          ? 'bg-[#FDF6E2] hover:bg-[#FAF0D4] transition-colors'
                          : 'hover:bg-[#F8F2E4] transition-colors'
                      }
                    >
                      <td className="px-4 py-3.5 tabular-nums font-serif text-lg font-semibold text-[#10324E]">
                        {rank <= 3 ? (
                          <span
                            className={`inline-flex items-center justify-center w-8 h-8 rounded-full ${
                              rank === 1
                                ? 'bg-[#C48F1A] text-[#10324E]'
                                : rank === 2
                                  ? 'bg-[#194B73] text-[#F8F2E4]'
                                  : 'bg-[#8C5B2B] text-[#F8F2E4]'
                            }`}
                          >
                            <Medal className="w-4 h-4" aria-hidden="true" />
                          </span>
                        ) : (
                          `${rank}°`
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-serif text-lg font-semibold text-[#10324E]">
                        {row.tavoloNome}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-[#4E4536]">
                        {row.playersCount}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-[#4E4536]">
                        {row.citrusScore}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-[#4E4536]">
                        {row.runnerScore}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-[#4E4536]">
                        {row.bouquetScore}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-[#4E4536]">
                        {row.missionScore}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#4E4536]">
                        <span className="font-medium text-[#10324E]">{row.topPlayer}</span>{' '}
                        <span className="tabular-nums">({row.topPlayerScore} pt)</span>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-serif text-xl font-semibold text-[#194B73]">
                        {row.totalScore}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
