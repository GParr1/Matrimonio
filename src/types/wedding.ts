export type AttendanceStatus = 'si' | 'no';

export type DietaryPreference =
  | 'nessuna'
  | 'vegetariano'
  | 'vegano'
  | 'pesce'
  | 'senza_glutine'
  | 'menu_bambino';

export type PhotoCategory = 'sposi' | 'luoghi' | 'invitati' | 'dettagli';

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
  dataInvio: string;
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
  didascalia?: string;
  autore: string;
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
