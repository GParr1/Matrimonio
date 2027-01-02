import type { DietaryPreference, GalleryPhoto, Invitation, VenueDetail, WeddingTable } from '../types/wedding';

import heroWebp from '../assets/images/echi_hero_backdrop.webp';
import heroMobileWebp from '../assets/images/echi_hero_backdrop_mobile.webp';
import ceremonyWebp from '../assets/images/echi_san_domenico.webp';
import receptionWebp from '../assets/images/echi_tenuta_balzano.webp';
import centerpieceWebp from '../assets/images/echi_centrotavola.webp';
import tableauBannerWebp from '../assets/images/echi_tableau_banner.webp';
import calabriaCoastWebp from '../assets/images/gallery_calabria_coast.webp';
import almaCaricatureWebp from '../assets/images/alma_caricature.webp';
import giovanniCaricatureWebp from '../assets/images/giovanni_caricature.webp';
import almaSpriteWebp from '../assets/images/alma_sprite_color_v2.webp';
import giovanniSpriteWebp from '../assets/images/giovanni_sprite_color.webp';
import sposiCaricatureCardWebp from '../assets/images/sposi_caricature_card.webp';
import corsaCalabriaBgWebp from '../assets/images/corsa_calabria_bg.webp';
import bouquetSpriteWebp from '../assets/images/bouquet_sprite.webp';

export const WEDDING_IMAGES = {
  hero: heroWebp,
  heroMobile: heroMobileWebp,
  ceremony: ceremonyWebp,
  reception: receptionWebp,
  centerpiece: centerpieceWebp,
  tableauBanner: tableauBannerWebp,
  calabriaCoast: calabriaCoastWebp,
  almaCaricature: almaCaricatureWebp,
  giovanniCaricature: giovanniCaricatureWebp,
  almaSprite: almaSpriteWebp,
  giovanniSprite: giovanniSpriteWebp,
  sposiCaricatureCard: sposiCaricatureCardWebp,
  corsaBg: corsaCalabriaBgWebp,
  bouquetSprite: bouquetSpriteWebp,
} as const;

const envDriveFolderId =
  import.meta.env.VITE_DRIVE_FOLDER_ID?.trim() || '1bdDyV-BK4H8O5H1VGcv0280_ACCHTrQk';
const envDriveFolderUrl =
  import.meta.env.VITE_DRIVE_FOLDER_URL?.trim() ||
  `https://drive.google.com/drive/folders/${envDriveFolderId}?usp=sharing`;
const envDriveAppsScriptUrl = import.meta.env.VITE_DRIVE_APPS_SCRIPT_URL?.trim() || '';

