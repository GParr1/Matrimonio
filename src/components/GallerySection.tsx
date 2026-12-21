import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { addDoc, collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Upload, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { db, handleFirestoreError, OperationType, storage } from '../lib/firebase';
import { CURATED_GALLERY_PHOTOS } from '../config/weddingConfig';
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
  const [uploadOpen, setUploadOpen] = useState(false);

  // Upload state
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [autore, setAutore] = useState('');
  const [didascalia, setDidascalia] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState('');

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
        // Silenzioso se non ci sono ancora indici/regole pubblicate o foto caricate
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

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setUploadError('Seleziona un file immagine valido (JPG, PNG o WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError('L’immagine supera il limite massimo di 8 MB.');
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUploadError('');
    if (!selectedFile) {
      setUploadError('Seleziona una fotografia da caricare.');
      return;
    }
    const cleanAuthor = autore.trim() || 'Invitato';
    setUploading(true);
    try {
      const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
      const storagePath = `gallery/${Date.now()}_${safeName}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, selectedFile, { contentType: selectedFile.type });
      const url = await getDownloadURL(storageRef);

      await addDoc(collection(db, 'gallery'), {
        url,
        storagePath,
        didascalia: didascalia.trim().slice(0, 260),
        autore: cleanAuthor.slice(0, 120),
        categoria: 'invitati',
        approvata: false,
        dataCaricamento: new Date().toISOString(),
      });

      setUploadSuccess(true);
      setSelectedFile(null);
      setDidascalia('');
      setAutore('');
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'gallery');
      } catch {
        setUploadError(
          'Caricamento non riuscito. Verifica che Firebase Storage sia attivo sul progetto o riprova più tardi.'
        );
      }
    } finally {
      setUploading(false);
    }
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
            Scorci della nostra terra, dettagli che raccontano la giornata e gli scatti condivisi da chi festeggerà insieme a noi.
          </p>
        </div>
      </div>

      <div className="py-14 md:py-20 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Filter Bar + Upload CTA */}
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

            <button
              type="button"
              onClick={() => {
                setUploadOpen((v) => !v);
                setUploadSuccess(false);
                setUploadError('');
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2E4420] text-white text-xs font-semibold tracking-wider uppercase hover:bg-[#213217] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Condividi una foto</span>
            </button>
          </div>

        {/* Upload Drawer */}
        {uploadOpen && (
          <div className="mt-6 bg-white border border-[#CDB88E] p-6 sm:p-8 max-w-2xl mx-auto">
            {uploadSuccess ? (
              <div className="text-center py-4">
                <CheckCircle2 className="w-8 h-8 text-[#2E4420] mx-auto mb-3" aria-hidden="true" />
                <p className="font-serif text-2xl text-[#1F1B14]">Grazie per lo scatto!</p>
                <p className="mt-2 text-sm text-[#4E4536]">
                  La tua fotografia è stata inviata e sarà visibile in galleria dopo l’approvazione degli sposi.
                </p>
                <button
                  type="button"
                  onClick={() => setUploadSuccess(false)}
                  className="mt-5 text-sm font-medium text-[#2E4420] underline underline-offset-4 cursor-pointer"
                >
                  Carica un’altra fotografia
                </button>
              </div>
            ) : (
              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-2xl text-[#1F1B14]">
                    Carica una fotografia dal matrimonio
                  </h3>
                  <button
                    type="button"
                    aria-label="Chiudi modulo caricamento"
                    onClick={() => setUploadOpen(false)}
                    className="p-1.5 text-[#4E4536] hover:text-[#1F1B14] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {uploadError && (
                  <div className="flex items-start gap-2.5 p-3 bg-[#9E2118]/8 border border-[#9E2118]/30 text-[#9E2118] text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="photo-author" className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1.5">
                      Il tuo nome
                    </label>
                    <input
                      id="photo-author"
                      type="text"
                      maxLength={120}
                      value={autore}
                      onChange={(e) => setAutore(e.target.value)}
                      placeholder="Es. Giulia"
                      className="w-full px-3.5 py-2.5 bg-[#F8F2E4] border border-[#CDB88E] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="photo-file" className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1.5">
                      Immagine (max 8 MB)
                    </label>
                    <input
                      ref={fileRef}
                      id="photo-file"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="w-full text-xs text-[#4E4536] file:mr-3 file:py-2 file:px-3 file:border-0 file:bg-[#EFE5CE] file:text-[#1F1B14] file:font-medium file:cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="photo-caption" className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1.5">
                    Didascalia (opzionale)
                  </label>
                  <input
                    id="photo-caption"
                    type="text"
                    maxLength={260}
                    value={didascalia}
                    onChange={(e) => setDidascalia(e.target.value)}
                    placeholder="Racconta il momento dello scatto..."
                    className="w-full px-3.5 py-2.5 bg-[#F8F2E4] border border-[#CDB88E] text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="px-6 py-2.5 bg-[#2E4420] text-white text-sm font-medium hover:bg-[#213217] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {uploading ? 'Caricamento...' : 'Invia alla galleria'}
                </button>
              </form>
            )}
          </div>
        )}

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
