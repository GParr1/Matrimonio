import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertCircle,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ImagePlus,
  KeyRound,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { useInvite } from '../context/InviteContext';
import { CURATED_GALLERY_PHOTOS, WEDDING_CONFIG } from '../config/weddingConfig';
import type { GalleryPhoto } from '../types/wedding';
import { EditorialImage } from './EditorialImage';
import { LoadingOverlay } from './LoadingSpinner';
import { findMissionById } from '../config/gamesConfig';
import { loadLocalGameProgress, sanitizeMissionIds, saveLocalGameProgress } from '../utils/gameLeaderboard';
import {
  ALLOWED_PHOTO_ACCEPT,
  fileToBase64,
  formatFileSize,
  formatUploadDate,
  isSafeHttpsUrl,
  resolvePhotoMimeType,
  validatePhotoFile,
} from '../utils/galleryValidation';

const PHOTOS_PER_PAGE = 6;

type GalleryTab = 'tutte' | 'miei' | 'invitati';

interface PendingUploadItem {
  localId: string;
  file: File;
  previewUrl: string;
  caption: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

interface DriveUploadResponse {
  ok?: boolean;
  error?: string;
  photo?: {
    id?: string;
    name?: string;
    author?: string;
    inviteCode?: string;
    caption?: string;
    createdTime?: string;
    mimeType?: string;
    size?: number;
    thumbUrl?: string;
    url?: string;
  };
}

export function GallerySection() {
  const { invitation, openModal } = useInvite();
  const [searchParams] = useSearchParams();
  const activeMission = useMemo(
    () => findMissionById(searchParams.get('missione')),
    [searchParams]
  );

  const [approvedPhotos, setApprovedPhotos] = useState<GalleryPhoto[]>([]);
  const [ownPhotos, setOwnPhotos] = useState<GalleryPhoto[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(true);
  const [activeTab, setActiveTab] = useState<GalleryTab>('tutte');
  const [currentPage, setCurrentPage] = useState(1);
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);

  // Stato caricamento multiplo
  const [uploadPanelOpen, setUploadPanelOpen] = useState(false);
  const [selectedItems, setSelectedItems] = useState<PendingUploadItem[]>([]);
  const [selectionErrors, setSelectionErrors] = useState<string[]>([]);
  const [authorName, setAuthorName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
    percent: number;
  } | null>(null);
  const [uploadSummary, setUploadSummary] = useState<{
    uploaded: number;
    failed: string[];
  } | null>(null);
  const [uploadError, setUploadError] = useState('');

  // Stato modifica metadati (solo proprie foto)
  const [editingPhoto, setEditingPhoto] = useState<GalleryPhoto | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editFeedback, setEditFeedback] = useState('');

  const [refreshTick, setRefreshTick] = useState(0);
  const gridTopRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedItemsRef = useRef<PendingUploadItem[]>([]);

  useEffect(() => {
    selectedItemsRef.current = selectedItems;
  }, [selectedItems]);

