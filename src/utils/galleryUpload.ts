import { addDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { fileToBase64, isSafeHttpsUrl } from './galleryValidation';

export interface DriveUploadResponse {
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

export interface UploadGuestPhotoParams {
  file: File;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  caption: string;
  author: string;
  inviteCode: string;
  driveAppsScriptUrl: string;
}

export interface UploadGuestPhotoResult {
  docId: string;
  url: string;
  driveFileId: string;
  dataCaricamento: string;
}

export async function uploadGuestPhotoToDriveAndFirestore(
  params: UploadGuestPhotoParams
): Promise<UploadGuestPhotoResult> {
  const endpoint = params.driveAppsScriptUrl.trim();
  if (!endpoint) {
    throw new Error(
      'Il caricamento privato non è ancora attivo: gli sposi stanno completando il collegamento dell’archivio fotografie.'
    );
  }

  const cleanAuthor = params.author.trim().slice(0, 120);
  const cleanCaption = params.caption.trim().slice(0, 260);
  const cleanCode = params.inviteCode.trim().toUpperCase();

  const base64 = await fileToBase64(params.file);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      // text/plain evita il preflight CORS verso Google Apps Script
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'upload',
      fileName: params.file.name,
      mimeType: params.mimeType,
      base64,
      author: cleanAuthor,
      inviteCode: cleanCode,
      caption: cleanCaption,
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
  const driveFileId = String(payload.photo.id || '').slice(0, 128);
  const nowIso = payload.photo.createdTime || new Date().toISOString();

  const ref = await addDoc(collection(db, 'gallery'), {
    url: imageUrl,
    driveFileId,
    didascalia: cleanCaption,
    autore: cleanAuthor,
    codiceInvito: cleanCode,
    mimeType: params.mimeType,
    dimensioneBytes: params.file.size,
    categoria: 'invitati',
    approvata: true,
    dataCaricamento: nowIso,
  });

  return {
    docId: ref.id,
    url: imageUrl,
    driveFileId,
    dataCaricamento: nowIso,
  };
}
