import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { PHOTO_HUNT_MISSIONS } from '../../config/gamesConfig';
import { WEDDING_CONFIG } from '../../config/weddingConfig';
import type { GameMission, Invitation } from '../../types/wedding';
import { calculateMissionPoints } from '../../utils/gameLeaderboard';
import { playGameSound } from '../../utils/gameAudio';
import {
  ALLOWED_PHOTO_ACCEPT,
  formatFileSize,
  resolvePhotoMimeType,
  validatePhotoFile,
} from '../../utils/galleryValidation';
import { uploadGuestPhotoToDriveAndFirestore } from '../../utils/galleryUpload';

interface PhotoHuntGameProps {
  completedIds: string[];
  onToggleMission: (missionId: string) => void;
  onCompleteMission?: (missionId: string) => void;
  invitation?: Invitation | null;
  onOpenInviteModal?: () => void;
  muted: boolean;
}

interface PendingMissionPhoto {
  file: File;
  previewUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export function PhotoHuntGame({
  completedIds,
  onToggleMission,
  onCompleteMission,
  invitation = null,
  onOpenInviteModal,
  muted,
}: PhotoHuntGameProps) {
  const completedSet = new Set(completedIds);
  const completedCount = completedSet.size;
  const totalCount = PHOTO_HUNT_MISSIONS.length;
  const earnedPoints = calculateMissionPoints(completedIds);
  const maxPoints = PHOTO_HUNT_MISSIONS.reduce((acc, m) => acc + m.points, 0);
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const driveAppsScriptUrl = WEDDING_CONFIG.albumCondiviso.driveAppsScriptUrl;
  const hasUploadBackend = Boolean(driveAppsScriptUrl);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadMission, setUploadMission] = useState<GameMission | null>(null);
  const [pendingPhoto, setPendingPhoto] = useState<PendingMissionPhoto | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [lastUploadedTitle, setLastUploadedTitle] = useState('');

  useEffect(() => {
    if (invitation && !authorName) {
      setAuthorName(invitation.nomeVisualizzato);
    }
  }, [invitation, authorName]);

  // Revoke object URL on cleanup/replace
  useEffect(() => {
    return () => {
      if (pendingPhoto) {
        URL.revokeObjectURL(pendingPhoto.previewUrl);
      }
    };
  }, [pendingPhoto]);

  const handleToggle = (id: string) => {
    const willComplete = !completedSet.has(id);
    if (willComplete) {
      playGameSound('complete', muted);
    }
    onToggleMission(id);
  };

  const openUploadForMission = (mission: GameMission) => {
    if (!invitation) {
      if (onOpenInviteModal) {
        onOpenInviteModal();
        return;
      }
    }
    setUploadError('');
    setCaption(`[Caccia: ${mission.tag}]`);
    setAuthorName(invitation?.nomeVisualizzato || '');
    setPendingPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    setUploadMission(mission);
  };

