// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom/vitest';
import type {
  BnbStructure,
  GalleryPhoto,
  GameScoreRecord,
  Invitation,
  RsvpRecord,
  WeddingTable,
} from '../types/wedding';

const mockSignInWithEmailAndPassword = vi.fn(async (..._args: unknown[]) => ({}));
const mockSignInWithPopup = vi.fn(async (..._args: unknown[]) => ({}));
const mockAddDoc = vi.fn(async (..._args: unknown[]) => ({ id: 'doc-1' }));
const mockUpdateDoc = vi.fn(async (..._args: unknown[]) => undefined);
const mockDeleteDoc = vi.fn(async (..._args: unknown[]) => undefined);
const mockSetDoc = vi.fn(async (..._args: unknown[]) => undefined);

vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: (...args: unknown[]) => mockSignInWithEmailAndPassword(...args),
  signInWithPopup: (...args: unknown[]) => mockSignInWithPopup(...args),
}));

vi.mock('firebase/firestore', () => ({
  addDoc: (...args: unknown[]) => mockAddDoc(...args),
  collection: vi.fn((_db: unknown, name: string) => ({ name })),
  deleteDoc: (...args: unknown[]) => mockDeleteDoc(...args),
  doc: vi.fn((_db: unknown, name: string, id: string) => ({ name, id })),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
  updateDoc: (...args: unknown[]) => mockUpdateDoc(...args),
}));

