import { Link } from 'react-router-dom';
import { Camera, Check, Circle } from 'lucide-react';
import { PHOTO_HUNT_MISSIONS } from '../../config/gamesConfig';
import { calculateMissionPoints } from '../../utils/gameLeaderboard';
import { playGameSound } from '../../utils/gameAudio';

interface PhotoHuntGameProps {
  completedIds: string[];
  onToggleMission: (missionId: string) => void;
  muted: boolean;
}

export function PhotoHuntGame({ completedIds, onToggleMission, muted }: PhotoHuntGameProps) {
  const completedSet = new Set(completedIds);
  const completedCount = completedSet.size;
  const totalCount = PHOTO_HUNT_MISSIONS.length;
  const earnedPoints = calculateMissionPoints(completedIds);
  const maxPoints = PHOTO_HUNT_MISSIONS.reduce((acc, m) => acc + m.points, 0);
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleToggle = (id: string) => {
    const willComplete = !completedSet.has(id);
    if (willComplete) {
      playGameSound('complete', muted);
    }
    onToggleMission(id);
  };

  return (
    <div className="space-y-6">
      {/* Progress Summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#CDB88E]/70">
        <div>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#194B73]">
            Caccia al Tesoro Fotografica
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#4E4536] max-w-2xl leading-relaxed">
            Completa le missioni durante la giornata, carica gli scatti in Galleria e aggiungi punti alla classifica del tuo tavolo.
          </p>
        </div>

        <div className="flex items-baseline gap-4 shrink-0 tabular-nums">
          <div className="text-right">
            <p className="text-xs text-[#4E4536]">Completate</p>
            <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#194B73]">
              {completedCount}/{totalCount}
            </p>
          </div>
          <span className="h-8 w-[1px] bg-[#CDB88E]" aria-hidden="true" />
          <div className="text-right">
            <p className="text-xs text-[#4E4536]">Punti raccolti</p>
            <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#2E4420]">
              {earnedPoints} <span className="text-sm font-sans font-normal text-[#4E4536]">/ {maxPoints}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 bg-[#EFE5CE] rounded-full overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Avanzamento caccia al tesoro">
        <div
          className="h-full bg-[#2E4420] transition-transform duration-300 origin-left"
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, pct / 100))})` }}
        />
      </div>

      {/* Mission Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PHOTO_HUNT_MISSIONS.map((mission, idx) => {
          const done = completedSet.has(mission.id);
          return (
            <article
              key={mission.id}
              className={`rounded-2xl p-5 border transition-colors flex flex-col justify-between gap-4 ${
                done
                  ? 'bg-[#EDF2E8] border-[#2E4420]/40'
                  : 'bg-[#F8F2E4] border-[#CDB88E]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3 text-xs text-[#4E4536] tabular-nums">
                  <span>
                    {String(idx + 1).padStart(2, '0')} · {mission.moment}
                  </span>
                  <span className={`font-semibold ${done ? 'text-[#2E4420]' : 'text-[#6B4A08]'}`}>
                    +{mission.points} pt
                  </span>
                </div>

                <h3 className="mt-2 font-serif text-2xl text-[#10324E] leading-snug">
                  {mission.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#4E4536] leading-relaxed">
                  {mission.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#CDB88E]/50">
                <button
                  type="button"
                  onClick={() => handleToggle(mission.id)}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
                    done
                      ? 'bg-[#2E4420] text-[#F8F2E4] hover:bg-[#213217]'
                      : 'bg-white text-[#10324E] border border-[#CDB88E] hover:border-[#194B73]'
                  }`}
                >
                  {done ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Completata</span>
                    </>
                  ) : (
                    <>
                      <Circle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Segna fatta</span>
                    </>
                  )}
                </button>

                <Link
                  to={`/galleria?missione=${encodeURIComponent(mission.id)}`}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#194B73] text-[#F8F2E4] hover:bg-[#10324E] transition-colors whitespace-nowrap min-h-[40px]"
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Carica foto</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
