export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedPhotoMimeType = (typeof ALLOWED_PHOTO_MIME_TYPES)[number];

export const ALLOWED_PHOTO_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

export const ALLOWED_PHOTO_ACCEPT =
  '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';

export interface PhotoValidationResult {
  ok: boolean;
  error?: string;
}

function getFileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

export function isAllowedPhotoMime(mime: string): mime is AllowedPhotoMimeType {
  return (ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(mime.toLowerCase());
}

export function validatePhotoFile(file: {
  name: string;
  size: number;
  type: string;
}): PhotoValidationResult {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  const extOk = (ALLOWED_PHOTO_EXTENSIONS as readonly string[]).includes(ext);
  const mimeOk = mime === '' ? extOk : isAllowedPhotoMime(mime);

  if (!extOk && !isAllowedPhotoMime(mime)) {
    return {
      ok: false,
      error: `Formato non consentito (${file.name}). Usa solo JPG, JPEG, PNG o WebP.`,
    };
  }

  if (!mimeOk) {
    return {
      ok: false,
      error: `Tipo di file non valido per ${file.name}. Usa solo JPG, JPEG, PNG o WebP.`,
    };
  }

  if (file.size <= 0) {
    return {
      ok: false,
      error: `Il file ${file.name} risulta vuoto.`,
    };
  }

  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    return {
      ok: false,
      error: `${file.name} supera il limite massimo di 5 MB (${formatFileSize(file.size)}).`,
    };
  }

  return { ok: true };
}

export function resolvePhotoMimeType(file: { name: string; type: string }): AllowedPhotoMimeType {
  const lower = (file.type || '').toLowerCase();
  if (isAllowedPhotoMime(lower)) {
    return lower;
  }
  const ext = getFileExtension(file.name);
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export function formatUploadDate(isoString: string | undefined): string {
  if (!isoString) return '';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function isSafeHttpsUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    return new URL(raw).protocol === 'https:';
  } catch {
    return false;
  }
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Impossibile leggere il file selezionato.'));
    reader.readAsDataURL(file);
  });
}
