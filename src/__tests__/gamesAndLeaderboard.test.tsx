// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom/vitest';
import type { GameScoreRecord, Invitation } from '../types/wedding';

const mockAddDoc = vi.fn(async (..._args: unknown[]) => ({ id: 'photo-doc-1' }));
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
  addDoc: (...args: unknown[]) => mockAddDoc(...args),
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
  aggregateGuestLeaderboard,
  aggregateTableLeaderboard,
  buildGameScorePayload,
  calculateMissionPoints,
  clampInt,
  LOCAL_GAME_PROGRESS_KEY,
  sanitizeMissionIds,
} from '../utils/gameLeaderboard';
import { playGameSound } from '../utils/gameAudio';
import { uploadGuestPhotoToDriveAndFirestore } from '../utils/galleryUpload';
import {
  drawCaricatureCharacterBody,
  drawCaricatureHead,
  getCaricatureBodySrc,
  getCaricatureSrc,
} from '../components/Games/caricatureSprites';
import { PhotoHuntGame } from '../components/Games/PhotoHuntGame';
import { CoinPlatformerGame } from '../components/Games/CoinPlatformerGame';
import { CoupleRunnerGame } from '../components/Games/CoupleRunnerGame';
import { BouquetTossGame } from '../components/Games/BouquetTossGame';
import { MobileFullscreenStage } from '../components/Games/MobileFullscreenStage';
import { TableLeaderboard } from '../components/Games/TableLeaderboard';
import { GamesSection } from '../components/GamesSection';
import GamesPage from '../pages/GamesPage';

function makeCanvasCtx() {
  return {
    setTransform: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    clip: vi.fn(),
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
    drawImage: vi.fn(),
    fillText: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'round',
    font: '',
    textAlign: 'center',
    textBaseline: 'middle',
    globalAlpha: 1,
  };
}

describe('Games config, scoring, upload & caricature helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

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

  it('costruisce payload monotono valido e aggrega sia classifica invitati sia classifica tavoli', () => {
    const payload = buildGameScorePayload({
      codiceInvito: 'fam-rossi27',
      nomeVisualizzato: 'Famiglia Rossi',
      tavoloId: 'tbl-ulivo',
      tavoloNome: 'Ulivo',
      citrusBest: 120,
      runnerBest: 300,
      bouquetBest: 250,
      runnerCharacter: 'alma',
      missionsCompleted: ['selfie-tavolo'],
      existing: {
        citrusBest: 200,
        runnerBest: 100,
        bouquetBest: 180,
        missionsCompleted: ['brindisi-originale'],
        missionPoints: 150,
      },
      nowIso: '2027-05-09T18:00:00.000Z',
    });

    expect(payload).not.toBeNull();
    expect(payload?.codiceInvito).toBe('FAM-ROSSI27');
    expect(payload?.citrusBest).toBe(200);
    expect(payload?.runnerBest).toBe(300);
    expect(payload?.bouquetBest).toBe(250);
    expect(payload?.missionPoints).toBe(300);
    expect(payload?.totalScore).toBe(1050);

    const records: GameScoreRecord[] = [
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
        bouquetBest: 50,
        runnerCharacter: 'giovanni',
        missionsCompleted: [],
        missionPoints: 0,
        totalScore: 400,
        updatedAt: '2027-05-09T18:15:00.000Z',
      },
    ];

    const tableRows = aggregateTableLeaderboard(records);
    expect(tableRows[0].tavoloNome).toBe('Ulivo');
    expect(tableRows[0].totalScore).toBe(1250);
    expect(tableRows[0].bouquetScore).toBe(250);
    expect(tableRows[0].playersCount).toBe(2);
    expect(tableRows[0].topPlayer).toBe('Famiglia Rossi');
    expect(tableRows[1].tavoloNome).toBe('Locri');

    const guestRows = aggregateGuestLeaderboard(records);
    expect(guestRows.map((g) => g.nomeVisualizzato)).toEqual([
      'Famiglia Rossi',
      'Famiglia Verdi',
      'Famiglia Bianchi',
    ]);
    expect(guestRows[0].runnerCharacter).toBe('alma');
    expect(guestRows[0].bouquetBest).toBe(250);
    expect(guestRows[0].missionsCount).toBe(2);
    expect(guestRows[2].bouquetBest).toBe(0);
  });

  it('rifiuta payload non valido e gestisce audio muto inclusi suoni platformer', () => {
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
    expect(() => playGameSound('coin', true)).not.toThrow();
    expect(() => playGameSound('stomp', true)).not.toThrow();
    expect(() => playGameSound('win', true)).not.toThrow();
  });

  it('uploadGuestPhotoToDriveAndFirestore invia a Drive e salva su Firestore gallery', async () => {
    mockAddDoc.mockClear();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        photo: {
          id: 'drv-123',
          url: 'https://lh3.googleusercontent.com/d/drv-123',
          createdTime: '2027-05-09T18:30:00.000Z',
        },
      }),
    } as Response);

    const file = new File(['hello'], 'selfie.jpg', { type: 'image/jpeg' });
    const res = await uploadGuestPhotoToDriveAndFirestore({
      file,
      mimeType: 'image/jpeg',
      caption: '[Caccia: Selfie del tavolo]',
      author: 'Famiglia Rossi',
      inviteCode: 'fam-rossi27',
      driveAppsScriptUrl: 'https://script.google.com/macros/s/test/exec',
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(mockAddDoc).toHaveBeenCalledTimes(1);
    expect(res.docId).toBe('photo-doc-1');
    expect(res.driveFileId).toBe('drv-123');
  });

  it('caricatureSprites risolve gli asset e disegna teste/corpi senza errori su Canvas mock', () => {
    expect(getCaricatureSrc('giovanni')).toBeTruthy();
    expect(getCaricatureSrc('alma')).toBeTruthy();
    expect(getCaricatureBodySrc('giovanni')).toBeTruthy();
    expect(getCaricatureBodySrc('alma')).toBeTruthy();
    const ctx = makeCanvasCtx() as unknown as CanvasRenderingContext2D;
    expect(() => drawCaricatureHead(ctx, 'alma', 50, 50, 20, null)).not.toThrow();
    expect(() =>
      drawCaricatureCharacterBody(ctx, 'giovanni', 100, 200, { stridePhase: 1, headImg: null })
    ).not.toThrow();
    expect(() =>
      drawCaricatureCharacterBody(ctx, 'alma', 100, 200, { ducking: true, headImg: null })
    ).not.toThrow();
  });
});

