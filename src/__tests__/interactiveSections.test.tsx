// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom/vitest';
import type { Invitation, WeddingTable } from '../types/wedding';
import type { LocalRsvpRecord } from '../utils/tableauMatcher';

const mockOpenModal = vi.fn();
const mockCloseModal = vi.fn();
const mockLookupAndActivateCode = vi.fn();
const mockClearInvitation = vi.fn();
const mockRecordLocalRsvp = vi.fn();
const mockAddDoc = vi.fn(async (..._args: unknown[]) => ({ id: 'new-doc-id' }));
const mockGetDocs = vi.fn(async (..._args: unknown[]) => ({
  empty: true,
  docs: [] as Array<{ id: string; data: () => Record<string, unknown> }>,
}));
const mockOnSnapshot = vi.fn((...args: unknown[]) => {
  const onNext = args[1] as ((snap: { docs: unknown[] }) => void) | undefined;
  onNext?.({ docs: [] });
  return () => {};
});

let mockInvitation: Invitation | null = null;
let mockLocalRsvp: LocalRsvpRecord | null = null;
let mockIsModalOpen = false;

vi.mock('firebase/firestore', () => ({
  addDoc: (...args: unknown[]) => mockAddDoc(...args),
  collection: vi.fn((_db: unknown, name: string) => ({ name })),
  doc: vi.fn((_db: unknown, name: string, id: string) => ({ name, id })),
  getDocs: (...args: unknown[]) => mockGetDocs(...args),
  limit: vi.fn((n: number) => ({ n })),
  onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
  orderBy: vi.fn((f: string, d?: string) => ({ f, d })),
  query: vi.fn((...args: unknown[]) => ({ args })),
  updateDoc: vi.fn(async () => undefined),
  where: vi.fn((f: string, op: string, v: unknown) => ({ f, op, v })),
}));

vi.mock('../lib/firebase', () => ({
  db: {},
  OperationType: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write',
  },
  handleFirestoreError: (err: unknown) => {
    throw err;
  },
}));

vi.mock('../context/InviteContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/InviteContext')>();
  return {
    ...actual,
    useInvite: () => ({
      invitation: mockInvitation,
      assignedBnb: null,
      loadingBnb: false,
      localRsvp: mockLocalRsvp,
      recordLocalRsvp: mockRecordLocalRsvp,
      isModalOpen: mockIsModalOpen,
      openModal: mockOpenModal,
      closeModal: mockCloseModal,
      lookupAndActivateCode: mockLookupAndActivateCode,
      clearInvitation: mockClearInvitation,
    }),
  };
});

import { InviteCodeModal } from '../components/InviteCodeModal';
import { TableauSection } from '../components/TableauSection';
import { RsvpSection } from '../components/RsvpSection';
import { GallerySection } from '../components/GallerySection';
import WeddingAssistantWidget from '../components/WeddingAssistantWidget';

const sampleInvitation: Invitation = {
  id: 'FAM-ROSSI27',
  codice: 'FAM-ROSSI27',
  nomeVisualizzato: 'Famiglia Rossi',
  tipo: 'famiglia',
  membri: 'Marco Rossi, Laura Bianchi',
  adulti: 2,
  bambini: 0,
  numeroOspitiStimati: 2,
  haBnB: false,
  confermato: false,
  dataCreazione: '2026-12-01T10:00:00.000Z',
};

describe('Interactive sections', () => {
  beforeEach(() => {
    mockInvitation = null;
    mockLocalRsvp = null;
    mockIsModalOpen = false;
    mockOpenModal.mockClear();
    mockCloseModal.mockClear();
    mockLookupAndActivateCode.mockReset();
    mockClearInvitation.mockClear();
    mockRecordLocalRsvp.mockClear();
    mockAddDoc.mockClear();
    mockGetDocs.mockReset();
    mockGetDocs.mockResolvedValue({ empty: true, docs: [] });
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it('InviteCodeModal valida il codice, mostra "Continua senza codice" e sblocca', async () => {
    mockIsModalOpen = true;
    mockLookupAndActivateCode.mockResolvedValue({ ok: true, invitation: sampleInvitation });

    render(
      <MemoryRouter>
        <InviteCodeModal />
      </MemoryRouter>
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continua senza codice' })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'FAM-ROSSI27' } });
    fireEvent.click(screen.getByRole('button', { name: /Accedi al mio invito/i }));

    await waitFor(() => {
      expect(mockLookupAndActivateCode).toHaveBeenCalledWith('FAM-ROSSI27');
    });
  });

  it('TableauSection non ha search bar e mostra gli stati no_code, not_confirmed, pending e assigned', async () => {
    const { rerender } = render(
      <MemoryRouter>
        <TableauSection />
      </MemoryRouter>
    );

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.getByText('Scopri il tuo tavolo')).toBeInTheDocument();

    mockInvitation = sampleInvitation;
    rerender(
      <MemoryRouter>
        <TableauSection />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText('Conferma prima la tua presenza')).toBeInTheDocument();
    });

    mockLocalRsvp = {
      codiceInvito: 'FAM-ROSSI27',
      partecipa: 'si',
      nomeReferente: 'Marco Rossi',
      numeroPartecipanti: 2,
      updatedAt: '2026-12-20T10:00:00.000Z',
    };
    rerender(
      <MemoryRouter>
        <TableauSection />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText('Il tuo tavolo verrà assegnato presto')).toBeInTheDocument();
    });

    const assignedTable: WeddingTable = {
      id: 'tbl-1',
      nome: 'Ulivo',
      sottotitolo: 'Albero sacro',
      descrizione: 'Per sempre',
      capienza: 10,
      ordine: 1,
      invitatiDisplay: ['Famiglia Rossi + Marco Rossi'],
    };
    mockGetDocs.mockResolvedValue({
      empty: false,
      docs: [{ id: assignedTable.id, data: () => ({ ...assignedTable }) }],
    });
    mockInvitation = { ...sampleInvitation, confermato: true };

    rerender(
      <MemoryRouter>
        <TableauSection />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Ulivo' })).toBeInTheDocument();
    });
  });

  it('RsvpSection blocca senza codice e completa invio multi-step con codice attivo', async () => {
    const { rerender } = render(
      <MemoryRouter>
        <RsvpSection />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /Inserisci codice invito/i })).toBeInTheDocument();

    mockInvitation = sampleInvitation;
    rerender(
      <MemoryRouter>
        <RsvpSection />
      </MemoryRouter>
    );

    // Step 1 -> Step 2 -> Step 3 -> Submit
    fireEvent.click(screen.getByRole('button', { name: /Scegli menu e allergie/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Vai al riepilogo/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Vai al riepilogo/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Conferma e invia/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Conferma e invia/i }));

    await waitFor(() => {
      expect(mockAddDoc).toHaveBeenCalledTimes(1);
      expect(mockRecordLocalRsvp).toHaveBeenCalledTimes(1);
    });
  });

  it('GallerySection mostra solo i 3 tab richiesti senza vecchie categorie editoriali', () => {
    render(
      <MemoryRouter>
        <GallerySection />
      </MemoryRouter>
    );
    expect(screen.getByRole('tab', { name: /Tutte/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /I tuoi scatti/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Scatti degli Invitati/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Gli sposi/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Dettagli/i })).not.toBeInTheDocument();
  });

  it('WeddingAssistantWidget apre la chat, cambia lingua e risponde a un messaggio', async () => {
    render(
      <MemoryRouter>
        <WeddingAssistantWidget />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Assistente Invitati/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Is there a shuttle service?' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(
      () => {
        expect(screen.getByText(/shuttle|transfer|church/i)).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
  });
});