export const WEDDING_CONFIG = {
  tema: 'Echi di Magna Grecia',
  sposo: 'Giovanni',
  sposa: 'Alma',
  titoloCoppia: 'Giovanni & Alma',
  dataTesto: '9 Maggio 2027',
  dataBreve: '09 · 05 · 2027',
  // Data target per il countdown (Chiesa di San Domenico, ore 16:00 ora italiana)
  dataTargetIso: '2027-05-09T16:00:00+02:00',
  regione: 'Lamezia Terme & Maida · Calabria',
  citazioneHero: 'Stessa terra, stesso mare, un unico amore',
  sottotitoloHero:
    'Dalle radici della Magna Grecia alle nostre tradizioni: vi aspettiamo tra la Chiesa di San Domenico a Lamezia Terme e gli uliveti di Tenuta Balzano a Maida.',
  sigilloFinale: 'La Calabria nel cuore',

  // Sezione "Il Nostro Matrimonio"
  luoghi: [
    {
      momento: 'La Cerimonia',
      orario: 'Ore 16:00',
      nome: 'Chiesa di San Domenico',
      indirizzo: 'Corso Numistrano / Piazza Ardito, Nicastro · Lamezia Terme (CZ)',
      descrizione:
        'Gioiello barocco seicentesco nel cuore storico di Nicastro, ricostruito dopo il 1638 dai principi d’Aquino accanto al celebre chiostro domenicano. Vi aspettiamo sul sagrato quindici minuti prima dell’inizio del rito.',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Chiesa+di+San+Domenico+Lamezia+Terme+CZ',
      immagine: WEDDING_IMAGES.ceremony,
      didascaliaFigura: '',
    },
    {
      momento: 'Il Ricevimento',
      orario: 'A seguire',
      nome: 'Tenuta Balzano',
      indirizzo: 'Contrada Balzano, Maida (CZ)',
      descrizione:
        'Dimora storica del Settecento immersa nelle colline di Maida tra uliveti secolari, giardini panoramici e accoglienti sale. Qui brinderemo tra ceramiche blu, limoni, zagara e sapori autentici di Calabria.',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Tenuta+Balzano+Maida+CZ',
      immagine: WEDDING_IMAGES.reception,
      didascaliaFigura: '',
    },
  ] as VenueDetail[],

  programmaGiornata: [
    { ora: '15:45', voce: 'Accoglienza sul sagrato della Chiesa di San Domenico a Nicastro' },
    { ora: '16:00', voce: 'Celebrazione del Matrimonio a Lamezia Terme' },
    { ora: '18:00', voce: 'Aperitivo di benvenuto nei giardini di Tenuta Balzano, Maida' },
    { ora: '19:30', voce: 'Cena nuziale a Tenuta Balzano tra profumi ed echi della Magna Grecia' },
    { ora: '22:30', voce: 'Taglio della torta' },
    { ora: '23:00', voce: 'Musica dal vivo e brindisi fino a tarda notte' },
  ],

  // Sezione "Regalo / Viaggio di Nozze" (override consigliato tramite variabili VITE_GIFT_* in CI/GitHub)
  regalo: {
    titolo: 'Il nostro viaggio',
    descrizione:
      'Avervi con noi il 9 maggio tra Lamezia Terme e Maida sarà il dono più grande. Se desiderate accompagnare l’inizio della nostra nuova vita insieme, contribuirete al nostro viaggio di nozze tra i mari e le radici del Mediterraneo.',
    intestatario:
      import.meta.env.VITE_GIFT_HOLDER?.trim() || 'Giovanni & Alma (dati dimostrativi da aggiornare)',
    iban: import.meta.env.VITE_GIFT_IBAN?.trim() || 'IT00 A000 0000 0000 0000 0000 000',
    banca: import.meta.env.VITE_GIFT_BANK?.trim() || 'Banca del Mediterraneo — Filiale Calabria',
    causale: 'Viaggio di nozze Giovanni e Alma',
  },

  // Sezione "Contatti" (override consigliato tramite variabili VITE_GROOM_* / VITE_BRIDE_* in CI/GitHub)
  contatti: [
    {
      nome: 'Giovanni',
      ruolo: 'Lo Sposo',
      telefono: import.meta.env.VITE_GROOM_PHONE?.trim() || '+39 340 000 0001',
      email: import.meta.env.VITE_GROOM_EMAIL?.trim() || 'giovanni.parrone89@gmail.com',
    },
    {
      nome: 'Alma',
      ruolo: 'La Sposa',
      telefono: import.meta.env.VITE_BRIDE_PHONE?.trim() || '+39 340 000 0002',
      email: import.meta.env.VITE_BRIDE_EMAIL?.trim() || 'alma.matrimonio@example.com',
    },
  ],
  // Caricamento privato delle foto tramite google-apps-script/DriveGalleryApi.gs:
  // imposta l'URL /exec in VITE_DRIVE_APPS_SCRIPT_URL. Gli invitati NON accedono mai direttamente a Drive.
  albumCondiviso: {
    titolo: 'Album Condiviso degli Invitati',
    descrizione:
      'Caricate le vostre fotografie direttamente qui dal sito (JPG, PNG o WebP, massimo 5 MB per foto): saranno pubblicate subito e visibili a tutti gli invitati.',
    url: envDriveFolderUrl,
    driveFolderId: envDriveFolderId,
    driveAppsScriptUrl: envDriveAppsScriptUrl,
  },
  scadenzaRsvp: '31 Marzo 2027',
} as const;

export const DIETARY_LABELS: Record<DietaryPreference, string> = {
  nessuna: 'Menu tradizionale',
  pesce: 'Preferenza pesce',
  vegetariano: 'Vegetariano',
  vegano: 'Vegano',
  senza_glutine: 'Senza glutine',
  menu_bambino: 'Menu bambino',
};