describe('Games UI components & GamesPage', () => {
  beforeEach(() => {
    mockInvitation = null;
    mockOpenModal.mockClear();
    mockSetDoc.mockClear();
    mockAddDoc.mockClear();
    window.localStorage.removeItem(LOCAL_GAME_PROGRESS_KEY);
    HTMLCanvasElement.prototype.getContext = vi.fn(() => makeCanvasCtx()) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    cleanup();
  });

  it('PhotoHuntGame apre il modale inline per caricare la foto o chiede il codice invito', () => {
    const onToggle = vi.fn();
    const onOpenInvite = vi.fn();
    render(
      <MemoryRouter>
        <PhotoHuntGame
          completedIds={['selfie-tavolo']}
          onToggleMission={onToggle}
          onOpenInviteModal={onOpenInvite}
          muted
        />
      </MemoryRouter>
    );
    expect(screen.getByText('Selfie del tavolo')).toBeInTheDocument();
    expect(screen.getByText('1/8')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Carica foto/i })[0]);
    expect(onOpenInvite).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getAllByRole('button', { name: /Segna fatta/i })[0]);
    expect(onToggle).toHaveBeenCalledWith('brindisi-originale');
  });

  it('PhotoHuntGame con invito attivo apre la schermata inline di caricamento foto', () => {
    const inv: Invitation = {
      id: 'FAM-ROSSI27',
      codice: 'FAM-ROSSI27',
      nomeVisualizzato: 'Famiglia Rossi',
      tipo: 'famiglia',
      haBnB: false,
      dataCreazione: '2026-12-01T10:00:00.000Z',
    };
    render(
      <MemoryRouter>
        <PhotoHuntGame
          completedIds={[]}
          onToggleMission={vi.fn()}
          onCompleteMission={vi.fn()}
          invitation={inv}
          muted
        />
      </MemoryRouter>
    );
    fireEvent.click(screen.getAllByRole('button', { name: /Carica foto/i })[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Scatta o scegli una foto/i)).toBeInTheDocument();
  });

  it('CoinPlatformerGame (Salto delle Monete) mostra i personaggi caricatura e avvia la partita', () => {
    const onSelectCharacter = vi.fn();
    render(
      <CoinPlatformerGame
        bestScore={120}
        initialCharacter="giovanni"
        onSelectCharacter={onSelectCharacter}
        onFinishGame={vi.fn()}
        muted
      />
    );
    expect(screen.getByText('Salto delle Monete')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Alma/i }));
    expect(onSelectCharacter).toHaveBeenCalledWith('alma');
    expect(screen.getByText('Salta con Alma')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Inizia avventura/i }));
    expect(screen.getByText('60s')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salta' })).toBeInTheDocument();
  });

  it('CoupleRunnerGame mostra le caricature reali, esegue il countdown di 3 secondi e avvia la corsa', () => {
    vi.useFakeTimers();
    try {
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
      expect(screen.getByAltText('Caricatura di Giovanni')).toBeInTheDocument();
      expect(screen.getByAltText('Caricatura di Alma')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Alma/i }));
      expect(onSelectCharacter).toHaveBeenCalledWith('alma');
      expect(screen.getByText('Corri con Alma')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Inizia corsa/i }));
      expect(screen.getByRole('status')).toHaveTextContent('3');
      expect(screen.queryByRole('button', { name: 'Salta' })).not.toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByRole('status')).toHaveTextContent('2');

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByRole('status')).toHaveTextContent('1');

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByRole('button', { name: 'Salta' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('BouquetTossGame mostra il bouquet ad acquerello ed esegue il countdown di 3 secondi', () => {
    vi.useFakeTimers();
    try {
      render(
        <BouquetTossGame
          bestScore={70}
          onFinishGame={vi.fn()}
          muted
        />
      );
      expect(screen.getByRole('heading', { name: 'Lancio del Bouquet' })).toBeInTheDocument();
      expect(screen.getByAltText(/Bouquet ad acquerello di Alma/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Inizia lancio/i }));
      expect(screen.getByRole('status')).toHaveTextContent('3');

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByRole('status')).toHaveTextContent('2');

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByRole('status')).toHaveTextContent('1');

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(screen.queryByText('Lancia il Bouquet di Alma')).not.toBeInTheDocument();
      expect(screen.getByText('Archi: 0')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('MobileFullscreenStage apre in modalità schermo intero e richiama onClose', () => {
    const onClose = vi.fn();
    render(
      <MobileFullscreenStage open title="Corsa degli Sposi" onClose={onClose}>
        <div>Area di gioco</div>
      </MobileFullscreenStage>
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Area di gioco')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Chiudi/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('TableLeaderboard permette di passare tra Classifica Invitati e Classifica Tavoli', () => {
    render(
      <TableLeaderboard
        rows={[
          {
            tavoloId: 'tbl-ulivo',
            tavoloNome: 'Ulivo',
            totalScore: 1000,
            citrusScore: 200,
            runnerScore: 350,
            bouquetScore: 150,
            missionScore: 300,
            playersCount: 2,
            topPlayer: 'Famiglia Rossi',
            topPlayerScore: 700,
          },
        ]}
        guestRows={[
          {
            codiceInvito: 'FAM-ROSSI27',
            nomeVisualizzato: 'Famiglia Rossi',
            tavoloId: 'tbl-ulivo',
            tavoloNome: 'Ulivo',
            citrusBest: 200,
            runnerBest: 350,
            bouquetBest: 150,
            runnerCharacter: 'alma',
            missionPoints: 300,
            missionsCount: 2,
            totalScore: 1000,
            updatedAt: '2027-05-09T18:00:00.000Z',
          },
        ]}
        loading={false}
        activeTableId="tbl-ulivo"
        activeInviteCode="FAM-ROSSI27"
        hasInvite
        onOpenInviteModal={vi.fn()}
      />
    );
    expect(screen.getByText('Premio del Viaggio di Nozze')).toBeInTheDocument();
    expect(screen.getByText('Famiglia Rossi')).toBeInTheDocument();
    expect(screen.getByText(/Bouquet 150/i)).toBeInTheDocument();
    expect(screen.getByText('· Tu')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Classifica Tavoli/i }));
    expect(screen.getByText('Ulivo')).toBeInTheDocument();
    expect(screen.getByText(/Bouquet 150/i)).toBeInTheDocument();
    expect(screen.getByText(/Il tuo tavolo/i)).toBeInTheDocument();
  });

  it('GamesSection sincronizza missioni su Firestore con invito attivo e cambia tab incluso Bouquet', async () => {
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

    fireEvent.click(screen.getByRole('tab', { name: /Salto delle Monete/i }));
    expect(screen.getByRole('heading', { name: 'Salto delle Monete' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Lancio del Bouquet/i }));
    expect(screen.getByRole('heading', { name: 'Lancio del Bouquet' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /^Classifica$/i }));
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
