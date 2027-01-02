export type AttendanceStatus = 'si' | 'no';

export type DietaryPreference =
  | 'nessuna'
  | 'vegetariano'
  | 'vegano'
  | 'pesce'
  | 'senza_glutine'
  | 'menu_bambino';

export type PhotoCategory = 'sposi' | 'luoghi' | 'invitati' | 'dettagli';

export type InvitationType = 'singolo' | 'coppia' | 'famiglia';

export type ProvisionalStatus = 'si' | 'no' | 'in_attesa';

export interface RsvpRecord {
  id: string;
  nome: string;
  email?: string;
  telefono?: string;
  partecipa: AttendanceStatus;
  numeroPartecipanti?: number;
  accompagnatori?: string;
  bambini?: number;
  preferenzeAlimentari?: DietaryPreference;
  allergie?: string;
  messaggio?: string;
  tavoloId?: string;
  codiceInvito?: string;
  dataInvio: string;
}

export interface RsvpPayload {
  nome: string;
  email?: string;
  telefono?: string;
  partecipa: AttendanceStatus;
  numeroPartecipanti: number;
  accompagnatori?: string;
  bambini: number;
  preferenzeAlimentari: DietaryPreference;
  allergie?: string;
  messaggio?: string;
  tavoloId?: string;
  codiceInvito?: string;
  dataInvio: string;
}

export interface Invitation {
  id: string; // corrisponde al codice univoco maiuscolo, es. FAM-ROSSI27
  codice: string;
  nomeVisualizzato: string;
  tipo: InvitationType;
  telefono?: string;
  membri?: string;
  adulti?: number;
  bambini?: number;
  bomboniere?: number;
  confermaProvvisoria?: ProvisionalStatus;
  numeroOspitiStimati?: number;
  haBnB: boolean;
  bnbId?: string;
  nomeBnbRichiesto?: string;
  messaggioBenvenuto?: string;
  noteBnb?: string;
  confermato?: boolean;
  dataCreazione: string;
}

export interface BnbStructure {
  id: string;
  nome: string;
  indirizzo: string;
  citta: string;
  telefono?: string;
  checkIn?: string;
  checkOut?: string;
  capienzaCamere?: number;
  mapsUrl?: string;
  note?: string;
  dataCreazione: string;
}

export interface WeddingTable {
  id: string;
  nome: string;
  sottotitolo?: string;
  descrizione?: string;
  capienza: number;
  ordine: number;
  invitatiDisplay?: string[];
}

export interface GalleryPhoto {
  id: string;
  url: string;
  storagePath?: string;
  driveFileId?: string;
  didascalia?: string;
  autore: string;
  codiceInvito?: string;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  dimensioneBytes?: number;
  categoria: PhotoCategory;
  approvata: boolean;
  dataCaricamento: string;
}

export interface StoryMilestone {
  anno: string;
  titolo: string;
  luogo: string;
  testo: string;
}

export interface VenueDetail {
  momento: string;
  orario: string;
  nome: string;
  indirizzo: string;
  descrizione: string;
  mapsUrl: string;
  immagine: string;
  didascaliaFigura: string;
}

export type RunnerCharacter = 'giovanni' | 'alma';

export interface GameMission {
  id: string;
  title: string;
  description: string;
  points: number;
  tag: string;
  moment: string;
}

export interface GameScoreRecord {
  codiceInvito: string;
  nomeVisualizzato: string;
  tavoloId: string;
  tavoloNome: string;
  citrusBest: number;
  runnerBest: number;
  bouquetBest?: number;
  runnerCharacter: RunnerCharacter;
  missionsCompleted: string[];
  missionPoints: number;
  totalScore: number;
  updatedAt: string;
}

export interface TableLeaderboardRow {
  tavoloId: string;
  tavoloNome: string;
  totalScore: number;
  citrusScore: number;
  runnerScore: number;
  bouquetScore: number;
  missionScore: number;
  playersCount: number;
  topPlayer: string;
  topPlayerScore: number;
}

export interface GuestLeaderboardRow {
  codiceInvito: string;
  nomeVisualizzato: string;
  tavoloId: string;
  tavoloNome: string;
  citrusBest: number;
  runnerBest: number;
  bouquetBest: number;
  runnerCharacter: RunnerCharacter;
  missionPoints: number;
  missionsCount: number;
  totalScore: number;
  updatedAt: string;
}
