import { describe, expect, it } from 'vitest';
import {
  MAX_PHOTO_SIZE_BYTES,
  formatFileSize,
  formatUploadDate,
  resolvePhotoMimeType,
  validatePhotoFile,
} from '../utils/galleryValidation';

describe('validatePhotoFile', () => {
  it('accetta JPG, JPEG, PNG e WebP fino a 5 MB', () => {
    expect(validatePhotoFile({ name: 'foto.jpg', size: 1024 * 500, type: 'image/jpeg' }).ok).toBe(true);
    expect(validatePhotoFile({ name: 'foto.JPEG', size: 1024 * 500, type: 'image/jpeg' }).ok).toBe(true);
    expect(validatePhotoFile({ name: 'scatto.png', size: MAX_PHOTO_SIZE_BYTES, type: 'image/png' }).ok).toBe(true);
    expect(validatePhotoFile({ name: 'ricordo.webp', size: 1024, type: 'image/webp' }).ok).toBe(true);
  });

  it('rifiuta formati non consentiti e file vuoti', () => {
    expect(validatePhotoFile({ name: 'anim.gif', size: 1000, type: 'image/gif' }).ok).toBe(false);
    expect(validatePhotoFile({ name: 'doc.pdf', size: 1000, type: 'application/pdf' }).ok).toBe(false);
    expect(validatePhotoFile({ name: 'ios.heic', size: 1000, type: 'image/heic' }).ok).toBe(false);
    expect(validatePhotoFile({ name: 'vuoto.jpg', size: 0, type: 'image/jpeg' }).ok).toBe(false);
  });

  it('rifiuta file più grandi di 5 MB', () => {
    const res = validatePhotoFile({
      name: 'gigante.jpg',
      size: MAX_PHOTO_SIZE_BYTES + 1,
      type: 'image/jpeg',
    });
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/5 MB/i);
  });

  it('formatta dimensione file, data di caricamento e MIME fallback', () => {
    expect(formatFileSize(512)).toBe('1 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2,0 MB');
    expect(formatUploadDate('2027-05-09T18:00:00.000Z')).toMatch(/2027/);
    expect(resolvePhotoMimeType({ name: 'foto.png', type: '' })).toBe('image/png');
    expect(resolvePhotoMimeType({ name: 'foto.webp', type: '' })).toBe('image/webp');
    expect(resolvePhotoMimeType({ name: 'foto.jpg', type: '' })).toBe('image/jpeg');
  });
});
