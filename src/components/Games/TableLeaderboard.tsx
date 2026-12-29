import { Gift, Medal, Trophy, Users } from 'lucide-react';
import { GAME_PRIZE_CONFIG } from '../../config/gamesConfig';
import type { TableLeaderboardRow } from '../../types/wedding';

interface TableLeaderboardProps {
  rows: TableLeaderboardRow[];
  loading: boolean;
  activeTableId: string;
  hasInvite: boolean;
  onOpenInviteModal: () => void;
}

export function TableLeaderboard({
  rows,
  loading,
  activeTableId,
  hasInvite,
  onOpenInviteModal,
}: TableLeaderboardProps) {
  return (
    <div className="space-y-8">
      {/* Honeymoon Prize Banner */}
      <div className="rounded-2xl bg-[#194B73] text-[#F8F2E4] p-6 sm:p-8 border-2 border-[#C48F1A]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-12 h-12 rounded-full bg-[#F3D27A]/15 border border-[#F3D27A]/50 flex items-center justify-center text-[#F3D27A] shrink-0">
            <Gift className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#F3D27A]">
              Sfida dei tavoli
            </p>
            <h2 className="font-serif text-3xl text-white leading-tight">
              {GAME_PRIZE_CONFIG.titolo}
            </h2>
            <p className="text-sm sm:text-base text-[#F8F2E4]/90 leading-relaxed max-w-3xl">
              {GAME_PRIZE_CONFIG.descrizione}
            </p>
            <p className="text-xs text-[#F3D27A]/90 pt-1">
              {GAME_PRIZE_CONFIG.regola}
            </p>
          </div>
        </div>
      </div>

      {/* Leaderboard List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-2xl sm:text-3xl text-[#194B73]">
            Classifica in tempo reale
          </h3>
          {!hasInvite && (
            <button
              type="button"
              onClick={onOpenInviteModal}
              className="text-xs font-semibold text-[#194B73] underline underline-offset-4 hover:text-[#10324E] cursor-pointer"
            >
              Inserisci codice invito per far valere i tuoi punti
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-20 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E]/60 animate-pulse"
              />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] p-8 sm:p-10 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#EAF0F5] flex items-center justify-center text-[#194B73]">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="mt-4 font-serif text-2xl text-[#194B73]">
              La sfida è appena iniziata
            </p>
            <p className="mt-2 text-sm text-[#4E4536] max-w-md mx-auto leading-relaxed">
              Nessun tavolo ha ancora registrato punti. Gioca a Raccolta Agrumi, Corsa degli Sposi o completa una missione fotografica per portare in testa il tuo tavolo.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((row, idx) => {
              const rank = idx + 1;
              const isFirst = rank === 1;
              const isMyTable = Boolean(activeTableId) && row.tavoloId === activeTableId;
              return (
                <article
                  key={row.tavoloId}
                  className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    isFirst
                      ? 'bg-[#FDF6E2] border-2 border-[#C48F1A]'
                      : isMyTable
                        ? 'bg-[#EAF0F5] border-[#194B73]'
                        : 'bg-[#F8F2E4] border-[#CDB88E]'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-serif text-lg font-semibold tabular-nums ${
                        rank === 1
                          ? 'bg-[#C48F1A] text-[#10324E]'
                          : rank === 2
                            ? 'bg-[#194B73] text-[#F8F2E4]'
                            : rank === 3
                              ? 'bg-[#8C5B2B] text-[#F8F2E4]'
                              : 'bg-[#EFE5CE] text-[#4E4536]'
                      }`}
                    >
                      {rank <= 3 ? (
                        <Medal className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        `${rank}°`
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <h4 className="font-serif text-2xl text-[#10324E] leading-tight truncate">
                          {row.tavoloNome}
                        </h4>
                        <span className="text-xs text-[#6B4A08] font-medium tabular-nums">
                          {rank}° posto
                        </span>
                        {isMyTable && (
                          <span className="text-xs font-semibold text-[#194B73]">
                            · Il tuo tavolo
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4E4536] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {row.playersCount} {row.playersCount === 1 ? 'partecipante' : 'partecipanti'}
                          </span>
                        </span>
                        <span>· Agrumi {row.citrusScore}</span>
                        <span>· Corsa {row.runnerScore}</span>
                        <span>· Caccia {row.missionScore}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#4E4536] truncate">
                        Miglior contributo: {row.topPlayer} ({row.topPlayerScore} pt)
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0 pl-14 sm:pl-0 tabular-nums">
                    <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#194B73] leading-none">
                      {row.totalScore}
                    </p>
                    <p className="text-xs text-[#4E4536] mt-1">punti totali</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
