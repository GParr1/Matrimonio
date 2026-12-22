import { useEffect, useMemo, useRef, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { Camera, ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { CURATED_GALLERY_PHOTOS, WEDDING_CONFIG } from '../config/weddingConfig';
import type { GalleryPhoto, PhotoCategory } from '../types/wedding';
import { EditorialImage } from './EditorialImage';

const PHOTOS_PER_PAGE = 6;

const CATEGORY_TABS: Array<{ id: 'tutte' | PhotoCategory; label: string }> = [
  { id: 'tutte', label: 'Tutte' },
  { id: 'sposi', label: 'Gli Sposi' },
  { id: 'luoghi', label: 'Calabria & Luoghi' },
  { id: 'dettagli', label: 'Dettagli' },
  { id: 'invitati', label: 'Scatti degli Invitati' },
];

interface DrivePhotoItem {
  id?: string;
  name?: string;
  author?: string;
  createdTime?: string;
  thumbUrl?: string;
  url?: string;
}

function isSafeHttpsUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    return new URL(raw).protocol === 'https:';
  } catch {
    return false;
  }
}

export function GallerySection() {
  const [firestorePhotos, setFirestorePhotos] = useState<GalleryPhoto[]>([]);
  const [drivePhotos, setDrivePhotos] = useState<GalleryPhoto[]>([]);
  const [loadingGuestPhotos, setLoadingGuestPhotos] = useState(true);
  const [activeCategory, setActiveCategory] = useState<'tutte' | PhotoCategory>('tutte');
  const [currentPage, setCurrentPage] = useState(1);
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [albumNoticeOpen, setAlbumNoticeOpen] = useState(false);
  const gridTopRef = useRef<HTMLDivElement>(null);

  const albumUrl = WEDDING_CONFIG.albumCondiviso.url.trim();
  const hasAlbumUrl = isSafeHttpsUrl(albumUrl);
  const driveFolderId = WEDDING_CONFIG.albumCondiviso.driveFolderId.trim();
  const driveAppsScriptUrl = WEDDING_CONFIG.albumCondiviso.driveAppsScriptUrl.trim();
  const hasAppsScript = isSafeHttpsUrl(driveAppsScriptUrl);
  const safeDriveFolderId = /^[a-zA-Z0-9_-]{8,128}$/.test(driveFolderId) ? driveFolderId : '';
  const driveEmbedUrl = safeDriveFolderId
    ? `https://drive.google.com/embeddedfolderview?id=${safeDriveFolderId}#grid`
    : '';

  useEffect(() => {
    let active = true;

    async function loadFirestorePhotos() {
      try {
        const q = query(
          collection(db, 'gallery'),
          where('approvata', '==', true),
          limit(120)
        );
        const snap = await getDocs(q);
        if (!active) return;
        const loaded = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GalleryPhoto, 'id'>),
          }))
          .sort((a, b) => (b.dataCaricamento || '').localeCompare(a.dataCaricamento || ''));
        setFirestorePhotos(loaded);
      } catch {
        // Silenzioso se non ci sono ancora regole pubblicate o foto approvate
      }
    }

    async function loadDriveAppsScriptPhotos() {
      if (!hasAppsScript) return;
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 8000);
      try {
        const url = new URL(driveAppsScriptUrl);
        if (safeDriveFolderId && !url.searchParams.has('folderId')) {
          url.searchParams.set('folderId', safeDriveFolderId);
        }
        const res = await fetch(url.toString(), { signal: controller.signal });
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; photos?: DrivePhotoItem[] };
        if (!active || !Array.isArray(data.photos)) return;

        const mapped: GalleryPhoto[] = data.photos
          .filter((item) => isSafeHttpsUrl(item.thumbUrl || item.url))
          .map((item, idx) => ({
            id: `drive-${item.id || idx}`,
            url: isSafeHttpsUrl(item.thumbUrl) ? String(item.thumbUrl) : String(item.url),
            didascalia: item.name || 'Ricordo dagli invitati',
            autore: item.author || 'Invitato · Google Drive',
            categoria: 'invitati',
            approvata: true,
            dataCaricamento: item.createdTime || new Date().toISOString(),
          }));
        setDrivePhotos(mapped);
      } catch {
        // Se l'endpoint Apps Script non risponde, il fallback iframe Drive rimane disponibile
      } finally {
        window.clearTimeout(timer);
      }
    }

    async function loadAll() {
      setLoadingGuestPhotos(true);
      await Promise.all([loadFirestorePhotos(), loadDriveAppsScriptPhotos()]);
      if (active) setLoadingGuestPhotos(false);
    }

    void loadAll();
    return () => {
      active = false;
    };
  }, [hasAppsScript, driveAppsScriptUrl, safeDriveFolderId]);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPhoto]);

  const guestPhotos = useMemo(
    () =>
      [...drivePhotos, ...firestorePhotos].sort((a, b) =>
        (b.dataCaricamento || '').localeCompare(a.dataCaricamento || '')
      ),
    [drivePhotos, firestorePhotos]
  );

  const allPhotos = useMemo(
    () => [...guestPhotos, ...CURATED_GALLERY_PHOTOS],
    [guestPhotos]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<'tutte' | PhotoCategory, number> = {
      tutte: allPhotos.length,
      sposi: 0,
      luoghi: 0,
      dettagli: 0,
      invitati: 0,
    };
    for (const p of allPhotos) {
      if (p.categoria in counts) {
        counts[p.categoria] += 1;
      }
    }
    return counts;
  }, [allPhotos]);

  const visiblePhotos = useMemo(() => {
    if (activeCategory === 'tutte') return allPhotos;
    return allPhotos.filter((p) => p.categoria === activeCategory);
  }, [allPhotos, activeCategory]);

  const totalPages = Math.max(1, Math.ceil(visiblePhotos.length / PHOTOS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PHOTOS_PER_PAGE;
  const paginatedPhotos = useMemo(
    () => visiblePhotos.slice(startIndex, startIndex + PHOTOS_PER_PAGE),
    [visiblePhotos, startIndex]
  );

  const showDriveIframe =
    Boolean(driveEmbedUrl) &&
    !hasAppsScript &&
    (activeCategory === 'invitati' || activeCategory === 'tutte');

  const handleCategoryChange = (cat: 'tutte' | PhotoCategory) => {
    setActiveCategory(cat);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="galleria" className="bg-[#F8F2E4]">
      {/* Rosso Peperoncino Header Band */}
      <div className="bg-[#9E2118] text-[#F8F2E4] py-16 md:py-20 px-6 border-b-4 border-[#C48F1A]">
        <div className="max-w-4xl mx-auto text-center">
          <p className="font-classical text-xs tracking-[0.26em] uppercase text-[#F3D27A] mb-3">
            Capitolo IV · Immagini &amp; Ricordi
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-medium text-white">
            Galleria Fotografica
          </h1>
          <div className="greek-meander-border w-40 mx-auto my-5" aria-hidden="true" />
          <p className="text-[15px] text-[#F8F2E4]/95 max-w-2xl mx-auto leading-relaxed">
            Scorci della nostra terra, dettagli che raccontano la giornata e i ricordi condivisi da chi festeggerà insieme a noi.
          </p>
        </div>
      </div>

      <div className="py-14 md:py-20 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Shared Album Banner (Google Drive gratuito) */}
          <div className="mb-10 bg-[#10324E] text-[#F8F2E4] border-2 border-[#C48F1A] rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="w-12 h-12 rounded-2xl bg-[#194B73] border border-[#C48F1A] flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5 text-[#F3D27A]" aria-hidden="true" />
              </div>
              <div>
                <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#F3D27A]">
                  Google Drive · Cartella Condivisa
                </p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-white">
                  {WEDDING_CONFIG.albumCondiviso.titolo}
                </h2>
                <p className="mt-1.5 text-sm text-[#F8F2E4]/90 leading-relaxed">
                  {WEDDING_CONFIG.albumCondiviso.descrizione}
                </p>
              </div>
            </div>

            {hasAlbumUrl ? (
              <a
                href={albumUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#C48F1A] text-[#10324E] text-xs font-bold tracking-wider uppercase hover:bg-[#F3D27A] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Apri / Carica su Drive</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setAlbumNoticeOpen((v) => !v)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#C48F1A] text-[#10324E] text-xs font-bold tracking-wider uppercase hover:bg-[#F3D27A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Carica le tue foto</span>
              </button>
            )}
          </div>

          {!hasAlbumUrl && albumNoticeOpen && (
            <div className="mb-10 bg-[#F2E3BA] border border-[#C48F1A] rounded-2xl p-5 sm:p-6 flex items-start justify-between gap-4">
              <div className="text-sm text-[#10324E] leading-relaxed">
                <p className="font-semibold">
                  Il link alla cartella condivisa sarà disponibile in occasione del matrimonio.
                </p>
                <p className="mt-1 text-[#4E4536]">
                  Incolla il link in <code className="font-mono text-xs bg-white/80 rounded-md px-1.5 py-0.5 text-[#10324E]">WEDDING_CONFIG.albumCondiviso.url</code>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Chiudi avviso"
                onClick={() => setAlbumNoticeOpen(false)}
                className="p-1.5 rounded-full text-[#10324E] hover:bg-white/60 hover:text-[#9E2118] cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Filter Bar */}
          <div
            ref={gridTopRef}
            className="scroll-mt-24 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b-2 border-[#C48F1A]"
          >
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtra galleria">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === tab.id}
                  onClick={() => handleCategoryChange(tab.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide whitespace-nowrap transition-colors border cursor-pointer ${
                    activeCategory === tab.id
                      ? 'bg-[#194B73] border-[#194B73] text-white'
                      : 'bg-[#FCF9F1] border-[#CDB88E] text-[#10324E] hover:bg-[#EAF0F5] hover:border-[#194B73]'
                  }`}
                >
                  {tab.label}
                  {categoryCounts[tab.id] > 0 && (
                    <span
                      className={`ml-1.5 text-[10px] font-bold tabular-nums ${
                        activeCategory === tab.id ? 'text-[#F3D27A]' : 'text-[#6B4A08]'
                      }`}
                    >
                      ({categoryCounts[tab.id]})
                    </span>
                  )}
                </button>
              ))}
            </div>

            {visiblePhotos.length > 0 && (
              <p className="text-xs text-[#4E4536] tabular-nums shrink-0">
                Mostrate {startIndex + 1}–{Math.min(startIndex + PHOTOS_PER_PAGE, visiblePhotos.length)} di{' '}
                <strong className="text-[#10324E]">{visiblePhotos.length}</strong> foto
              </p>
            )}
          </div>

          {/* Photo Grid */}
          {visiblePhotos.length === 0 && !showDriveIframe ? (
            <div className="py-16 px-6 text-center text-[#4E4536] max-w-2xl mx-auto">
              {loadingGuestPhotos && activeCategory === 'invitati' ? (
                <p className="font-serif italic text-xl">Caricamento degli scatti in corso...</p>
              ) : (
                <p className="font-serif italic text-xl">
                  Nessuno scatto ancora pubblicato in questa categoria.
                </p>
              )}
            </div>
          ) : (
            <>
              {visiblePhotos.length > 0 && (
                <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {paginatedPhotos.map((photo) => (
                    <figure key={photo.id} className="group flex flex-col">
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(photo)}
                        className="aspect-[4/3] overflow-hidden rounded-2xl bg-[#E8E0D1] border border-[#CDB88E] shadow-sm cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#C48F1A]"
                      >
                        <EditorialImage
                          src={photo.url}
                          alt={photo.didascalia || `Fotografia condivisa da ${photo.autore}`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      </button>
                      <figcaption className="mt-2.5 flex flex-col gap-0.5 px-1">
                        {photo.didascalia && (
                          <span className="font-serif italic text-[15px] text-[#1F1B14]">
                            {photo.didascalia}
                          </span>
                        )}
                        <span className="text-xs text-[#4E4536]">{photo.autore}</span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}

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

              {/* Riquadro ufficiale Google Drive (attivo subito finché non si collega Apps Script) */}
              {showDriveIframe && (
                <div className="mt-12 bg-[#FCF9F1] border-2 border-[#CDB88E] rounded-3xl overflow-hidden shadow-sm">
                  <div className="px-6 py-4 bg-[#EAF0F5] border-b border-[#CDB88E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-classical text-[11px] tracking-[0.2em] uppercase text-[#194B73]">
                        Scatti degli Invitati · Live da Google Drive
                      </p>
                      <p className="text-xs text-[#4E4536] mt-0.5">
                        Le foto caricate nella cartella condivisa compaiono qui automaticamente.
                      </p>
                    </div>
                    {hasAlbumUrl && (
                      <a
                        href={albumUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#194B73] hover:bg-[#10324E] text-white text-[11px] font-bold uppercase tracking-wider shrink-0 transition-colors"
                      >
                        <span>Carica foto</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <div className="p-3 sm:p-4 bg-white">
                    <iframe
                      title="Scatti degli invitati su Google Drive"
                      src={driveEmbedUrl}
                      loading="lazy"
                      className="w-full h-[540px] rounded-2xl border border-[#CDB88E]/60 bg-[#FCF9F1]"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Lightbox Modal */}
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
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="font-serif italic text-lg text-[#1F1B14]">
                {lightboxPhoto.didascalia || 'Ricordo del matrimonio'}
              </p>
              <p className="text-xs text-[#4E4536] shrink-0">{lightboxPhoto.autore}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
