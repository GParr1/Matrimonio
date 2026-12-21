import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import { Check, Clock, EyeOff, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType, storage } from '../../lib/firebase';
import type { GalleryPhoto } from '../../types/wedding';
import { EditorialImage } from '../EditorialImage';

interface AdminGalleryTabProps {
  photos: GalleryPhoto[];
  onRefresh: () => Promise<void>;
}

export function AdminGalleryTab({ photos, onRefresh }: AdminGalleryTabProps) {
  const toggleApprove = async (photo: GalleryPhoto) => {
    try {
      await updateDoc(doc(db, 'gallery', photo.id), {
        url: photo.url,
        storagePath: photo.storagePath || '',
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
      if (photo.storagePath) {
        try {
          await deleteObject(ref(storage, photo.storagePath));
        } catch {
          // Il file su Storage potrebbe essere già stato rimosso
        }
      }
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `gallery/${photo.id}`);
    }
  };

  if (photos.length === 0) {
    return (
      <div className="bg-white border border-[#CDB88E] p-12 text-center">
        <p className="font-serif text-2xl text-[#1F1B14]">
          Nessuna fotografia caricata dagli invitati
        </p>
        <p className="mt-2 text-sm text-[#4E4536]">
          Quando gli invitati condivideranno scatti dalla sezione Galleria, appariranno qui per la tua approvazione.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {photos.map((photo) => (
        <article
          key={photo.id}
          className="bg-white border border-[#CDB88E] flex flex-col overflow-hidden"
        >
          <div className="aspect-[4/3] bg-[#EFE5CE] overflow-hidden">
            <EditorialImage
              src={photo.url}
              alt={photo.didascalia || photo.autore}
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
            <div className="mt-4 pt-3 border-t border-[#CDB88E] flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleApprove(photo)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium border border-[#CDB88E] hover:border-[#2E4420] text-[#1F1B14] cursor-pointer"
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
                className="p-2 border border-[#CDB88E] text-[#4E4536] hover:text-[#9E2118] hover:border-[#9E2118]/40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
