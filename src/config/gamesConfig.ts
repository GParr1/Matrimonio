import type { GameMission } from '../types/wedding';

/** Limiti sincronizzati con firestore.rules e firebase-blueprint.json */
export const GAME_SCORE_LIMITS = {
  maxCitrusScore: 5000,
  maxRunnerScore: 20000,
  maxBouquetScore: 15000,
  maxMissionPoints: 2000,
  maxMissionsCount: 12,
  maxTotalScore: 42000,
} as const;

export const GAME_PRIZE_CONFIG = {
  titolo: 'Premio del Viaggio di Nozze',
  descrizione:
    'Il tavolo primo in classifica a fine serata vincerà un pensiero speciale portato direttamente dal nostro viaggio di nozze — più un brindisi dedicato insieme a Giovanni & Alma!',
  regola:
    'Ogni invitato contribuisce con il proprio miglior punteggio di Salto delle Monete, Corsa degli Sposi, Lancio del Bouquet e Caccia al Tesoro Fotografica.',
} as const;

export const PHOTO_HUNT_MISSIONS: readonly GameMission[] = [
  {
    id: 'selfie-tavolo',
    title: 'Selfie del tavolo',
    description: 'Riunite tutti i compagni di tavolo in un unico sorriso prima che inizi la cena.',
    points: 150,
    tag: 'Selfie del tavolo',
    moment: 'Ricevimento',
  },
  {
    id: 'brindisi-originale',
    title: 'Il brindisi più originale',
    description: 'Calici alzati e posa memorabile per brindare agli sposi.',
    points: 150,
    tag: 'Brindisi originale',
    moment: 'Aperitivo',
  },
  {
    id: 'dettagli-magna-grecia',
    title: 'Limoni e ceramica blu',
    description: 'Uno scatto ravvicinato ai dettagli della tavola: agrumi, zagara o ceramiche.',
    points: 100,
    tag: 'Dettagli Magna Grecia',
    moment: 'Tavola',
  },
  {
    id: 'sagrato-chiesa',
    title: 'Arrivo a San Domenico',
    description: 'Un ricordo dal sagrato o dalla piazza di Nicastro prima o dopo la cerimonia.',
    points: 120,
    tag: 'Chiesa di San Domenico',
    moment: 'Cerimonia',
  },
  {
    id: 'tramonto-tenuta',
    title: 'Luce su Tenuta Balzano',
    description: 'Catturate gli ulivi, i giardini o il cielo della Calabria al tramonto.',
    points: 150,
    tag: 'Tenuta Balzano',
    moment: 'Giardini',
  },
  {
    id: 'con-gli-sposi',
    title: 'Uno scatto con gli sposi',
    description: 'Fermate Giovanni e Alma per un abbraccio e una foto insieme.',
    points: 200,
    tag: 'Con Giovanni e Alma',
    moment: 'Tutto il giorno',
  },
  {
    id: 'pista-da-ballo',
    title: 'Scatenati in pista',
    description: 'Il passo di danza più energico o il sorriso più spontaneo della festa.',
    points: 150,
    tag: 'Pista da ballo',
    moment: 'Festa',
  },
  {
    id: 'taglio-torta',
    title: 'Il taglio della torta',
    description: 'L’attimo dolce sotto le luci della sera a Maida.',
    points: 180,
    tag: 'Taglio della torta',
    moment: 'Finale',
  },
] as const;

export function findMissionById(id: string | null | undefined): GameMission | null {
  if (!id) return null;
  return PHOTO_HUNT_MISSIONS.find((m) => m.id === id) ?? null;
}
