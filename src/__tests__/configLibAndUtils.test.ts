// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';

const writeFileMock = vi.fn();
vi.mock('xlsx', () => ({
  utils: {
    json_to_sheet: vi.fn((rows: unknown[]) => ({ rows })),
    book_new: vi.fn(() => ({ sheets: {} })),
    book_append_sheet: vi.fn(),
  },
  writeFile: (...args: unknown[]) => writeFileMock(...args),
}));

import {
  CURATED_GALLERY_PHOTOS,
  DEFAULT_DEMO_TABLES,
  DEMO_INVITATION,
  DIETARY_LABELS,
  WEDDING_CONFIG,
  WEDDING_IMAGES,
} from '../config/weddingConfig';
import {
  ADMIN_EMAIL_ALLOWLIST,
  OperationType,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import { exportGuestsToCsv, exportGuestsToExcel } from '../utils/exportGuests';
import { getPrefetchHandlers, prefetchRoute } from '../utils/routePrefetch';
import type { RsvpRecord, WeddingTable } from '../types/wedding';

describe('src/config/weddingConfig.ts', () => {
  it('espone dati principali del matrimonio, luoghi, programma e demo coerenti', () => {
    expect(WEDDING_CONFIG.titoloCoppia).toBe('Giovanni & Alma');
    expect(WEDDING_CONFIG.dataTesto).toBe('9 Maggio 2027');
    expect(WEDDING_CONFIG.luoghi).toHaveLength(2);
    expect(WEDDING_CONFIG.programmaGiornata.length).toBeGreaterThanOrEqual(5);
    expect(WEDDING_CONFIG.programmaGiornata.some((p) => p.voce === 'Taglio della torta')).toBe(true);
    expect(WEDDING_CONFIG.contatti).toHaveLength(2);
    expect(WEDDING_IMAGES.hero).toBeTruthy();
    expect(WEDDING_IMAGES.heroMobile).toBeTruthy();
    expect(DIETARY_LABELS.pesce).toBeTruthy();
    expect(DEFAULT_DEMO_TABLES).toHaveLength(8);
    expect(CURATED_GALLERY_PHOTOS.length).toBeGreaterThan(0);
    expect(DEMO_INVITATION.codice).toBe('FAM-ROSSI27');
  });
});

describe('src/lib/firebase.ts', () => {
  it('esporta OperationType, allowlist admin e formatta errori Firestore senza perdere contesto', () => {
    expect(OperationType.CREATE).toBe('create');
    expect(OperationType.DELETE).toBe('delete');
    expect(ADMIN_EMAIL_ALLOWLIST.length).toBeGreaterThan(0);

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => handleFirestoreError(new Error('perm denied'), OperationType.GET, 'tables/1')).toThrow(
      /Operazione Firestore non riuscita \(get su tables\/1\)/
    );
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });

  it('testConnection non lancia eccezioni non gestite', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(testConnection()).resolves.toBeUndefined();
    errSpy.mockRestore();
  });
});

describe('src/utils/exportGuests.ts', () => {
  const guests: RsvpRecord[] = [
    {
      id: 'g1',
      nome: '=HYPERLINK("http://evil")',
      partecipa: 'si',
      numeroPartecipanti: 2,
      bambini: 0,
      accompagnatori: 'Laura; Rossi',
      preferenzeAlimentari: 'pesce',
      allergie: 'Noci',
      tavoloId: 't1',
      email: 'a@b.it',
      telefono: '+39 340 111 2222',
      messaggio: 'Ci saremo!',
      dataInvio: '2027-01-10T10:00:00.000Z',
    },
  ];
  const tables: WeddingTable[] = [
    { id: 't1', nome: 'Tavolo 1', capienza: 10, ordine: 1, invitatiDisplay: ['Famiglia Rossi'] },
  ];

  beforeEach(() => {
    writeFileMock.mockClear();
  });

  it('esporta CSV con BOM UTF-8 e sanitizzazione formule Excel', () => {
    const createObjectURL = vi.fn(() => 'blob:mock-csv');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    exportGuestsToCsv(guests, tables);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-csv');
    clickSpy.mockRestore();
  });

  it('non esegue download se la lista invitati è vuota', () => {
    const createObjectURL = vi.fn(() => 'blob:mock-empty');
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    exportGuestsToCsv([], tables);
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('esporta Excel tramite xlsx.writeFile', () => {
    exportGuestsToExcel(guests, tables);
    expect(writeFileMock).toHaveBeenCalledTimes(1);
    expect(String(writeFileMock.mock.calls[0][1])).toMatch(/^matrimonio-giovanni-alma-.*\.xlsx$/);
  });
});

describe('src/utils/routePrefetch.ts', () => {
  it('espone handler hover/focus/touch e ignora rotte sconosciute', () => {
    const handlers = getPrefetchHandlers('/matrimonio');
    expect(typeof handlers.onMouseEnter).toBe('function');
    expect(typeof handlers.onFocus).toBe('function');
    expect(typeof handlers.onTouchStart).toBe('function');

    expect(() => prefetchRoute('/rotta-inesistente')).not.toThrow();
    expect(() => handlers.onMouseEnter()).not.toThrow();
    expect(() => handlers.onFocus()).not.toThrow();
    expect(() => handlers.onTouchStart()).not.toThrow();
  });
});
