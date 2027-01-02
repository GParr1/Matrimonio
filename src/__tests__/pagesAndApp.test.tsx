// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom/vitest';
import type { BnbStructure, Invitation } from '../types/wedding';

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((_auth: unknown, cb: (user: null) => void) => {
    cb(null);
    return () => {};
  }),
  signOut: vi.fn(async () => undefined),
  signInWithEmailAndPassword: vi.fn(async () => ({})),
  signInWithPopup: vi.fn(async () => ({})),
}));

vi.mock('firebase/firestore', () => ({
  addDoc: vi.fn(async () => ({ id: '1' })),
  collection: vi.fn((_db: unknown, name: string) => ({ name })),
  deleteDoc: vi.fn(async () => undefined),
  doc: vi.fn((_db: unknown, name: string, id: string) => ({ name, id })),
  getDoc: vi.fn(async () => ({ exists: () => false, id: '', data: () => ({}) })),
  getDocs: vi.fn(async () => ({ empty: true, docs: [] })),
  limit: vi.fn((n: number) => ({ n })),
  onSnapshot: vi.fn((_q: unknown, cb: (snap: { docs: unknown[] }) => void) => {
    cb({ docs: [] });
    return () => {};
  }),
  orderBy: vi.fn((f: string, d?: string) => ({ f, d })),
  query: vi.fn((...args: unknown[]) => ({ args })),
  setDoc: vi.fn(async () => undefined),
  updateDoc: vi.fn(async () => undefined),
  where: vi.fn((f: string, op: string, v: unknown) => ({ f, op, v })),
}));

vi.mock('../lib/firebase', () => ({
  auth: {},
  db: {},
  googleProvider: {},
  ADMIN_EMAIL_ALLOWLIST: ['giovanni.parrone89@gmail.com'],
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

let mockInvitation: Invitation | null = null;
let mockAssignedBnb: BnbStructure | null = null;

vi.mock('../context/InviteContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/InviteContext')>();
  return {
    ...actual,
    InviteProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    useInvite: () => ({
      invitation: mockInvitation,
      assignedBnb: mockAssignedBnb,
      loadingBnb: false,
      localRsvp: null,
      recordLocalRsvp: vi.fn(),
      isModalOpen: false,
      openModal: vi.fn(),
      closeModal: vi.fn(),
      lookupAndActivateCode: vi.fn(),
      clearInvitation: vi.fn(),
    }),
  };
});

import HomePage from '../pages/HomePage';
import WeddingPage from '../pages/WeddingPage';
import RsvpPage from '../pages/RsvpPage';
import BnbPage from '../pages/BnbPage';
import TableauPage from '../pages/TableauPage';
import GalleryPage from '../pages/GalleryPage';
import GiftPage from '../pages/GiftPage';
import ContactsPage from '../pages/ContactsPage';
import AdminDashboard from '../pages/AdminDashboard';
import App from '../App';

describe('Pages and App entry', () => {
  beforeEach(() => {
    mockInvitation = null;
    mockAssignedBnb = null;
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it('HomePage renderizza hero, tema, capitoli e sezione giochi senza testo "Gli 8 tavoli"', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: /Giovanni/i })).toBeInTheDocument();
    expect(screen.getByText('Esplora il nostro giorno')).toBeInTheDocument();
    expect(screen.getByText('Gioca con Giovanni & Alma')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Apri tutti i giochi/i })).toHaveAttribute('href', '/giochi');
    expect(screen.queryByText(/Gli 8 tavoli/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Ispirazione centrotavola/i)).not.toBeInTheDocument();
  });

  it('WeddingPage, RsvpPage, TableauPage, GalleryPage, GiftPage e ContactsPage renderizzano senza errori', () => {
    const pages = [
      { el: <WeddingPage />, text: 'Chiesa di San Domenico' },
      { el: <RsvpPage />, text: /Inserisci codice invito/i },
      { el: <TableauPage />, text: 'Tableau Mariage' },
      { el: <GalleryPage />, text: /Galleria/i },
      { el: <GiftPage />, text: 'Il nostro viaggio' },
      { el: <ContactsPage />, text: 'Contatti' },
    ];
    for (const p of pages) {
      const { unmount } = render(<MemoryRouter>{p.el}</MemoryRouter>);
      expect(screen.getAllByText(p.text).length).toBeGreaterThan(0);
      unmount();
    }
  });

  it('BnbPage protegge la sezione in base a codice invito e diritto B&B', () => {
    const { rerender } = render(
      <MemoryRouter>
        <BnbPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Inserisci codice invito|codice d’invito/i)).toBeInTheDocument();

    mockInvitation = {
      id: 'FAM-1',
      codice: 'FAM-1',
      nomeVisualizzato: 'Famiglia Test',
      tipo: 'famiglia',
      haBnB: true,
      bnbId: 'bnb-1',
      dataCreazione: '2026-12-01T10:00:00.000Z',
    };
    mockAssignedBnb = {
      id: 'bnb-1',
      nome: 'B&B Sul Mare',
      indirizzo: 'Via Roma 1',
      citta: 'Lamezia Terme',
      dataCreazione: '2026-12-01T10:00:00.000Z',
    };
    rerender(
      <MemoryRouter>
        <BnbPage />
      </MemoryRouter>
    );
    expect(screen.getByText('B&B Sul Mare')).toBeInTheDocument();
  });

  it('AdminDashboard mostra la schermata di login se non autenticato', async () => {
    render(
      <MemoryRouter>
        <AdminDashboard />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText('Dashboard Sposi')).toBeInTheDocument();
    });
  });

  it('App renderizza la home e gestisce il routing', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /Giovanni/i })).toBeInTheDocument();
  });

  it('src/main.tsx si avvia su un elemento #root reale', async () => {
    const rootEl = document.createElement('div');
    rootEl.id = 'root';
    document.body.appendChild(rootEl);

    await import('../main');
    await waitFor(() => {
      expect(rootEl.innerHTML.length).toBeGreaterThan(0);
    });
    rootEl.remove();
  });
});
