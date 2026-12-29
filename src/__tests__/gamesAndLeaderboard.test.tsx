// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom/vitest';
import type { GameScoreRecord, Invitation } from '../types/wedding';

const mockSetDoc = vi.fn(async (..._args: unknown[]) => undefined);
const mockGetDocs = vi.fn(async (..._args: unknown[]) => ({
  empty: false,
  docs: [
    {
      id: 'tbl-ulivo',
      data: () => ({
        nome: 'Ulivo',
        capienza: 10,
        ordine: 1,
        invitatiDisplay: ['Famiglia Rossi'],
      }),
    },
  ],
}));
let latestSnapshotCb: ((snap: { docs: Array<{ data: () => GameScoreRecord }> }) => void) | null = null;
const mockOnSnapshot = vi.fn((...args: unknown[]) => {
  latestSnapshotCb = args[1] as typeof latestSnapshotCb;
  latestSnapshotCb?.({ docs: [] });
  return () => {};
});

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db: unknown, name: string) => ({ name })),
  doc: vi.fn((_db: unknown, name: string, id: string) => ({ name, id })),
  getDocs: (...args: unknown[]) => mockGetDocs(...args),
  limit: vi.fn((n: number) => ({ n })),
  onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
  orderBy: vi.fn((f: string, d?: string) => ({ f, d })),
  query: vi.fn((...args: unknown[]) => ({ args })),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
}));

vi.mock('../lib/firebase', () => ({
  db: {},
}));

let mockInvitation: Invitation | null = null;
const mockOpenModal = vi.fn();

vi.mock('../context/InviteContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/InviteContext')>();
  return {
    ...actual,
    useInvite: () => ({
      invitation: mockInvitation,
      assignedBnb: null,
      loadingBnb: false,
      localRsvp: null,
      recordLocalRsvp: vi.fn(),
      isModalOpen: false,
      openModal: mockOpenModal,
      closeModal: vi.fn(),
      lookupAndActivateCode: vi.fn(),
      clearInvitation: vi.fn(),
    }),
  };
});

import { findMissionById, PHOTO_HUNT_MISSIONS } from '../config/gamesConfig';
import {
  aggregateTableLeaderboard,
  buildGameScorePayload,
  calculateMissionPoints,
  clampInt,
  LOCAL_GAME_PROGRESS_KEY,
  sanitizeMissionIds,
} from '../utils/gameLeaderboard';
import { playGameSound } from '../utils/gameAudio';
import { PhotoHuntGame } from '../components/Games/PhotoHuntGame';
import { CitrusCatchGame } from '../components/Games/CitrusCatchGame';
import { CoupleRunnerGame } from '../components/Games/CoupleRunnerGame';
import { TableLeaderboard } from '../components/Games/TableLeaderboard';
import { GamesSection } from '../components/GamesSection';
import GamesPage from '../pages/GamesPage';

describe('Games config, scoring & audio helpers', () => {
  it('trova le missioni e calcola punti validati senza duplicati', () => {
    expect(PHOTO_HUNT_MISSIONS.length).toBeGreaterThanOrEqual(6);
    expect(findMissionById('selfie-tavolo')?.points).toBe(150);
    expect(findMissionById('inesistente')).toBeNull();

    const clean = sanitizeMissionIds(['selfie-tavolo', 'selfie-tavolo', 'fake-id', 'brindisi-originale']);
    expect(clean).toEqual(['selfie-tavolo', 'brindisi-originale']);
    expect(calculateMissionPoints(clean)).toBe(300);
    expect(clampInt(99999, 0, 5000)).toBe(5000);
    expect(clampInt(Number.NaN, 0, 100)).toBe(0);
  });

  it('costruisce payload monotono valido per Firestore e aggrega la classifica a tavoli', () => {
    const payload = buildGameScorePayload({
      codiceInvito: 'fam-rossi27',
      nomeVisualizzato: 'Famiglia Rossi',
      tavoloId: 'tbl-ulivo',
      tavoloNome: 'Ulivo',
      citrusBest: 120,
      runnerBest: 300,
      runnerCharacter: 'alma',
      missionsCompleted: ['selfie-tavolo'],
      existing: {
        citrusBest: 200,
        runnerBest: 100,
        missionsCompleted: ['brindisi-originale'],
        missionPoints: 150,
      },
      nowIso: '2027-05-09T18:00:00.000Z',
    });

    expect(payload).not.toBeNull();
    expect(payload?.codiceInvito).toBe('FAM-ROSSI27');
    expect(payload?.citrusBest).toBe(200);
    expect(payload?.runnerBest).toBe(300);
    expect(payload?.missionPoints).toBe(300);
    expect(payload?.totalScore).toBe(800);

    const rows = aggregateTableLeaderboard([
      payload!,
      {
        codiceInvito: 'FAM-BIANCHI27',
        nomeVisualizzato: 'Famiglia Bianchi',
        tavoloId: 'tbl-ulivo',
        tavoloNome: 'Ulivo',
        citrusBest: 100,
        runnerBest: 100,
        runnerCharacter: 'giovanni',
        missionsCompleted: [],
        missionPoints: 0,
        totalScore: 200,
        updatedAt: '2027-05-09T18:10:00.000Z',
      },
      {
        codiceInvito: 'FAM-VERDI27',
        nomeVisualizzato: 'Famiglia Verdi',
        tavoloId: 'tbl-locri',
        tavoloNome: 'Locri',
        citrusBest: 150,
        runnerBest: 200,
        runnerCharacter: 'giovanni',
        missionsCompleted: [],
        missionPoints: 0,
        totalScore: 350,
        updatedAt: '2027-05-09T18:15:00.000Z',
      },
    ]);

    expect(rows[0].tavoloNome).toBe('Ulivo');
    expect(rows[0].totalScore).toBe(1000);
    expect(rows[0].playersCount).toBe(2);
    expect(rows[0].topPlayer).toBe('Famiglia Rossi');
    expect(rows[1].tavoloNome).toBe('Locri');
  });

  it('rifiuta payload con codice invito o tavolo non valido e gestisce audio muto', () => {
    expect(
      buildGameScorePayload({
        codiceInvito: 'x',
        nomeVisualizzato: 'Test',
        tavoloId: 'tbl-1',
        tavoloNome: 'Ulivo',
        citrusBest: 10,
        runnerBest: 10,
        runnerCharacter: 'giovanni',
        missionsCompleted: [],
      })
    ).toBeNull();
    expect(() => playGameSound('catch', true)).not.toThrow();
  });
});