// Gli 8 tavoli ispirati direttamente al Tableau Mariage "Echi di Magna Grecia"
export const DEFAULT_DEMO_TABLES: WeddingTable[] = [
  {
    id: 'demo-locri',
    nome: 'Locri',
    sottotitolo: 'Antica polis · Anfora ellenica',
    descrizione: 'La forza delle radici',
    capienza: 10,
    ordine: 1,
    invitatiDisplay: ['Assegnazioni in aggiornamento dalla Dashboard'],
  },
  {
    id: 'demo-sibari',
    nome: 'Sibari',
    sottotitolo: 'Piana fertile · Ramo d’ulivo',
    descrizione: 'La ricchezza della terra',
    capienza: 10,
    ordine: 2,
    invitatiDisplay: ['Assegnazioni in aggiornamento dalla Dashboard'],
  },
  {
    id: 'demo-crotone',
    nome: 'Crotone',
    sottotitolo: 'Costa ionica · Tridente',
    descrizione: 'Il mare unisce',
    capienza: 10,
    ordine: 3,
    invitatiDisplay: ['Assegnazioni in aggiornamento dalla Dashboard'],
  },
  {
    id: 'demo-reggio',
    nome: 'Reggio Calabria',
    sottotitolo: 'Stretto · Magna Grecia',
    descrizione: 'Tra due mari',
    capienza: 10,
    ordine: 4,
    invitatiDisplay: ['Assegnazioni in aggiornamento dalla Dashboard'],
  },
  {
    id: 'demo-zagara',
    nome: 'La Zagara',
    sottotitolo: 'Fiore d’arancio',
    descrizione: 'Il profumo dell’amore',
    capienza: 10,
    ordine: 5,
    invitatiDisplay: ['Assegnazioni in aggiornamento dalla Dashboard'],
  },
  {
    id: 'demo-bergamotto',
    nome: 'Bergamotto',
    sottotitolo: 'Oro verde calabrese',
    descrizione: 'Dolce come la vita',
    capienza: 10,
    ordine: 6,
    invitatiDisplay: ['Assegnazioni in aggiornamento dalla Dashboard'],
  },
  {
    id: 'demo-cedro',
    nome: 'Cedro',
    sottotitolo: 'Riviera dei Cedri',
    descrizione: 'Luce e speranza',
    capienza: 10,
    ordine: 7,
    invitatiDisplay: ['Assegnazioni in aggiornamento dalla Dashboard'],
  },
  {
    id: 'demo-ulivo',
    nome: 'Ulivo',
    sottotitolo: 'Albero sacro mediterraneo',
    descrizione: 'Per sempre',
    capienza: 10,
    ordine: 8,
    invitatiDisplay: ['Assegnazioni in aggiornamento dalla Dashboard'],
  },
];

// Galleria editoriale curata "Echi di Magna Grecia"
export const CURATED_GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: 'editorial-1',
    url: WEDDING_IMAGES.hero,
    didascalia: 'Colonne doriche sul mare di Calabria tra limoni, zagara e peperoncini',
    autore: 'Echi di Magna Grecia',
    categoria: 'luoghi',
    approvata: true,
    dataCaricamento: '2026-10-01T10:00:00.000Z',
  },
  {
    id: 'editorial-2',
    url: WEDDING_IMAGES.ceremony,
    didascalia: 'Chiesa di San Domenico a Lamezia Terme · Cerimonia delle ore 16:00',
    autore: 'Echi di Magna Grecia',
    categoria: 'luoghi',
    approvata: true,
    dataCaricamento: '2026-10-02T10:00:00.000Z',
  },
  {
    id: 'editorial-3',
    url: WEDDING_IMAGES.reception,
    didascalia: 'Tenuta Balzano tra gli uliveti secolari di Maida',
    autore: 'Echi di Magna Grecia',
    categoria: 'luoghi',
    approvata: true,
    dataCaricamento: '2026-10-03T10:00:00.000Z',
  },
  {
    id: 'editorial-4',
    url: WEDDING_IMAGES.centerpiece,
    didascalia: 'Centrotavola in ceramica blu con arance, limoni, zagara e peperoncino calabrese',
    autore: 'Echi di Magna Grecia',
    categoria: 'dettagli',
    approvata: true,
    dataCaricamento: '2026-10-04T10:00:00.000Z',
  },
  {
    id: 'editorial-5',
    url: WEDDING_IMAGES.tableauBanner,
    didascalia: 'Ispirazione Tableau Mariage su pergamena antica con anfore e bergamotto',
    autore: 'Echi di Magna Grecia',
    categoria: 'dettagli',
    approvata: true,
    dataCaricamento: '2026-10-05T10:00:00.000Z',
  },
  {
    id: 'editorial-6',
    url: WEDDING_IMAGES.calabriaCoast,
    didascalia: 'La Calabria nel cuore: costa dorata e borghi affacciati sul mare',
    autore: 'Echi di Magna Grecia',
    categoria: 'luoghi',
    approvata: true,
    dataCaricamento: '2026-10-06T10:00:00.000Z',
  },
];

// Invitato d'esempio utilizzabile subito nella popup codice invito
// (se lo crei o modifichi in Admin -> Codici Invito con codice FAM-ROSSI27, Firestore ha la priorità)
export const DEMO_INVITATION: Invitation = {
  id: 'FAM-ROSSI27',
  codice: 'FAM-ROSSI27',
  nomeVisualizzato: 'Famiglia Rossi',
  tipo: 'famiglia',
  telefono: '+39 340 123 4567',
  membri: 'Marco Rossi, Laura Bianchi e Sofia',
  adulti: 2,
  bambini: 1,
  bomboniere: 1,
  confermaProvvisoria: 'si',
  numeroOspitiStimati: 3,
  haBnB: true,
  bnbId: '',
  nomeBnbRichiesto: '',
  messaggioBenvenuto:
    'Carissimi Marco, Laura e Sofia, non vediamo l’ora di festeggiare insieme a voi il nostro giorno in Calabria tra Lamezia Terme e Maida!',
  noteBnb: 'La notte del 9 maggio è offerta da noi; eventuali notti extra possono essere concordate direttamente con la struttura.',
  confermato: false,
  dataCreazione: '2026-12-01T10:00:00.000Z',
};