vi.mock('../lib/firebase', () => ({
  auth: {},
  db: {},
  googleProvider: {},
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

import AdminLogin from '../components/Admin/AdminLogin';
import { AdminAnalyticsTab } from '../components/Admin/AdminAnalyticsTab';
import { AdminTablesTab } from '../components/Admin/AdminTablesTab';
import { AdminGalleryTab } from '../components/Admin/AdminGalleryTab';
import { AdminBnbsTab } from '../components/Admin/AdminBnbsTab';
import { AdminGuestModal } from '../components/Admin/AdminGuestModal';
import { AdminInvitationsTab } from '../components/Admin/AdminInvitationsTab';
import { AdminGamesTab } from '../components/Admin/AdminGamesTab';

const sampleInvitations: Invitation[] = [
  {
    id: 'FAM-ROSSI27',
    codice: 'FAM-ROSSI27',
    nomeVisualizzato: 'Famiglia Rossi',
    tipo: 'famiglia',
    adulti: 2,
    bambini: 1,
    bomboniere: 1,
    confermaProvvisoria: 'si',
    numeroOspitiStimati: 3,
    haBnB: true,
    bnbId: 'bnb-1',
    confermato: true,
    dataCreazione: '2026-12-01T10:00:00.000Z',
  },
];

const sampleBnbs: BnbStructure[] = [
  {
    id: 'bnb-1',
    nome: 'B&B Magna Grecia',
    indirizzo: 'Corso Numistrano 10',
    citta: 'Lamezia Terme',
    capienzaCamere: 5,
    dataCreazione: '2026-12-01T10:00:00.000Z',
  },
];

const sampleTables: WeddingTable[] = [
  {
    id: 'tbl-1',
    nome: 'Tavolo 1',
    capienza: 10,
    ordine: 1,
    invitatiDisplay: ['Famiglia Rossi'],
  },
];

const sampleGuests: RsvpRecord[] = [
  {
    id: 'rsvp-1',
    nome: 'Famiglia Rossi',
    partecipa: 'si',
    numeroPartecipanti: 3,
    bambini: 1,
    preferenzeAlimentari: 'pesce',
    tavoloId: 'tbl-1',
    codiceInvito: 'FAM-ROSSI27',
    dataInvio: '2026-12-10T10:00:00.000Z',
  },
];

const samplePhotos: GalleryPhoto[] = [
  {
    id: 'ph-1',
    url: 'https://example.com/foto.jpg',
    autore: 'Marco Rossi',
    didascalia: 'Ricordo',
    categoria: 'invitati',
    approvata: true,
    dataCaricamento: '2026-12-15T10:00:00.000Z',
  },
];

const sampleGameScores: GameScoreRecord[] = [
  {
    codiceInvito: 'FAM-ROSSI27',
    nomeVisualizzato: 'Famiglia Rossi',
    tavoloId: 'tbl-1',
    tavoloNome: 'Tavolo 1',
    citrusBest: 200,
    runnerBest: 300,
    bouquetBest: 150,
    runnerCharacter: 'alma',
    missionsCompleted: ['selfie-tavolo'],
    missionPoints: 150,
    totalScore: 800,
    updatedAt: '2027-05-09T18:00:00.000Z',
  },
];

describe('Admin components', () => {
  const onRefresh = vi.fn(async () => undefined);

  beforeEach(() => {
    onRefresh.mockClear();
    mockAddDoc.mockClear();
    mockUpdateDoc.mockClear();
    mockDeleteDoc.mockClear();
    mockSetDoc.mockClear();
    mockSignInWithEmailAndPassword.mockClear();
    mockSignInWithPopup.mockClear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it('AdminLogin valida campi obbligatori ed effettua login Google', async () => {
    render(
      <MemoryRouter>
        <AdminLogin />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Accedi' }));
    expect(await screen.findByText(/Inserisci un indirizzo email valido|obbligator/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continua con Google/i }));
    await waitFor(() => {
      expect(mockSignInWithPopup).toHaveBeenCalledTimes(1);
    });
  });

  it('AdminAnalyticsTab mostra metriche e grafici SVG donut', () => {
    const { container } = render(
      <AdminAnalyticsTab invitations={sampleInvitations} rsvps={sampleGuests} bnbs={sampleBnbs} />
    );
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/Famiglie|Invitati|B&B|Bomboniere/i).length).toBeGreaterThan(0);
  });

  it('AdminTablesTab valida il nome e crea un nuovo tavolo', async () => {
    render(<AdminTablesTab tables={sampleTables} guests={sampleGuests} onRefresh={onRefresh} />);
    expect(screen.getByText('Tavolo 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Aggiungi' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Nome tavolo/i), { target: { value: 'Tavolo Ulivo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aggiungi' }));

    await waitFor(() => {
      expect(mockAddDoc).toHaveBeenCalledTimes(1);
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it('AdminGalleryTab mostra foto pubblicate, nasconde e mostra empty state auto-approvato', async () => {
    const { rerender } = render(<AdminGalleryTab photos={samplePhotos} onRefresh={onRefresh} />);
    expect(screen.getByText('Marco Rossi')).toBeInTheDocument();
    expect(screen.getByText('Pubblicata')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Nascondi/i }));
    await waitFor(() => {
      expect(mockUpdateDoc).toHaveBeenCalledTimes(1);
    });

    rerender(<AdminGalleryTab photos={[]} onRefresh={onRefresh} />);
    expect(screen.getByText(/verranno pubblicate subito qui/i)).toBeInTheDocument();
  });

  it('AdminBnbsTab mostra strutture esistenti e valida campi obbligatori', async () => {
    render(
      <AdminBnbsTab bnbs={sampleBnbs} invitations={sampleInvitations} onRefresh={onRefresh} />
    );
    expect(screen.getByText('B&B Magna Grecia')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Aggiungi struttura|Salva|Aggiungi B&B/i }));
    expect((await screen.findAllByRole('alert')).length).toBeGreaterThan(0);
  });

  it('AdminGuestModal valida il nome e salva un invitato', async () => {
    const onClose = vi.fn();
    const onSave = vi.fn(async () => undefined);
    render(
      <AdminGuestModal guest={null} tables={sampleTables} onClose={onClose} onSave={onSave} />
    );

    fireEvent.click(screen.getByRole('button', { name: /Salva/i }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'Giulia Verdi' } });
    fireEvent.click(screen.getByRole('button', { name: /Salva/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('AdminInvitationsTab mostra i filtri e le famiglie invitate', () => {
    render(
      <AdminInvitationsTab
        invitations={sampleInvitations}
        bnbs={sampleBnbs}
        rsvps={sampleGuests}
        onRefresh={onRefresh}
      />
    );
    expect(screen.getAllByText('Famiglia Rossi').length).toBeGreaterThan(0);
    expect(screen.getAllByText('FAM-ROSSI27').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Salva famiglia/i })).toBeInTheDocument();
  });

  it('AdminGamesTab mostra classifica invitati e tavoli ed elimina un record', async () => {
    render(<AdminGamesTab scores={sampleGameScores} onRefresh={onRefresh} />);
    expect(screen.getByText('Famiglia Rossi')).toBeInTheDocument();
    expect(screen.getByText('FAM-ROSSI27')).toBeInTheDocument();
    expect(screen.getAllByText('800').length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('tab', { name: /Classifica Tavoli/i }));
    expect(screen.getAllByText('Tavolo 1').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('tab', { name: /Classifica Invitati/i }));
    fireEvent.click(screen.getByRole('button', { name: /Elimina punteggio di Famiglia Rossi/i }));

    await waitFor(() => {
      expect(mockDeleteDoc).toHaveBeenCalledTimes(1);
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });
  });
});
