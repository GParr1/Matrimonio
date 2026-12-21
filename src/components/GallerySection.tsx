import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { Camera, ExternalLink, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { CURATED_GALLERY_PHOTOS, WEDDING_CONFIG } from '../config/weddingConfig';
import type { GalleryPhoto, PhotoCategory } from '../types/wedding';
import { EditorialImage } from './EditorialImage';

const CATEGORY_TABS: Array<{ id: 'tutte' | PhotoCategory; label: string }> = [
  { id: 'tutte', label: 'Tutte' },
  { id: 'sposi', label: 'Gli Sposi' },
  { id: 'luoghi', label: 'Calabria & Luoghi' },
  { id: 'dettagli', label: 'Dettagli' },
  { id: 'invitati', label: 'Scatti degli Invitati' },
];

export function GallerySection() {
  const [guestPhotos, setGuestPhotos] = useState<GalleryPhoto[]>([]);
  const [activeCategory, setActiveCategory] = useState<'tutte' | PhotoCategory>('tutte');
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [albumNoticeOpen, setAlbumNoticeOpen] = useState(false);

  const albumUrl = WEDDING_CONFIG.albumCondiviso.url.trim();
  const hasAlbumUrl = /^https?:\/\//i.test(albumUrl);

  useEffect(() => {
    let active = true;
    async function loadApprovedPhotos() {
      try {
        const q = query(
          collection(db, 'gallery'),
          where('approvata', '==', true),
          orderBy('dataCaricamento', 'desc'),
          limit(40)
        );
        const snap = await getDocs(q);
        if (!active) return;
        setGuestPhotos(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GalleryPhoto, 'id'>),
          }))
        );
      } catch {
        // Silenzioso se non ci sono ancora indici/regole pubblicate o foto approvate
      }
    }
    void loadApprovedPhotos();
    return () => {
      active = false;
    };
  }, []);

  const allPhotos = useMemo(
    () => [...guestPhotos, ...CURATED_GALLERY_PHOTOS],
    [guestPhotos]
  );

  const visiblePhotos = useMemo(() => {
    if (activeCategory === 'tutte') return allPhotos;
    return allPhotos.filter((p) => p.categoria === activeCategory);
  }, [allPhotos, activeCategory]);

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
          {/* Shared Album Banner (Google Foto / Drive — 100% gratuito, senza Firebase Storage) */}
          <div className="mb-10 bg-[#10324E] text-[#F8F2E4] border-2 border-[#C48F1A] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="w-11 h-11 bg-[#194B73] border border-[#C48F1A] flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5 text-[#F3D27A]" aria-hidden="true" />
              </div>
              <div>
                <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#F3D27A]">
                  Google Foto · Google Drive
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
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#C48F1A] text-[#10324E] text-xs font-bold tracking-wider uppercase hover:bg-[#F3D27A] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Apri Album Condiviso</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setAlbumNoticeOpen((v) => !v)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#C48F1A] text-[#10324E] text-xs font-bold tracking-wider uppercase hover:bg-[#F3D27A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Carica le tue foto</span>
              </button>
            )}
          </div>

          {!hasAlbumUrl && albumNoticeOpen && (
            <div className="mb-10 bg-[#F2E3BA] border border-[#C48F1A] p-5 sm:p-6 flex items-start justify-between gap-4">
              <div className="text-sm text-[#10324E] leading-relaxed">
                <p className="font-semibold">
                  Il link all’album condiviso sarà disponibile in occasione del matrimonio.
                </p>
                <p className="mt-1 text-[#4E4536]">
                  Appena creato l’album gratuito su Google Foto o Google Drive, basterà incollarne il link in <code className="font-mono text-xs bg-white/80 px-1.5 py-0.5 text-[#10324E]">WEDDING_CONFIG.albumCondiviso.url</code> per attivare il pulsante diretto per tutti gli invitati.
                </p>
              </div>
              <button
                type="button"
                aria-label="Chiudi avviso"
                onClick={() => setAlbumNoticeOpen(false)}
                className="p-1 text-[#10324E] hover:text-[#9E2118] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b-2 border-[#C48F1A]">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtra galleria">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === tab.id}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap transition-colors border cursor-pointer ${
                    activeCategory === tab.id
                      ? 'bg-[#194B73] border-[#194B73] text-white'
                      : 'bg-[#FCF9F1] border-[#CDB88E] text-[#10324E] hover:bg-[#EAF0F5] hover:border-[#194B73]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Photo Grid */}
          {visiblePhotos.length === 0 ? (
            <div className="py-16 text-center text-[#4E4536]">
              <p className="font-serif italic text-xl">
                Nessuno scatto ancora pubblicato in questa categoria.
              </p>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visiblePhotos.map((photo) => (
                <figure key={photo.id} className="group flex flex-col">
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="aspect-[4/3] overflow-hidden bg-[#E8E0D1] border border-[#CDB88E] cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#C48F1A]"
                  >
                    <EditorialImage
                      src={photo.url}
                      alt={photo.didascalia || `Fotografia condivisa da ${photo.autore}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </button>
                  <figcaption className="mt-2.5 flex flex-col gap-0.5">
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
            className="max-w-4xl w-full bg-[#F8F2E4] border border-[#CDB88E] overflow-hidden relative"
          >
            <button
              type="button"
              aria-label="Chiudi anteprima"
              onClick={() => setLightboxPhoto(null)}
              className="absolute top-3 right-3 z-10 w-10 h-10 bg-[#F8F2E4]/95 border border-[#CDB88E] flex items-center justify-center text-[#1F1B14] hover:bg-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="max-h-[75vh] overflow-hidden bg-[#181511]">
              <EditorialImage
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