  const closeUploadModal = () => {
    if (uploading) return;
    setUploadMission(null);
    setUploadError('');
    setPendingPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validatePhotoFile(file);
    if (!validation.ok) {
      setUploadError(validation.error || 'Formato foto non valido.');
      return;
    }

    setUploadError('');
    setPendingPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return {
        file,
        previewUrl: URL.createObjectURL(file),
        mimeType: resolvePhotoMimeType(file),
      };
    });
  };

  const handleSubmitUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!uploadMission) return;
    if (!invitation) {
      onOpenInviteModal?.();
      return;
    }
    if (!pendingPhoto) {
      setUploadError('Seleziona prima una fotografia dal telefono o dal computer.');
      return;
    }
    if (!hasUploadBackend) {
      setUploadError(
        'Il caricamento privato non è ancora attivo: gli sposi stanno completando il collegamento dell’archivio fotografie.'
      );
      return;
    }

    setUploading(true);
    setUploadError('');
    try {
      await uploadGuestPhotoToDriveAndFirestore({
        file: pendingPhoto.file,
        mimeType: pendingPhoto.mimeType,
        caption: caption.trim() || `[Caccia: ${uploadMission.tag}]`,
        author: authorName.trim() || invitation.nomeVisualizzato,
        inviteCode: invitation.codice,
        driveAppsScriptUrl,
      });

      playGameSound('complete', muted);
      if (onCompleteMission) {
        onCompleteMission(uploadMission.id);
      } else if (!completedSet.has(uploadMission.id)) {
        onToggleMission(uploadMission.id);
      }

      setLastUploadedTitle(uploadMission.title);
      setUploadMission(null);
      setPendingPhoto((prev) => {
        if (prev) URL.revokeObjectURL(prev.previewUrl);
        return null;
      });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Errore durante il caricamento della fotografia.'
      );
    } finally {
      setUploading(false);
    }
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
            Carica gli scatti direttamente qui (vengono salvati subito in Galleria) e aggiungi punti alla classifica del tuo tavolo e a quella personale.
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
              {earnedPoints}{' '}
              <span className="text-sm font-sans font-normal text-[#4E4536]">/ {maxPoints}</span>
            </p>
          </div>
        </div>
      </div>

      {lastUploadedTitle && (
        <div
          role="status"
          className="rounded-xl p-4 bg-[#EDF2E8] border border-[#2E4420]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-sm text-[#2E4420]">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Foto caricata in Galleria per <strong>{lastUploadedTitle}</strong>: missione segnata come completata e punteggio aggiornato.
            </span>
          </div>
          <Link
            to="/galleria"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#194B73] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Vedi in Galleria</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Progress Bar */}
      <div
        className="w-full h-2.5 bg-[#EFE5CE] rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Avanzamento caccia al tesoro"
      >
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

                <button
                  type="button"
                  onClick={() => openUploadForMission(mission)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#194B73] text-[#F8F2E4] hover:bg-[#10324E] transition-colors whitespace-nowrap min-h-[40px] cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Carica foto</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Inline Photo Upload Modal (same Drive + Firestore pipeline as GallerySection) */}
      {uploadMission && (
        <div
          className="fixed inset-0 z-50 bg-[#10324E]/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hunt-upload-title"
          onClick={closeUploadModal}
        >
          <div
            className="w-full sm:max-w-lg bg-[#FCF9F1] border-t-2 sm:border-2 border-[#C48F1A] sm:rounded-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#CDB88E]/70">
              <div>
                <p className="font-classical text-[11px] tracking-[0.2em] uppercase text-[#6B4A08]">
                  Missione · +{uploadMission.points} pt
                </p>
                <h3 id="hunt-upload-title" className="mt-1 font-serif text-2xl sm:text-3xl text-[#194B73]">
                  {uploadMission.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeUploadModal}
                disabled={uploading}
                aria-label="Chiudi caricamento foto"
                className="p-2 rounded-full text-[#4E4536] hover:bg-[#EFE5CE] cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {!invitation ? (
              <div className="py-6 text-center space-y-4">
                <p className="text-sm text-[#4E4536]">
                  Inserisci il tuo codice invito per caricare le foto nella Galleria condivisa degli sposi.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    closeUploadModal();
                    onOpenInviteModal?.();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#194B73] text-[#F8F2E4] text-sm font-semibold hover:bg-[#10324E] cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>Inserisci codice invito</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitUpload} className="mt-5 space-y-4">
                {!hasUploadBackend && (
                  <div className="rounded-xl p-3.5 bg-[#FFF6E1] border border-[#C48F1A]/60 text-xs text-[#6B4A08] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Il collegamento all’archivio foto è in completamento da parte degli sposi. Nel frattempo puoi segnare la missione come fatta.
                    </span>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ALLOWED_PHOTO_ACCEPT}
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Scegli una foto da caricare"
                />

                {pendingPhoto ? (
                  <div className="rounded-xl overflow-hidden border border-[#CDB88E] bg-white">
                    <div className="relative aspect-[4/3] bg-[#EFE5CE]">
                      <img
                        src={pendingPhoto.previewUrl}
                        alt="Anteprima foto missione"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#10324E]/85 text-[#F8F2E4] text-xs font-semibold hover:bg-[#10324E] cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cambia foto</span>
                      </button>
                    </div>
                    <div className="px-3.5 py-2 flex items-center justify-between text-xs text-[#4E4536] border-t border-[#CDB88E]/50">
                      <span className="truncate max-w-[70%]">{pendingPhoto.file.name}</span>
                      <span className="tabular-nums">{formatFileSize(pendingPhoto.file.size)}</span>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="w-full py-8 px-4 rounded-xl border-2 border-dashed border-[#C48F1A] bg-[#F8F2E4] hover:bg-[#EFE5CE] transition-colors flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
                  >
                    <Camera className="w-8 h-8 text-[#194B73]" aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#194B73]">
                      Scatta o scegli una foto
                    </span>
                    <span className="text-xs text-[#4E4536]">
                      JPG, PNG o WebP · Massimo 5 MB · Salvata subito in Galleria
                    </span>
                  </button>
                )}

                <div>
                  <label htmlFor="hunt-author" className="block text-xs font-semibold text-[#10324E] mb-1">
                    Pubblicata da
                  </label>
                  <input
                    id="hunt-author"
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    maxLength={120}
                    placeholder={invitation.nomeVisualizzato}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CDB88E] text-sm text-[#1F1B14] focus:outline-none focus:border-[#194B73]"
                  />
                </div>

                <div>
                  <label htmlFor="hunt-caption" className="block text-xs font-semibold text-[#10324E] mb-1">
                    Didascalia
                  </label>
                  <input
                    id="hunt-caption"
                    type="text"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    maxLength={260}
                    placeholder={`[Caccia: ${uploadMission.tag}]`}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CDB88E] text-sm text-[#1F1B14] focus:outline-none focus:border-[#194B73]"
                  />
                </div>

                {uploadError && (
                  <div
                    role="alert"
                    className="rounded-xl p-3 bg-[#FCECEB] border border-[#9E2118]/40 text-xs text-[#9E2118] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{uploadError}</span>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-2">
                  <Link
                    to={`/galleria?missione=${encodeURIComponent(uploadMission.id)}`}
                    className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#194B73] hover:underline py-2"
                  >
                    <span>Apri caricamento multiplo in Galleria</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>

                  <button
                    type="submit"
                    disabled={uploading || !pendingPhoto || !hasUploadBackend}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#2E4420] text-[#F8F2E4] text-sm font-semibold hover:bg-[#213217] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Caricamento...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>Carica e completa</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
