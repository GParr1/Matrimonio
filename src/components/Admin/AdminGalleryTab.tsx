import { useRef, useState, type FormEvent } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Check, Clock, EyeOff, Loader2, Plus, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { GalleryPhoto, PhotoCategory } from '../../types/wedding';
import { EditorialImage } from '../EditorialImage';
import { formatUploadDate } from '../../utils/galleryValidation';
import {
  scrollToFirstError,
  validateHttpsUrl,
  validateRequiredText,
} from '../../utils/formValidation';

interface AdminGalleryTabProps {
  photos: GalleryPhoto[];
  onRefresh: () => Promise<void>;
}

const CATEGORY_OPTIONS: Array<{ value: PhotoCategory; label: string }> = [
  { value: 'invitati', label: 'Scatti degli Invitati' },
  { value: 'sposi', label: 'Archivio sposi' },
  { value: 'luoghi', label: 'Luoghi del matrimonio' },
  { value: 'dettagli', label: 'Dettagli' },
];

export function AdminGalleryTab({ photos, onRefresh }: AdminGalleryTabProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [url, setUrl] = useState('');
  const [autore, setAutore] = useState('');
  const [didascalia, setDidascalia] = useState('');
  const [categoria, setCategoria] = useState<PhotoCategory>('invitati');
  const [approvata, setApprovata] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleAddPhoto = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback('');

    const cleanUrl = url.trim();
    const cleanAutore = autore.trim();
    const errors: Record<string, string> = {};
    const urlErr = validateHttpsUrl(cleanUrl, true);
    if (urlErr) errors.url = urlErr;
    const authorErr = validateRequiredText(cleanAutore, 'Autore / Invitato', 2);
    if (authorErr) errors.autore = authorErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFeedback('Controlla i campi evidenziati prima di aggiungere la foto.');
      scrollToFirstError(formRef.current);
      return;
    }

    setSaving(true);
    try {
      await addDoc(collection(db, 'gallery'), {
        url: cleanUrl,
        autore: cleanAutore.slice(0, 120),
        didascalia: didascalia.trim().slice(0, 260),
        categoria,
        approvata,
        dataCaricamento: new Date().toISOString(),
      });
      setUrl('');
      setAutore('');
      setDidascalia('');
      setCategoria('invitati');
      setApprovata(true);
      setFeedback('Foto aggiunta alla galleria.');
      await onRefresh();
    } catch (err) {
      setFeedback('Impossibile salvare la foto. Verifica il link e le regole Firestore.');
      handleFirestoreError(err, OperationType.CREATE, 'gallery');
    } finally {
      setSaving(false);
    }
  };

  const toggleApprove = async (photo: GalleryPhoto) => {
    try {
      await updateDoc(doc(db, 'gallery', photo.id), {
        url: photo.url,
        didascalia: photo.didascalia || '',
        autore: photo.autore,
        categoria: photo.categoria,
        approvata: !photo.approvata,
        dataCaricamento: photo.dataCaricamento,
      });
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `gallery/${photo.id}`);
    }
  };

  const handleDelete = async (photo: GalleryPhoto) => {
    try {
      await deleteDoc(doc(db, 'gallery', photo.id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `gallery/${photo.id}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Modulo rapido per pubblicare scatti diretti nella galleria del sito */}
      <form ref={formRef} noValidate onSubmit={handleAddPhoto} className="bg-white border border-[#CDB88E] rounded-2xl shadow-sm p-6 space-y-4">
        <div>
          <h2 className="font-serif text-2xl text-[#10324E]">
            Aggiungi foto alla Galleria del sito
          </h2>
          <p className="mt-1 text-xs text-[#4E4536] leading-relaxed">
            Gli invitati autenticati caricano le foto direttamente dalla pagina Galleria (massimo 5 MB, JPG/JPEG/PNG/WebP), senza accedere alla cartella Google Drive. Da qui puoi approvare, nascondere o eliminare gli scatti, oppure aggiungerne uno tramite URL diretto (<code className="font-mono bg-[#F2E3BA] px-1 text-[#10324E]">https://...</code>).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="gallery-url" className="block text-xs font-bold uppercase tracking-wider text-[#194B73] mb-1">
              URL diretto immagine (https://) *
            </label>
            <input
              id="gallery-url"
              type="url"
              required
              aria-invalid={Boolean(fieldErrors.url)}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                clearFieldError('url');
              }}
              placeholder="https://..."
              className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none text-sm text-[#1F1B14] ${
                fieldErrors.url
                  ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                  : 'bg-[#FCF9F1] border-[#CDB88E] focus:border-[#194B73]'
              }`}
            />
            {fieldErrors.url && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.url}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="gallery-autore" className="block text-xs font-bold uppercase tracking-wider text-[#194B73] mb-1">
              Autore / Invitato *
            </label>
            <input
              id="gallery-autore"
              type="text"
              required
              maxLength={120}
              aria-invalid={Boolean(fieldErrors.autore)}
              value={autore}
              onChange={(e) => {
                setAutore(e.target.value);
                clearFieldError('autore');
              }}
              placeholder="Es. Famiglia Rossi"
              className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none text-sm text-[#1F1B14] ${
                fieldErrors.autore
                  ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                  : 'bg-[#FCF9F1] border-[#CDB88E] focus:border-[#194B73]'
              }`}
            />
            {fieldErrors.autore && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.autore}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="gallery-categoria" className="block text-xs font-bold uppercase tracking-wider text-[#194B73] mb-1">
              Categoria
            </label>
            <select
              id="gallery-categoria"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as PhotoCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FCF9F1] border border-[#CDB88E] focus:border-[#194B73] focus:outline-none text-sm text-[#1F1B14]"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="gallery-didascalia" className="block text-xs font-bold uppercase tracking-wider text-[#194B73] mb-1">
              Didascalia (opzionale)
            </label>
            <input
              id="gallery-didascalia"
              type="text"
              maxLength={260}
              value={didascalia}
              onChange={(e) => setDidascalia(e.target.value)}
              placeholder="Es. Brindisi nei giardini di Tenuta Balzano"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FCF9F1] border border-[#CDB88E] focus:border-[#194B73] focus:outline-none text-sm text-[#1F1B14]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1F1B14] cursor-pointer">
            <input
              type="checkbox"
              checked={approvata}
              onChange={(e) => setApprovata(e.target.checked)}
              className="w-4 h-4 accent-[#194B73]"
            />
            <span>Pubblica subito sul sito (approvata)</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#194B73] hover:bg-[#10324E] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-70 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{saving ? 'Salvataggio...' : 'Aggiungi foto'}</span>
          </button>
        </div>

        {feedback && (
          <p className="text-xs font-medium text-[#10324E] rounded-xl bg-[#F2E3BA] border border-[#C48F1A] px-3.5 py-2.5">
            {feedback}
          </p>
        )}
      </form>

      {photos.length === 0 ? (
        <div className="bg-white border border-[#CDB88E] rounded-2xl p-10 text-center">
          <p className="font-serif text-2xl text-[#1F1B14]">
            Nessuna fotografia ancora caricata
          </p>
          <p className="mt-2 text-sm text-[#4E4536] max-w-lg mx-auto leading-relaxed">
            Le foto caricate dagli invitati dalla pagina Galleria verranno pubblicate subito qui (puoi nasconderle o eliminarle in qualsiasi momento). Per attivare l’upload privato su Google Drive, imposta l’URL <code className="font-mono text-xs bg-[#F2E3BA] px-1.5 py-0.5 text-[#10324E]">/exec</code> di Apps Script in <code className="font-mono text-xs bg-[#F2E3BA] px-1.5 py-0.5 text-[#10324E]">VITE_DRIVE_APPS_SCRIPT_URL</code>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {photos.map((photo) => (
            <article
              key={photo.id}
              className="bg-white border border-[#CDB88E] rounded-2xl shadow-sm flex flex-col overflow-hidden"
            >
              <div className="aspect-[4/3] bg-[#EFE5CE] overflow-hidden">
                <EditorialImage
                  src={photo.url}
                  alt={photo.didascalia || photo.autore}
                  width={800}
                  height={600}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1F1B14] truncate">{photo.autore}</span>
                  <span
                    className={
                      photo.approvata
                        ? 'inline-flex items-center gap-1 text-[#2E4420] font-semibold shrink-0'
                        : 'inline-flex items-center gap-1 text-[#6B4A08] font-semibold shrink-0'
                    }
                  >
                    {photo.approvata ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{photo.approvata ? 'Pubblicata' : 'In attesa'}</span>
                  </span>
                </div>
                {photo.didascalia && (
                  <p className="mt-1.5 text-xs text-[#4E4536] line-clamp-2">
                    {photo.didascalia}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-[#4E4536]">
                  {formatUploadDate(photo.dataCaricamento) && (
                    <span className="tabular-nums">{formatUploadDate(photo.dataCaricamento)}</span>
                  )}
                  {photo.codiceInvito && (
                    <span className="font-mono bg-[#EAF0F5] text-[#10324E] px-1.5 py-0.5 rounded">
                      {photo.codiceInvito}
                    </span>
                  )}
                </div>
                <div className="mt-4 pt-3 border-t border-[#CDB88E] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleApprove(photo)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-medium border border-[#CDB88E] hover:border-[#2E4420] text-[#1F1B14] cursor-pointer"
                  >
                    {photo.approvata ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Nascondi</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2E4420]" />
                        <span>Approva</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Elimina foto"
                    onClick={() => handleDelete(photo)}
                    className="p-2 rounded-full border border-[#CDB88E] text-[#4E4536] hover:text-[#9E2118] hover:border-[#9E2118]/40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