  // Pulisce le URL temporanee delle anteprime alla chiusura del componente
  useEffect(() => {
    return () => {
      for (const item of selectedItemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const driveAppsScriptUrl = WEDDING_CONFIG.albumCondiviso.driveAppsScriptUrl.trim();
  const hasUploadBackend = isSafeHttpsUrl(driveAppsScriptUrl);
  const inviteCode = invitation?.codice || '';

  // Sincronizza il nome autore predefinito con l'invito attivo
  useEffect(() => {
    if (invitation?.nomeVisualizzato && !authorName) {
      setAuthorName(invitation.nomeVisualizzato);
    }
  }, [invitation?.nomeVisualizzato, authorName]);

  // Apre automaticamente il caricamento quando si arriva da una missione della Caccia al Tesoro
  const openedMissionRef = useRef<string | null>(null);
  useEffect(() => {
    if (!activeMission || openedMissionRef.current === activeMission.id) return;
    openedMissionRef.current = activeMission.id;
    setUploadPanelOpen(true);
  }, [activeMission]);

  // Aggiornamento in tempo reale di tutte le foto approvate
  useEffect(() => {
    const q = query(
      collection(db, 'gallery'),
      where('approvata', '==', true),
      limit(120)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const loaded = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GalleryPhoto, 'id'>),
          }))
          .sort((a, b) => (b.dataCaricamento || '').localeCompare(a.dataCaricamento || ''));
        setApprovedPhotos(loaded);
        setLoadingPhotos(false);
      },
      () => {
        setLoadingPhotos(false);
      }
    );
    return () => unsub();
  }, [refreshTick]);

  // Aggiornamento in tempo reale delle foto caricate con il proprio codice invito (anche in attesa di approvazione)
  useEffect(() => {
    if (!inviteCode) {
      return;
    }
    const q = query(
      collection(db, 'gallery'),
      where('codiceInvito', '==', inviteCode),
      limit(80)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const loaded = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GalleryPhoto, 'id'>),
          }))
          .sort((a, b) => (b.dataCaricamento || '').localeCompare(a.dataCaricamento || ''));
        setOwnPhotos(loaded);
      },
      () => {
        // Silenzioso se le regole aggiornate non sono ancora pubblicate
      }
    );
    return () => unsub();
  }, [inviteCode, refreshTick]);

  const effectiveOwnPhotos = useMemo(
    () => (inviteCode ? ownPhotos : []),
    [inviteCode, ownPhotos]
  );

  useEffect(() => {
    if (!lightboxPhoto && !editingPhoto && !uploadPanelOpen) return;
    const prevOverflow = document.body.style.overflow;
    if (uploadPanelOpen || editingPhoto || lightboxPhoto) {
      document.body.style.overflow = 'hidden';
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingPhoto) {
          setEditingPhoto(null);
        } else if (uploadPanelOpen && !isUploading) {
          setUploadPanelOpen(false);
        } else if (lightboxPhoto) {
          setLightboxPhoto(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxPhoto, editingPhoto, uploadPanelOpen, isUploading]);

  const guestApprovedPhotos = useMemo(
    () =>
      approvedPhotos.filter(
        (p) => p.categoria === 'invitati' || Boolean(p.codiceInvito)
      ),
    [approvedPhotos]
  );

  const allApprovedPhotos = useMemo(() => {
    const seen = new Set<string>();
    const combined: GalleryPhoto[] = [];
    for (const p of [...approvedPhotos, ...CURATED_GALLERY_PHOTOS]) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      combined.push(p);
    }
    return combined;
  }, [approvedPhotos]);

  const tabCounts = useMemo(
    () => ({
      tutte: allApprovedPhotos.length,
      miei: effectiveOwnPhotos.length,
      invitati: guestApprovedPhotos.length,
    }),
    [allApprovedPhotos.length, effectiveOwnPhotos.length, guestApprovedPhotos.length]
  );

  const visiblePhotos = useMemo(() => {
    if (activeTab === 'miei') return effectiveOwnPhotos;
    if (activeTab === 'invitati') return guestApprovedPhotos;
    return allApprovedPhotos;
  }, [activeTab, effectiveOwnPhotos, guestApprovedPhotos, allApprovedPhotos]);

  const totalPages = Math.max(1, Math.ceil(visiblePhotos.length / PHOTOS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PHOTOS_PER_PAGE;
  const paginatedPhotos = useMemo(
    () => visiblePhotos.slice(startIndex, startIndex + PHOTOS_PER_PAGE),
    [visiblePhotos, startIndex]
  );

  const handleTabChange = (tab: GalleryTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFileSelection = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const errors: string[] = [];
    const added: PendingUploadItem[] = [];

    for (const file of files) {
      const check = validatePhotoFile(file);
      if (!check.ok) {
        errors.push(check.error || `File non valido: ${file.name}`);
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      added.push({
        localId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        file,
        previewUrl,
        caption: activeMission ? `[Caccia: ${activeMission.tag}]` : '',
        mimeType: resolvePhotoMimeType(file),
      });
    }

    setSelectionErrors(errors);
    setUploadSummary(null);
    setUploadError('');
    if (added.length > 0) {
      setSelectedItems((prev) => [...prev, ...added]);
    }
    // Consente di riselezionare eventualmente lo stesso file dopo averlo rimosso
    e.target.value = '';
  };

  const handleRemoveSelected = (localId: string) => {
    setSelectedItems((prev) => {
      const target = prev.find((item) => item.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.localId !== localId);
    });
  };

  const handleUpdateSelectedCaption = (localId: string, caption: string) => {
    setSelectedItems((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, caption } : item))
    );
  };

  const clearSelectedItems = useCallback(() => {
    setSelectedItems((prev) => {
      for (const item of prev) {
        URL.revokeObjectURL(item.previewUrl);
      }
      return [];
    });
  }, []);

  const handleUploadAll = async () => {
    if (!invitation) {
      openModal();
      return;
    }
    if (selectedItems.length === 0 || isUploading) return;

    if (!hasUploadBackend) {
      setUploadError(
        'Il caricamento privato non è ancora attivo: gli sposi stanno completando il collegamento dell’archivio fotografie.'
      );
      return;
    }

    const cleanAuthor = (authorName.trim() || invitation.nomeVisualizzato).slice(0, 120);
    setIsUploading(true);
    setUploadError('');
    setUploadSummary(null);

    const failed: string[] = [];
    let uploaded = 0;
    const total = selectedItems.length;
    const successfullyUploadedIds = new Set<string>();

    try {
      for (let i = 0; i < total; i++) {
        const item = selectedItems[i];
        setUploadProgress({
          current: i + 1,
          total,
          percent: Math.round(((i) / total) * 100),
        });

        try {
          const base64 = await fileToBase64(item.file);
          const response = await fetch(driveAppsScriptUrl, {
            method: 'POST',
            headers: {
              // text/plain evita il preflight CORS verso Google Apps Script
              'Content-Type': 'text/plain;charset=utf-8',
            },
            body: JSON.stringify({
              action: 'upload',
              fileName: item.file.name,
              mimeType: item.mimeType,
              base64,
              author: cleanAuthor,
              inviteCode: invitation.codice,
              caption: item.caption.trim().slice(0, 260),
            }),
          });

          if (!response.ok) {
            throw new Error('Servizio di caricamento non raggiungibile.');
          }

          const payload = (await response.json()) as DriveUploadResponse;
          if (!payload.ok || !payload.photo || !isSafeHttpsUrl(payload.photo.url || payload.photo.thumbUrl)) {
            throw new Error(payload.error || 'Risposta non valida dal server.');
          }

          const imageUrl = isSafeHttpsUrl(payload.photo.url)
            ? String(payload.photo.url)
            : String(payload.photo.thumbUrl);

          const nowIso = payload.photo.createdTime || new Date().toISOString();

          await addDoc(collection(db, 'gallery'), {
            url: imageUrl,
            driveFileId: String(payload.photo.id || '').slice(0, 128),
            didascalia: item.caption.trim().slice(0, 260),
            autore: cleanAuthor,
            codiceInvito: invitation.codice,
            mimeType: item.mimeType,
            dimensioneBytes: item.file.size,
            categoria: 'invitati',
            approvata: true,
            dataCaricamento: nowIso,
          });

          uploaded += 1;
          successfullyUploadedIds.add(item.localId);
        } catch (err) {
          const reason = err instanceof Error ? err.message : 'errore imprevisto';
          failed.push(`${item.file.name} (${reason})`);
        }

        setUploadProgress({
          current: i + 1,
          total,
          percent: Math.round(((i + 1) / total) * 100),
        });
      }

      // Rimuove dalle anteprime solo le foto inviate con successo
      setSelectedItems((prev) => {
        const remaining: PendingUploadItem[] = [];
        for (const item of prev) {
          if (successfullyUploadedIds.has(item.localId)) {
            URL.revokeObjectURL(item.previewUrl);
          } else {
            remaining.push(item);
          }
        }
        return remaining;
      });

      setUploadSummary({ uploaded, failed });
      if (uploaded > 0 && activeMission) {
        const local = loadLocalGameProgress();
        if (!local.missionsCompleted.includes(activeMission.id)) {
          saveLocalGameProgress({
            ...local,
            missionsCompleted: sanitizeMissionIds([...local.missionsCompleted, activeMission.id]),
          });
        }
      }
      if (uploaded > 0) {
        setActiveTab('miei');
        setCurrentPage(1);
        setRefreshTick((t) => t + 1);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const openEditModal = (photo: GalleryPhoto) => {
    setEditingPhoto(photo);
    setEditCaption(photo.didascalia || '');
    setEditAuthor(photo.autore || '');
    setEditFeedback('');
  };

  const handleSaveMetadata = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPhoto || !invitation || editingPhoto.codiceInvito !== invitation.codice) {
      return;
    }

    const cleanAuthor = editAuthor.trim().slice(0, 120);
    if (cleanAuthor.length < 2) {
      setEditFeedback('Inserisci il nome dell’autore (almeno 2 caratteri).');
      const formEl = e.currentTarget as HTMLFormElement;
      const authorEl = formEl.querySelector<HTMLElement>('#edit-photo-author');
      authorEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      authorEl?.focus({ preventScroll: true });
      return;
    }

    const cleanCaption = editCaption.trim().slice(0, 260);
    setSavingEdit(true);
    setEditFeedback('');

    try {
      await updateDoc(doc(db, 'gallery', editingPhoto.id), {
        didascalia: cleanCaption,
        autore: cleanAuthor,
      });

      setOwnPhotos((prev) =>
        prev.map((p) =>
          p.id === editingPhoto.id ? { ...p, didascalia: cleanCaption, autore: cleanAuthor } : p
        )
      );
      setApprovedPhotos((prev) =>
        prev.map((p) =>
          p.id === editingPhoto.id ? { ...p, didascalia: cleanCaption, autore: cleanAuthor } : p
        )
      );
      if (lightboxPhoto?.id === editingPhoto.id) {
        setLightboxPhoto({ ...lightboxPhoto, didascalia: cleanCaption, autore: cleanAuthor });
      }
      setEditingPhoto(null);
    } catch {
      setEditFeedback('Non è stato possibile salvare le modifiche. Riprova tra poco.');
    } finally {
      setSavingEdit(false);
    }
  };

  const tabs: Array<{ id: GalleryTab; label: string }> = [
    { id: 'tutte', label: 'Tutte' },
    { id: 'miei', label: 'I tuoi scatti' },
    { id: 'invitati', label: 'Scatti degli Invitati' },
  ];

  const isOwnPhoto = (photo: GalleryPhoto): boolean =>
    Boolean(invitation && photo.codiceInvito && photo.codiceInvito === invitation.codice);

  return (
    <section id="galleria" className="bg-[#F8F2E4]">
      {/* Header Rosso Peperoncino */}
      <div className="bg-[#9E2118] text-[#F8F2E4] py-16 md:py-20 px-6 border-b-4 border-[#C48F1A]">
        <div className="max-w-4xl mx-auto text-center">
          <p className="font-classical text-xs tracking-[0.26em] uppercase text-[#F3D27A] mb-3">
            Capitolo IV · Immagini &amp; Ricordi
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-medium text-white">
            Galleria Fotografica
          </h1>
          <div className="greek-meander-border w-64 sm:w-80 md:w-[26rem] max-w-full mx-auto my-5" aria-hidden="true" />
          <p className="text-[15px] text-[#F8F2E4]/95 max-w-2xl mx-auto leading-relaxed">
            Rivivete insieme a noi le emozioni del 9 maggio: condividete i vostri scatti direttamente dal telefono o dal computer.
          </p>
        </div>
      </div>

      <div className="py-14 md:py-20 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Banner caricamento foto privato (senza accesso diretto a Google Drive) */}
          <div className="mb-8 bg-[#10324E] text-[#F8F2E4] border-2 border-[#C48F1A] rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-4 max-w-2xl">
                <div className="w-12 h-12 rounded-2xl bg-[#194B73] border border-[#C48F1A] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5 text-[#F3D27A]" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#F3D27A]">
                    Raccolta Privata · Invitati Autenticati
                  </p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-white">
                    {WEDDING_CONFIG.albumCondiviso.titolo}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#F8F2E4]/90 leading-relaxed">
                    {WEDDING_CONFIG.albumCondiviso.descrizione}
                  </p>
                </div>
              </div>

              {invitation ? (
                <button
                  type="button"
                  onClick={() => setUploadPanelOpen(true)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#C48F1A] text-[#10324E] text-xs font-bold tracking-wider uppercase hover:bg-[#F3D27A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  <span>Carica le tue foto</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openModal}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#C48F1A] text-[#10324E] text-xs font-bold tracking-wider uppercase hover:bg-[#F3D27A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>Inserisci codice invito</span>
                </button>
              )}
            </div>

            {!invitation && (
              <p className="mt-4 pt-4 border-t border-white/15 text-xs text-[#F8F2E4]/85">
                Per caricare nuove fotografie, vedere i tuoi scatti e modificare le didascalie delle tue foto, accedi prima con il tuo codice d’invito personale.
              </p>
            )}
          </div>

          {/* Popup caricamento multiplo */}
          {invitation && uploadPanelOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Carica le tue fotografie"
              onClick={() => {
                if (!isUploading) setUploadPanelOpen(false);
              }}
              className="fixed inset-0 z-[60] bg-[#10324E]/80 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-6"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:max-w-3xl bg-[#FCF9F1] border-0 sm:border-2 sm:border-[#C48F1A] rounded-none sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col"
              >
                {/* Header Popup Blu Ceramica */}
                <div className="bg-[#194B73] text-[#F8F2E4] px-6 pt-[calc(1rem+env(safe-area-inset-top))] pb-4 sm:py-5 border-b-2 border-[#C48F1A] flex items-start justify-between gap-4 shrink-0">
                  <div>
                    <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#F3D27A]">
                      Galleria Privata · {invitation.nomeVisualizzato}
                    </p>
                    <h3 className="mt-0.5 font-serif text-2xl sm:text-3xl text-white">
                      Carica le tue fotografie
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={isUploading}
                    aria-label="Chiudi popup di caricamento"
                    onClick={() => setUploadPanelOpen(false)}
                    className="w-9 h-9 rounded-full bg-[#10324E]/60 hover:bg-[#10324E] text-[#F3D27A] hover:text-white flex items-center justify-center cursor-pointer disabled:opacity-50 shrink-0 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Corpo scrollabile */}
                <div className="flex-1 overflow-y-auto px-5 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-7 space-y-6 overscroll-contain">
                  <p className="text-xs sm:text-sm text-[#4E4536] leading-relaxed">
                    Puoi selezionare più foto contemporaneamente da smartphone o computer. Formati ammessi: <strong>JPG, JPEG, PNG, WebP</strong> · limite massimo <strong>5 MB</strong> per immagine.
                  </p>

                  {!hasUploadBackend && (
                    <div className="rounded-2xl bg-[#F2E3BA] border border-[#C48F1A] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#10324E]">
                      <AlertCircle className="w-5 h-5 text-[#6B4A08] shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="leading-relaxed">
                        L’anteprima e la verifica dei file sono già pronte. Per attivare l’invio definitivo è necessario collegare l’endpoint privato del sito (<code className="font-mono text-xs bg-white/80 rounded px-1 py-0.5">VITE_DRIVE_APPS_SCRIPT_URL</code>).
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                    <div>
                      <label
                        htmlFor="gallery-author-name"
                        className="block text-xs font-bold uppercase tracking-wider text-[#194B73] mb-1.5"
                      >
                        Nome mostrato accanto alle foto
                      </label>
                      <input
                        id="gallery-author-name"
                        type="text"
                        maxLength={120}
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        placeholder={invitation.nomeVisualizzato}
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#CDB88E] focus:border-[#194B73] focus:outline-none text-base sm:text-sm text-[#1F1B14]"
                      />
                    </div>

                    <div>
                      <input
                        ref={fileInputRef}
                        id="gallery-file-input"
                        type="file"
                        accept={ALLOWED_PHOTO_ACCEPT}
                        multiple
                        onChange={handleFileSelection}
                        disabled={isUploading}
                        className="sr-only"
                      />
                      <label
                        htmlFor="gallery-file-input"
                        className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border-2 border-dashed border-[#194B73] bg-[#EAF0F5] hover:bg-[#dce7f0] text-[#10324E] text-sm font-semibold transition-colors ${
                          isUploading ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                        }`}
                      >
                        <Upload className="w-4 h-4 text-[#194B73]" aria-hidden="true" />
                        <span>Seleziona una o più foto</span>
                      </label>
                    </div>
                  </div>

                  {/* Errori di validazione sui file scelti */}
                  {selectionErrors.length > 0 && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-[#FDECEC] border border-[#9E2118]/40 p-4 text-xs sm:text-sm text-[#7A1811] space-y-1.5"
                    >
                      <p className="font-bold flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Alcuni file non sono stati aggiunti:</span>
                      </p>
                      <ul className="list-disc pl-5 space-y-1">
                        {selectionErrors.map((err, idx) => (
                          <li key={idx}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Anteprima prima dell'invio */}
                  {selectedItems.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#194B73]">
                          Anteprima selezione ({selectedItems.length} foto)
                        </p>
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={clearSelectedItems}
                          className="text-xs font-semibold text-[#9E2118] hover:underline disabled:opacity-50 cursor-pointer"
                        >
                          Rimuovi tutte
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {selectedItems.map((item) => (
                          <div
                            key={item.localId}
                            className="bg-white border border-[#CDB88E] rounded-2xl overflow-hidden shadow-sm flex flex-col"
                          >
                            <div className="relative aspect-[4/3] bg-[#EFE5CE] overflow-hidden">
                              <img
                                src={item.previewUrl}
                                alt={`Anteprima di ${item.file.name}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                disabled={isUploading}
                                aria-label={`Rimuovi ${item.file.name} dalla selezione`}
                                onClick={() => handleRemoveSelected(item.localId)}
                                className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#181511]/80 hover:bg-[#9E2118] text-white flex items-center justify-center cursor-pointer disabled:opacity-50 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="p-3.5 space-y-2">
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[#4E4536]">
                                <span className="truncate font-medium text-[#1F1B14]">
                                  {item.file.name}
                                </span>
                                <span className="shrink-0 tabular-nums font-semibold">
                                  {formatFileSize(item.file.size)}
                                </span>
                              </div>
                              <input
                                type="text"
                                maxLength={260}
                                disabled={isUploading}
                                value={item.caption}
                                onChange={(e) =>
                                  handleUpdateSelectedCaption(item.localId, e.target.value)
                                }
                                placeholder="Aggiungi una didascalia (opzionale)"
                                className="w-full px-3 py-2 rounded-lg bg-[#FCF9F1] border border-[#CDB88E] focus:border-[#194B73] focus:outline-none text-base sm:text-xs text-[#1F1B14]"
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Barra avanzamento */}
                      {uploadProgress && isUploading && (
                        <div className="rounded-2xl bg-[#EAF0F5] border border-[#194B73]/30 p-4 space-y-2" aria-live="polite">
                          <div className="flex items-center justify-between text-xs font-semibold text-[#10324E]">
                            <span className="inline-flex items-center gap-2">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#194B73]" aria-hidden="true" />
                              <span>
                                Caricamento foto {uploadProgress.current} di {uploadProgress.total}...
                              </span>
                            </span>
                            <span className="tabular-nums">{uploadProgress.percent}%</span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-white overflow-hidden border border-[#CDB88E]/60">
                            <div
                              className="h-full rounded-full bg-[#194B73] transition-all duration-300"
                              style={{ width: `${uploadProgress.percent}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pt-2">
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => setUploadPanelOpen(false)}
                          className="px-5 py-2.5 rounded-full border border-[#CDB88E] bg-white hover:bg-[#EAF0F5] text-[#10324E] text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          Chiudi
                        </button>
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => void handleUploadAll()}
                          className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#2E4420] hover:bg-[#213217] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-70 cursor-pointer transition-colors"
                        >
                          {isUploading ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Upload className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>
                            {isUploading
                              ? 'Invio in corso...'
                              : `Invia ${selectedItems.length} ${selectedItems.length === 1 ? 'fotografia' : 'fotografie'}`}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {uploadError && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-[#FDECEC] border border-[#9E2118]/40 p-4 text-xs sm:text-sm text-[#7A1811]"
                    >
                      {uploadError}
                    </div>
                  )}

                  {uploadSummary && (
                    <div
                      role="status"
                      className="rounded-2xl bg-[#EDF4E8] border border-[#2E4420]/40 p-4 text-xs sm:text-sm text-[#213217] space-y-2"
                    >
                      <p className="font-bold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#2E4420] shrink-0" aria-hidden="true" />
                        <span>
                          {uploadSummary.uploaded > 0
                            ? `Caricamento completato! ${uploadSummary.uploaded} ${uploadSummary.uploaded === 1 ? 'foto pubblicata' : 'foto pubblicate'} e subito visibili a tutti gli invitati.`
                            : 'Nessuna fotografia è stata inviata.'}
                        </span>
                      </p>
                      {uploadSummary.failed.length > 0 && (
                        <div className="text-[#7A1811]">
                          <p className="font-semibold">File non caricati:</p>
                          <ul className="list-disc pl-5 mt-1 space-y-0.5">
                            {uploadSummary.failed.map((f, idx) => (
                              <li key={idx}>{f}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Barra filtri: solo Tutte, I tuoi scatti, Scatti degli Invitati */}
          <div
            ref={gridTopRef}
            className="scroll-mt-24 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b-2 border-[#C48F1A]"
          >
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtra galleria">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide whitespace-nowrap transition-colors border cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#194B73] border-[#194B73] text-white'
                      : 'bg-[#FCF9F1] border-[#CDB88E] text-[#10324E] hover:bg-[#EAF0F5] hover:border-[#194B73]'
                  }`}
                >
                  {tab.label}
                  {tabCounts[tab.id] > 0 && (
                    <span
                      className={`ml-1.5 text-[10px] font-bold tabular-nums ${
                        activeTab === tab.id ? 'text-[#F3D27A]' : 'text-[#6B4A08]'
                      }`}
                    >
                      ({tabCounts[tab.id]})
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {visiblePhotos.length > 0 && (
                <p className="text-xs text-[#4E4536] tabular-nums shrink-0">
                  Mostrate {startIndex + 1}–{Math.min(startIndex + PHOTOS_PER_PAGE, visiblePhotos.length)} di{' '}
                  <strong className="text-[#10324E]">{visiblePhotos.length}</strong> foto
                </p>
              )}
              <button
                type="button"
                onClick={() => setRefreshTick((t) => t + 1)}
                title="Aggiorna galleria"
                aria-label="Aggiorna galleria"
                className="w-8 h-8 rounded-full border border-[#CDB88E] bg-[#FCF9F1] hover:bg-[#EAF0F5] text-[#10324E] flex items-center justify-center cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Contenuto della tab selezionata */}
          {activeTab === 'miei' && !invitation ? (
            <div className="mt-10 bg-[#FCF9F1] border border-[#CDB88E] rounded-3xl p-10 text-center max-w-2xl mx-auto">
              <KeyRound className="w-9 h-9 text-[#194B73] mx-auto mb-3" aria-hidden="true" />
              <h3 className="font-serif text-2xl sm:text-3xl text-[#10324E]">
                Accedi con il tuo codice invito
              </h3>
              <p className="mt-2 text-sm text-[#4E4536] leading-relaxed">
                Inserisci il codice del tuo invito per rivedere gli scatti che hai caricato e modificarne le didascalie.
              </p>
              <button
                type="button"
                onClick={openModal}
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#194B73] hover:bg-[#10324E] text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>Inserisci codice invito</span>
              </button>
            </div>
          ) : visiblePhotos.length === 0 ? (
            <div className="py-16 px-6 text-center text-[#4E4536] max-w-2xl mx-auto space-y-3">
              {loadingPhotos ? (
                <p className="font-serif italic text-xl">Caricamento degli scatti in corso...</p>
              ) : activeTab === 'miei' ? (
                <>
                  <p className="font-serif italic text-xl">
                    Non hai ancora caricato fotografie con questo invito.
                  </p>
                  <button
                    type="button"
                    onClick={() => setUploadPanelOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#194B73] hover:bg-[#10324E] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    <span>Carica il primo scatto</span>
                  </button>
                </>
              ) : (
                <p className="font-serif italic text-xl">
                  Non ci sono ancora fotografie approvate in questa sezione. Torna presto o carica il primo ricordo!
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedPhotos.map((photo) => {
                  const formattedDate = formatUploadDate(photo.dataCaricamento);
                  const canEditMetadata = isOwnPhoto(photo);
                  return (
                    <figure
                      key={photo.id}
                      className="group flex flex-col bg-[#FCF9F1] border border-[#CDB88E] rounded-2xl overflow-hidden shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(photo)}
                        className="relative aspect-[4/3] overflow-hidden bg-[#E8E0D1] cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#C48F1A]"
                      >
                        <EditorialImage
                          src={photo.url}
                          alt={photo.didascalia || `Fotografia condivisa da ${photo.autore}`}
                          width={800}
                          height={600}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                        {!photo.approvata && (
                          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F2E3BA]/95 border border-[#C48F1A] text-[#6B4A08] text-[10px] font-bold uppercase tracking-wider shadow-sm">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            <span>In attesa di approvazione</span>
                          </span>
                        )}
                      </button>

                      <figcaption className="p-4 flex flex-col gap-2 flex-1 justify-between">
                        <div>
                          {photo.didascalia && (
                            <p className="font-serif italic text-[16px] text-[#1F1B14] leading-snug">
                              {photo.didascalia}
                            </p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-[#CDB88E]/60 flex items-center justify-between gap-2">
                          <div className="min-w-0 space-y-0.5 text-[11px] text-[#4E4536]">
                            <p className="flex items-center gap-1.5 font-semibold text-[#10324E] truncate">
                              <User className="w-3 h-3 text-[#6B4A08] shrink-0" aria-hidden="true" />
                              <span className="truncate">{photo.autore}</span>
                            </p>
                            {formattedDate && (
                              <p className="flex items-center gap-1.5 tabular-nums">
                                <Calendar className="w-3 h-3 text-[#6B4A08] shrink-0" aria-hidden="true" />
                                <span>{formattedDate}</span>
                              </p>
                            )}
                          </div>

                          {canEditMetadata && (
                            <button
                              type="button"
                              onClick={() => openEditModal(photo)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EAF0F5] border border-[#194B73]/30 hover:border-[#194B73] text-[#194B73] text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>Modifica</span>
                            </button>
                          )}
                        </div>
                      </figcaption>
                    </figure>
                  );
                })}
              </div>

              {/* Paginazione */}
              {totalPages > 1 && (
                <nav
                  aria-label="Paginazione galleria"
                  className="mt-12 flex flex-wrap items-center justify-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage - 1)}
                    disabled={safePage === 1}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-semibold border border-[#CDB88E] bg-[#FCF9F1] text-[#10324E] hover:border-[#194B73] hover:bg-[#EAF0F5] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Precedente</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalPages }, (_, idx) => {
                      const page = idx + 1;
                      const isActive = page === safePage;
                      return (
                        <button
                          key={page}
                          type="button"
                          aria-current={isActive ? 'page' : undefined}
                          onClick={() => handlePageChange(page)}
                          className={`w-9 h-9 rounded-full text-xs font-bold tabular-nums border transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#194B73] border-[#194B73] text-white'
                              : 'bg-[#FCF9F1] border-[#CDB88E] text-[#10324E] hover:border-[#194B73] hover:bg-[#EAF0F5]'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage + 1)}
                    disabled={safePage === totalPages}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-semibold border border-[#CDB88E] bg-[#FCF9F1] text-[#10324E] hover:border-[#194B73] hover:bg-[#EAF0F5] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span>Successiva</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {/* Lightbox a dimensione intera */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Anteprima fotografia"
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-[#181511]/90 flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full bg-[#F8F2E4] border-2 border-[#C48F1A] rounded-3xl shadow-2xl overflow-hidden relative"
          >
            <button
              type="button"
              aria-label="Chiudi anteprima"
              onClick={() => setLightboxPhoto(null)}
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-[#F8F2E4]/95 border border-[#CDB88E] flex items-center justify-center text-[#1F1B14] hover:bg-white cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="max-h-[75vh] overflow-hidden bg-[#181511]">
              <EditorialImage
                key={lightboxPhoto.id}
                src={lightboxPhoto.url}
                alt={lightboxPhoto.didascalia || lightboxPhoto.autore}
                className="w-full h-full max-h-[75vh] object-contain mx-auto"
              />
            </div>
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="font-serif italic text-lg text-[#1F1B14]">
                {lightboxPhoto.didascalia || 'Ricordo del matrimonio'}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#4E4536] shrink-0">
                <span className="font-semibold text-[#10324E]">{lightboxPhoto.autore}</span>
                {formatUploadDate(lightboxPhoto.dataCaricamento) && (
                  <span className="tabular-nums">
                    {formatUploadDate(lightboxPhoto.dataCaricamento)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modale modifica metadati (solo per le proprie fotografie, nessuna eliminazione) */}
      {editingPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Modifica informazioni fotografia"
          onClick={() => setEditingPhoto(null)}
          className="fixed inset-0 z-50 bg-[#181511]/80 flex items-center justify-center p-4"
        >
          <form
            noValidate
            onSubmit={handleSaveMetadata}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="bg-[#194B73] text-[#F8F2E4] px-6 py-4 border-b-2 border-[#C48F1A] flex items-center justify-between">
              <h3 className="font-serif text-2xl text-white">Modifica didascalia</h3>
              <button
                type="button"
                aria-label="Chiudi modifica"
                onClick={() => setEditingPhoto(null)}
                className="w-8 h-8 rounded-full bg-[#10324E]/60 hover:bg-[#10324E] flex items-center justify-center text-[#F3D27A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label
                  htmlFor="edit-photo-author"
                  className="block text-xs font-bold uppercase tracking-wider text-[#194B73] mb-1.5"
                >
                  Autore *
                </label>
                <input
                  id="edit-photo-author"
                  type="text"
                  required
                  maxLength={120}
                  aria-invalid={Boolean(editFeedback)}
                  value={editAuthor}
                  onChange={(e) => {
                    setEditAuthor(e.target.value);
                    if (editFeedback) setEditFeedback('');
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-white border focus:outline-none text-base sm:text-sm text-[#1F1B14] ${
                    editFeedback
                      ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                      : 'border-[#CDB88E] focus:border-[#194B73]'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="edit-photo-caption"
                  className="block text-xs font-bold uppercase tracking-wider text-[#194B73] mb-1.5"
                >
                  Didascalia
                </label>
                <textarea
                  id="edit-photo-caption"
                  rows={3}
                  maxLength={260}
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  placeholder="Racconta questo momento..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CDB88E] focus:border-[#194B73] focus:outline-none text-base sm:text-sm text-[#1F1B14]"
                />
              </div>

              {editFeedback && (
                <p
                  data-field-error="true"
                  role="alert"
                  className="text-xs font-medium text-[#7A1811] bg-[#FDECEC] border border-[#9E2118]/30 rounded-xl px-3 py-2"
                >
                  {editFeedback}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPhoto(null)}
                  className="px-4 py-2 rounded-full border border-[#CDB88E] text-xs font-semibold text-[#10324E] hover:bg-[#EAF0F5] cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full bg-[#194B73] hover:bg-[#10324E] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-70 cursor-pointer"
                >
                  {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>{savingEdit ? 'Salvataggio...' : 'Salva modifiche'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {isUploading && (
        <LoadingOverlay
          message="Caricamento fotografie..."
          submessage={
            uploadProgress
              ? `Invio in corso: ${uploadProgress.current} di ${uploadProgress.total} (${uploadProgress.percent}%)`
              : 'Attendere qualche istante, non chiudere la finestra.'
          }
        />
      )}

      {savingEdit && (
        <LoadingOverlay message="Salvataggio modifiche..." />
      )}
    </section>
  );
}