describe('Games UI components & GamesPage', () => {
  beforeEach(() => {
    mockInvitation = null;
    mockOpenModal.mockClear();
    mockSetDoc.mockClear();
    window.localStorage.removeItem(LOCAL_GAME_PROGRESS_KEY);
    // Provide lightweight Canvas 2D mock for jsdom
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      setTransform: vi.fn(),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      roundRect: vi.fn(),
      fillText: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      font: '',
      textAlign: 'center',
      globalAlpha: 1,
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    cleanup();
  });

  it('PhotoHuntGame mostra le missioni, aggiorna stato completata e collega alla Galleria', () => {
    const onToggle = vi.fn();
    render(
      <MemoryRouter>
        <PhotoHuntGame completedIds={['selfie-tavolo']} onToggleMission={onToggle} muted />
      </MemoryRouter>
    );
    expect(screen.getByText('Selfie del tavolo')).toBeInTheDocument();
    expect(screen.getByText('1/8')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Carica foto/i })[0]).toHaveAttribute(
      'href',
      '/galleria?missione=selfie-tavolo'
    );

    fireEvent.click(screen.getAllByRole('button', { name: /Segna fatta/i })[0]);
    expect(onToggle).toHaveBeenCalledWith('brindisi-originale');
  });

  it('CitrusCatchGame mostra schermata iniziale e avvia la partita', () => {
    render(<CitrusCatchGame bestScore={120} onFinishGame={vi.fn()} muted />);
    expect(screen.getByText('Raccolta Agrumi')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Inizia partita/i }));
    expect(screen.getByText('45s')).toBeInTheDocument();
  });

  it('CoupleRunnerGame consente di scegliere Giovanni o Alma e avvia la corsa', () => {
    const onSelectCharacter = vi.fn();
    render(
      <CoupleRunnerGame
        bestScore={50}
        initialCharacter="giovanni"
        onSelectCharacter={onSelectCharacter}
        onFinishGame={vi.fn()}
        muted
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Alma' }));
    expect(onSelectCharacter).toHaveBeenCalledWith('alma');
    expect(screen.getByText('Corri con Alma')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Inizia corsa/i }));
    expect(screen.getByRole('button', { name: 'Salta' })).toBeInTheDocument();
  });

  it('TableLeaderboard mostra premio del viaggio di nozze e classifica tavoli', () => {
    render(
      <TableLeaderboard
        rows={[
          {
            tavoloId: 'tbl-ulivo',
            tavoloNome: 'Ulivo',
            totalScore: 850,
            citrusScore: 200,
            runnerScore: 350,
            missionScore: 300,
            playersCount: 2,
            topPlayer: 'Famiglia Rossi',
            topPlayerScore: 550,
          },
        ]}
        loading={false}
        activeTableId="tbl-ulivo"
        hasInvite
        onOpenInviteModal={vi.fn()}
      />
    );
    expect(screen.getByText('Premio del Viaggio di Nozze')).toBeInTheDocument();
    expect(screen.getByText('Ulivo')).toBeInTheDocument();
    expect(screen.getByText('850')).toBeInTheDocument();
    expect(screen.getByText(/Il tuo tavolo/i)).toBeInTheDocument();
  });

  it('GamesSection sincronizza missioni su Firestore con invito attivo e cambia tab', async () => {
    mockInvitation = {
      id: 'FAM-ROSSI27',
      codice: 'FAM-ROSSI27',
      nomeVisualizzato: 'Famiglia Rossi',
      tipo: 'famiglia',
      haBnB: false,
      dataCreazione: '2026-12-01T10:00:00.000Z',
    };

    render(
      <MemoryRouter initialEntries={['/giochi']}>
        <GamesSection />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Tavolo: Ulivo/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Segna fatta/i })[0]);
    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('tab', { name: /Classifica Tavoli/i }));
    expect(screen.getByText('Premio del Viaggio di Nozze')).toBeInTheDocument();
  });

  it('GamesPage renderizza la sezione giochi dentro SiteLayout', () => {
    render(
      <MemoryRouter initialEntries={['/giochi']}>
        <GamesPage />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: /Giochi/i })).toBeInTheDocument();
  });
});
