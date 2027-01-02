import { GAME_SCORE_LIMITS, PHOTO_HUNT_MISSIONS } from '../config/gamesConfig';
import type {
  GameScoreRecord,
  GuestLeaderboardRow,
  RunnerCharacter,
  TableLeaderboardRow,
} from '../types/wedding';

export const LOCAL_GAME_PROGRESS_KEY = 'echi_games_progress_v1';

export interface LocalGameProgress {
  citrusBest: number;
  runnerBest: number;
  bouquetBest: number;
  runnerCharacter: RunnerCharacter;
  missionsCompleted: string[];
  selectedTableId: string;
  selectedTableName: string;
}

const VALID_MISSION_IDS = new Set(PHOTO_HUNT_MISSIONS.map((m) => m.id));
const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_CODE_RE = /^[A-Z0-9_-]{3,64}$/;

export function createDefaultLocalProgress(): LocalGameProgress {
  return {
    citrusBest: 0,
    runnerBest: 0,
    bouquetBest: 0,
    runnerCharacter: 'giovanni',
    missionsCompleted: [],
    selectedTableId: '',
    selectedTableName: '',
  };
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

export function sanitizeMissionIds(ids: readonly string[]): string[] {
  const unique: string[] = [];
  for (const id of ids) {
    if (VALID_MISSION_IDS.has(id) && !unique.includes(id)) {
      unique.push(id);
    }
    if (unique.length >= GAME_SCORE_LIMITS.maxMissionsCount) break;
  }
  return unique;
}

export function calculateMissionPoints(completedIds: readonly string[]): number {
  const clean = new Set(sanitizeMissionIds(completedIds));
  let total = 0;
  for (const mission of PHOTO_HUNT_MISSIONS) {
    if (clean.has(mission.id)) {
      total += mission.points;
    }
  }
  return clampInt(total, 0, GAME_SCORE_LIMITS.maxMissionPoints);
}

export function loadLocalGameProgress(): LocalGameProgress {
  if (typeof window === 'undefined') return createDefaultLocalProgress();
  try {
    const raw = window.localStorage.getItem(LOCAL_GAME_PROGRESS_KEY);
    if (!raw) return createDefaultLocalProgress();
    const parsed = JSON.parse(raw) as Partial<LocalGameProgress>;
    return {
      citrusBest: clampInt(Number(parsed.citrusBest ?? 0), 0, GAME_SCORE_LIMITS.maxCitrusScore),
      runnerBest: clampInt(Number(parsed.runnerBest ?? 0), 0, GAME_SCORE_LIMITS.maxRunnerScore),
      bouquetBest: clampInt(Number(parsed.bouquetBest ?? 0), 0, GAME_SCORE_LIMITS.maxBouquetScore),
      runnerCharacter: parsed.runnerCharacter === 'alma' ? 'alma' : 'giovanni',
      missionsCompleted: Array.isArray(parsed.missionsCompleted)
        ? sanitizeMissionIds(parsed.missionsCompleted.map(String))
        : [],
      selectedTableId:
        typeof parsed.selectedTableId === 'string' && VALID_ID_RE.test(parsed.selectedTableId)
          ? parsed.selectedTableId
          : '',
      selectedTableName:
        typeof parsed.selectedTableName === 'string'
          ? parsed.selectedTableName.trim().slice(0, 100)
          : '',
    };
  } catch {
    return createDefaultLocalProgress();
  }
}

export function saveLocalGameProgress(progress: LocalGameProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_GAME_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function buildGameScorePayload(params: {
  codiceInvito: string;
  nomeVisualizzato: string;
  tavoloId: string;
  tavoloNome: string;
  citrusBest: number;
  runnerBest: number;
  bouquetBest?: number;
  runnerCharacter: RunnerCharacter;
  missionsCompleted: string[];
  existing?: Partial<GameScoreRecord> | null;
  nowIso?: string;
}): GameScoreRecord | null {
  const code = params.codiceInvito.trim().toUpperCase();
  const tableId = params.tavoloId.trim();
  const tableName = params.tavoloNome.trim().slice(0, 100);
  const displayName = params.nomeVisualizzato.trim().slice(0, 140);

  if (!VALID_CODE_RE.test(code)) return null;
  if (!VALID_ID_RE.test(tableId)) return null;
  if (tableName.length < 2 || displayName.length < 2) return null;

  const mergedMissions = sanitizeMissionIds([
    ...(params.existing?.missionsCompleted ?? []),
    ...params.missionsCompleted,
  ]);
  const citrusBest = clampInt(
    Math.max(params.citrusBest, params.existing?.citrusBest ?? 0),
    0,
    GAME_SCORE_LIMITS.maxCitrusScore
  );
  const runnerBest = clampInt(
    Math.max(params.runnerBest, params.existing?.runnerBest ?? 0),
    0,
    GAME_SCORE_LIMITS.maxRunnerScore
  );
  const bouquetBest = clampInt(
    Math.max(params.bouquetBest ?? 0, params.existing?.bouquetBest ?? 0),
    0,
    GAME_SCORE_LIMITS.maxBouquetScore
  );
  const missionPoints = Math.max(
    calculateMissionPoints(mergedMissions),
    clampInt(params.existing?.missionPoints ?? 0, 0, GAME_SCORE_LIMITS.maxMissionPoints)
  );
  const totalScore = clampInt(
    citrusBest + runnerBest + bouquetBest + missionPoints,
    0,
    GAME_SCORE_LIMITS.maxTotalScore
  );

  return {
    codiceInvito: code,
    nomeVisualizzato: displayName,
    tavoloId: tableId,
    tavoloNome: tableName,
    citrusBest,
    runnerBest,
    bouquetBest,
    runnerCharacter: params.runnerCharacter === 'alma' ? 'alma' : 'giovanni',
    missionsCompleted: mergedMissions,
    missionPoints,
    totalScore,
    updatedAt: (params.nowIso ?? new Date().toISOString()).slice(0, 64),
  };
}

export function aggregateTableLeaderboard(scores: readonly GameScoreRecord[]): TableLeaderboardRow[] {
  const byTable = new Map<string, TableLeaderboardRow>();

  for (const record of scores) {
    if (!record.tavoloId || !record.tavoloNome) continue;
    const citrus = clampInt(record.citrusBest, 0, GAME_SCORE_LIMITS.maxCitrusScore);
    const runner = clampInt(record.runnerBest, 0, GAME_SCORE_LIMITS.maxRunnerScore);
    const bouquet = clampInt(record.bouquetBest ?? 0, 0, GAME_SCORE_LIMITS.maxBouquetScore);
    const mission = clampInt(record.missionPoints, 0, GAME_SCORE_LIMITS.maxMissionPoints);
    const total = citrus + runner + bouquet + mission;

    const current = byTable.get(record.tavoloId);
    if (!current) {
      byTable.set(record.tavoloId, {
        tavoloId: record.tavoloId,
        tavoloNome: record.tavoloNome,
        totalScore: total,
        citrusScore: citrus,
        runnerScore: runner,
        bouquetScore: bouquet,
        missionScore: mission,
        playersCount: 1,
        topPlayer: record.nomeVisualizzato,
        topPlayerScore: total,
      });
    } else {
      current.totalScore += total;
      current.citrusScore += citrus;
      current.runnerScore += runner;
      current.bouquetScore += bouquet;
      current.missionScore += mission;
      current.playersCount += 1;
      if (total > current.topPlayerScore) {
        current.topPlayer = record.nomeVisualizzato;
        current.topPlayerScore = total;
      }
    }
  }

  return Array.from(byTable.values()).sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.playersCount !== a.playersCount) return b.playersCount - a.playersCount;
    return a.tavoloNome.localeCompare(b.tavoloNome, 'it');
  });
}

export function aggregateGuestLeaderboard(scores: readonly GameScoreRecord[]): GuestLeaderboardRow[] {
  const rows: GuestLeaderboardRow[] = [];

  for (const record of scores) {
    if (!record.codiceInvito || !record.nomeVisualizzato) continue;
    const citrusBest = clampInt(record.citrusBest, 0, GAME_SCORE_LIMITS.maxCitrusScore);
    const runnerBest = clampInt(record.runnerBest, 0, GAME_SCORE_LIMITS.maxRunnerScore);
    const bouquetBest = clampInt(record.bouquetBest ?? 0, 0, GAME_SCORE_LIMITS.maxBouquetScore);
    const missionPoints = clampInt(record.missionPoints, 0, GAME_SCORE_LIMITS.maxMissionPoints);
    const totalScore = citrusBest + runnerBest + bouquetBest + missionPoints;

    rows.push({
      codiceInvito: record.codiceInvito,
      nomeVisualizzato: record.nomeVisualizzato,
      tavoloId: record.tavoloId || '',
      tavoloNome: record.tavoloNome || 'Tavolo da assegnare',
      citrusBest,
      runnerBest,
      bouquetBest,
      runnerCharacter: record.runnerCharacter === 'alma' ? 'alma' : 'giovanni',
      missionPoints,
      missionsCount: Array.isArray(record.missionsCompleted) ? record.missionsCompleted.length : 0,
      totalScore,
      updatedAt: record.updatedAt || '',
    });
  }

  return rows.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.missionPoints !== a.missionPoints) return b.missionPoints - a.missionPoints;
    if (b.runnerBest !== a.runnerBest) return b.runnerBest - a.runnerBest;
    return a.nomeVisualizzato.localeCompare(b.nomeVisualizzato, 'it');
  });
}
