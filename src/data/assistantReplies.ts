import { WEDDING_CONFIG } from '../config/weddingConfig';
import type { BnbStructure, Invitation } from '../types/wedding';

export type AssistantLanguage = 'it' | 'en' | 'es';

export interface AssistantLink {
  label: string;
  to?: string;
  href?: string;
  action?: 'open_invite_modal';
}

export interface ContactCard {
  nome: string;
  ruolo: string;
  telefono: string;
  waMessage: string;
}

export interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  links?: AssistantLink[];
  contacts?: ContactCard[];
}

interface OpenMeteoDailyResponse {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max?: Array<number | null>;
  };
}

// Coordinate baricentro tra Chiesa di San Domenico (Lamezia Terme) e Tenuta Balzano (Maida)
const VENUE_LAT = 38.965;
const VENUE_LON = 16.309;
const WEDDING_DATE_ISO = '2027-05-09';

// Link diretto Google Maps per cercare B&B vicino alla Chiesa di San Domenico (centro storico di Nicastro)
const NEARBY_CHURCH_BNB_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=B%26B+vicino+Chiesa+di+San+Domenico+Nicastro+Lamezia+Terme';

// Date formattate per lingua (usate nei testi principali)
const WEDDING_DATE_LABEL: Record<AssistantLanguage, string> = {
  it: WEDDING_CONFIG.dataTesto,
  en: '9 May 2027',
  es: '9 de mayo de 2027',
};

const RSVP_DEADLINE_LABEL: Record<AssistantLanguage, string> = {
  it: WEDDING_CONFIG.scadenzaRsvp,
  en: '31 March 2027',
  es: '31 de marzo de 2027',
};

const DATE_LOCALES: Record<AssistantLanguage, string> = {
  it: 'it-IT',
  en: 'en-GB',
  es: 'es-ES',
};

// Testi dell'interfaccia della chat (benvenuto, placeholder, domande rapide, etichette)
export const ASSISTANT_UI: Record<
  AssistantLanguage,
  {
    headerTitle: string;
    headerSubtitleDefault: string;
    placeholder: string;
    sendAriaLabel: string;
    closeAriaLabel: string;
    welcome: string;
    callAriaPrefix: string;
    whatsappAriaPrefix: string;
    quickQuestionsWithBnb: string[];
    quickQuestionsDefault: string[];
  }
> = {
  it: {
    headerTitle: 'Assistente Invitati',
    headerSubtitleDefault: 'Giovanni & Alma · 9 Maggio',
    placeholder: 'Scrivi una domanda (IT / EN / ES)...',
    sendAriaLabel: 'Invia domanda',
    closeAriaLabel: 'Chiudi assistente',
    welcome:
      'Ciao! Sono l’assistente del matrimonio di Giovanni & Alma. Puoi scrivermi in italiano, inglese o spagnolo: chiedimi come arrivare a Lamezia Terme, il meteo, come vestirsi, il tuo B&B o come contattarci.',
    callAriaPrefix: 'Chiama',
    whatsappAriaPrefix: 'Scrivi su WhatsApp a',
    quickQuestionsWithBnb: [
      'Dove si trova il mio B&B?',
      'Come vestirsi il 9 maggio?',
      'Che meteo ci sarà il 9 maggio?',
      'Come arrivo a Lamezia?',
      'Voglio parlare con voi',
    ],
    quickQuestionsDefault: [
      'Come vestirsi il 9 maggio?',
      'Che meteo ci sarà il 9 maggio?',
      'Consigli B&B vicini alla chiesa',
      'Come arrivo a Lamezia?',
      'Voglio parlare con voi',
    ],
  },
  en: {
    headerTitle: 'Guest Assistant',
    headerSubtitleDefault: 'Giovanni & Alma · 9 May',
    placeholder: 'Ask a question (IT / EN / ES)...',
    sendAriaLabel: 'Send question',
    closeAriaLabel: 'Close assistant',
    welcome:
      'Hello! I am the assistant for Giovanni & Alma’s wedding. You can write to me in Italian, English, or Spanish: ask how to reach Lamezia Terme, the weather, what to wear, your B&B, or how to contact us.',
    callAriaPrefix: 'Call',
    whatsappAriaPrefix: 'Message on WhatsApp:',
    quickQuestionsWithBnb: [
      'Where is my B&B?',
      'What should I wear on 9 May?',
      'What is the weather on 9 May?',
      'How do I get to Lamezia?',
      'I want to talk to you',
    ],
    quickQuestionsDefault: [
      'What should I wear on 9 May?',
      'What is the weather on 9 May?',
      'B&B tips near the church',
      'How do I get to Lamezia?',
      'I want to talk to you',
    ],
  },
  es: {
    headerTitle: 'Asistente de Invitados',
    headerSubtitleDefault: 'Giovanni & Alma · 9 de Mayo',
    placeholder: 'Escribe una pregunta (IT / EN / ES)...',
    sendAriaLabel: 'Enviar pregunta',
    closeAriaLabel: 'Cerrar asistente',
    welcome:
      '¡Hola! Soy el asistente de la boda de Giovanni y Alma. Puedes escribirme en italiano, inglés o español: pregúntame cómo llegar a Lamezia Terme, el tiempo, cómo vestirte, tu B&B o cómo contactar con nosotros.',
    callAriaPrefix: 'Llamar a',
    whatsappAriaPrefix: 'Escribir por WhatsApp a',
    quickQuestionsWithBnb: [
      '¿Dónde está mi B&B?',
      '¿Cómo vestirse el 9 de mayo?',
      '¿Qué tiempo hará el 9 de mayo?',
      '¿Cómo llego a Lamezia?',
      'Quiero hablar con vosotros',
    ],
    quickQuestionsDefault: [
      '¿Cómo vestirse el 9 de mayo?',
      '¿Qué tiempo hará el 9 de mayo?',
      'B&B cerca de la iglesia',
      '¿Cómo llego a Lamezia?',
      'Quiero hablar con vosotros',
    ],
  },
};

// Tutti i testi delle risposte dell'assistente, divisi per lingua per modificarli facilmente
export const ASSISTANT_COPY: Record<
  AssistantLanguage,
  {
    links: {
      dayDetails: string;
      scheduleAndPlaces: string;
      detailsAndMaps: string;
      nearbyBnb: string;
      enterCode: string;
      contacts: string;
      coupleContacts: string;
      confirmRsvp: string;
      openBnb: string;
      openMaps: string;
      mapsChurch: string;
      mapsTenuta: string;
      goToRsvp: string;
      goToGift: string;
      openAlbum: string;
      goToGallery: string;
      openTableau: string;
    };
    waPrefill: (nome: string, senderNote: string) => string;
    greeting: (greetingName: string) => string;
    thanks: (greetingName: string) => string;
    fallback: string;
    bnb: {
      noCode: string;
      noBnbIncluded: (greetingName: string, code: string) => string;
      unassigned: (greetingName: string) => string;
      assignedHeader: (greetingName: string, bnbName: string) => string;
      assignedAddress: (address: string, city: string) => string;
      assignedHours: (checkIn: string, checkOut: string) => string;
      toConfirm: string;
      assignedPhone: (phone: string) => string;
      assignedNotes: (notes: string) => string;
      assignedFooter: string;
    };
    arrival: string;
    schedule: (dateText: string) => string;
    rsvp: (deadline: string, code?: string) => string;
    gift: string;
    photos: string;
    tableau: string;
    contacts: string;
    dressCode: {
      baseTips: string;
      liveHeader: (cond: string, minT: number, maxT: number, rain: number) => string;
      warm: string;
      cool: string;
      mild: string;
      rain: string;
      seasonalFallback: string;
    };
    weather: {
      weddingDayTag: string;
      rainLabel: (pct: number) => string;
      liveWeddingHeader: string;
      liveNowHeader: string;
      liveNowLine: (cond: string, temp: number, wind: number) => string;
      tooFarIntro: string;
      seasonalSummary: string;
      todayLine: (cond: string, temp: number, minT: number, maxT: number) => string;
      errorFallback: string;
    };
  }
> = {
  it: {
    links: {
      dayDetails: 'Dettagli e luoghi',
      scheduleAndPlaces: 'Orari e luoghi',
      detailsAndMaps: 'Dettagli e mappe',
      nearbyBnb: 'Cerca B&B vicino alla Chiesa',
      enterCode: 'Inserisci codice invito',
      contacts: 'Vai ai Contatti',
      coupleContacts: 'Contatti sposi',
      confirmRsvp: 'Conferma la presenza',
      openBnb: 'Apri sezione B&B',
      openMaps: 'Apri su Google Maps',
      mapsChurch: 'Maps: Chiesa San Domenico',
      mapsTenuta: 'Maps: Tenuta Balzano',
      goToRsvp: 'Vai all’RSVP',
      goToGift: 'Vai alla pagina Regalo',
      openAlbum: 'Apri Cartella Google Drive',
      goToGallery: 'Vai alla Galleria',
      openTableau: 'Apri Tableau Mariage',
    },
    waPrefill: (nome, senderNote) =>
      `Ciao ${nome}, ti scrivo dal sito del matrimonio${senderNote} per un’informazione!`,
    greeting: (greetingName) =>
      `Ciao${greetingName}! Sono l’assistente del matrimonio di Giovanni & Alma (9 Maggio 2027). Chiedimi come arrivare a Lamezia Terme, il meteo, come vestirsi, gli orari, informazioni sul tuo B&B o come confermare la presenza.`,
    thanks: (greetingName) =>
      `Grazie a te${greetingName}! Se posso esserti utile ancora, scrivimi pure quando vuoi. Ci vediamo il 9 maggio!`,
    fallback:
      'Non sono sicuro di aver capito bene la richiesta, ma posso aiutarti subito su: vestiti e dress code in base al meteo, meteo (anche giorni prima e dopo), come arrivare a Lamezia Terme e Maida, orari del 9 maggio, B&B, RSVP, regalo, album foto o tavoli.\nSe preferisci parlare direttamente con noi, chiama o scrivi su WhatsApp qui sotto!',
    bnb: {
      noCode:
        'Ti consigliamo di cercare un B&B nel centro storico di Nicastro (Lamezia Terme), nei pressi della Chiesa di San Domenico (Corso Numistrano / Piazza Ardito), così sarai vicinissimo alla cerimonia e potrai raggiungere Tenuta Balzano a Maida in circa 15 minuti.\n\nSe hai ricevuto un codice d’invito personale con ospitalità inclusa, inseriscilo per verificare la tua assegnazione!',
      noBnbIncluded: (greetingName, code) =>
        `Ciao${greetingName}, per il codice ${code} non è previsto un B&B incluso, ma ti consigliamo volentieri di cercare una struttura nel centro storico di Nicastro (Lamezia Terme), vicino alla Chiesa di San Domenico (Corso Numistrano / Piazza Ardito): sarai comodo per la cerimonia e a circa 15 minuti da Tenuta Balzano a Maida. Per consigli personalizzati scrivici pure!`,
      unassigned: (greetingName) =>
        `Ciao${greetingName}! Per il vostro invito il B&B per la notte del matrimonio (9 → 10 maggio) è incluso, ma deve ancora essere assegnato. Non appena confermerete la partecipazione ti assegneremo la struttura e qui (e nella pagina B&B) troverai nome, indirizzo, orari e Google Maps.`,
      assignedHeader: (greetingName, bnbName) =>
        `Ciao${greetingName}! Il vostro B&B assegnato è ${bnbName}.`,
      assignedAddress: (address, city) => `Indirizzo: ${address}, ${city}.`,
      assignedHours: (checkIn, checkOut) => `Orari: check-in ${checkIn} · check-out ${checkOut}.`,
      toConfirm: 'da confermare',
      assignedPhone: (phone) => `Telefono struttura: ${phone}.`,
      assignedNotes: (notes) => `Note: ${notes}`,
      assignedFooter:
        'La notte del 9 maggio è offerta da noi; eventuali notti extra possono essere concordate direttamente con la struttura.',
    },
    arrival:
      'Per arrivare comodamente il 9 maggio:\n• In aereo: Aeroporto Internazionale di Lamezia Terme (SUF), a circa 15–20 minuti dal centro e da Tenuta Balzano.\n• In treno: Stazione di Lamezia Terme Centrale (collegamenti Frecciarossa/Intercity).\n• In auto: Autostrada A2 del Mediterraneo, uscita Lamezia Terme per la Chiesa di San Domenico (Nicastro) e uscita Maida/Lamezia per Tenuta Balzano (Contrada Balzano, Maida).',
    schedule: (dateText) =>
      `Vi aspettiamo domenica ${dateText}:\n• 15:45 – Accoglienza in Chiesa di San Domenico (Nicastro, Lamezia Terme)\n• 16:00 – Celebrazione del matrimonio\n• 18:00 – Aperitivo nei giardini di Tenuta Balzano (Maida)\n• 19:30 – Cena in Sala Cristal\n• 22:30 – Taglio della torta\n• 23:00 – Musica e brindisi`,
    rsvp: (deadline, code) =>
      `Puoi confermare la presenza entro il ${deadline} dalla pagina RSVP, indicando numero di partecipanti, bambini, eventuali allergie o intolleranze e preferenze di menu.${code ? ` Il tuo invito (${code}) precompila già i tuoi dati!` : ''}`,
    gift:
      'La vostra presenza è il regalo più bello. Se desiderate contribuire al nostro viaggio di nozze, trovate tutti i dettagli e l’IBAN nella pagina Regalo.',
    photos:
      'Potete caricare foto e video gratuitamente nella nostra cartella condivisa su Google Drive e rivedere gli scatti direttamente nella Galleria del sito.',
    tableau:
      'Il Tableau Mariage è ispirato a “Echi di Magna Grecia”, con tavoli dedicati alle polis e agli agrumi di Calabria (Locri, Sibari, Crotone, Reggio Calabria, La Zagara, Bergamotto, Cedro e Ulivo).',
    contacts:
      'Certo! Puoi chiamarci direttamente oppure aprirci una chat su WhatsApp con un tocco qui sotto:',
    dressCode: {
      baseTips:
        'Stile consigliato: abito elegante da cerimonia (evitando il bianco e l’avorio, riservati alla sposa). Per le signore, considerando il sagrato in pietra del centro storico di Nicastro e il giardino di Tenuta Balzano, consigliamo tacchi comodi o un tacco medio/largo. Palette del matrimonio: Blu Ceramica, Verde Ulivo e Oro (solo come ispirazione, sentitevi liberi!).',
      liveHeader: (cond, minT, maxT, rain) =>
        `In base alle previsioni reali per il 9 maggio (${cond}, ${minT}°–${maxT}°C, pioggia ${rain}%):`,
      warm: '• Temperature calde: preferite tessuti leggeri e traspiranti (seta, chiffon, misto lino elegante) e colori chiari o luminosi.',
      cool: '• Clima freschino: consigliati abito lungo o completo strutturato, con giacca, cappotto leggero o stola per la sera a Maida.',
      mild: '• Clima mite primaverile: perfetto un abito elegante con una giacca leggera, blazer o pashmina per la cena e il taglio della torta sotto gli ulivi.',
      rain: '• Probabile pioggia: meglio un ombrello elegante, scarpe chiuse o comode e orli non troppo lunghi.',
      seasonalFallback:
        'Per il 9 maggio a Lamezia Terme e Maida il clima tipico è mite e primaverile (media 14°–22°C, spesso soleggiato con aria più fresca la sera).\n• Pomeriggio (Chiesa ore 16:00): abiti eleganti in tessuti medi o leggeri.\n• Sera (Tenuta Balzano): portate una giacca leggera, uno scialle o una stola per il giardino e il taglio della torta.\n• I consigli su misura legati al meteo reale si aggiorneranno automaticamente da fine aprile 2027!',
    },
    weather: {
      weddingDayTag: ' · Giorno del matrimonio',
      rainLabel: (pct) => `, pioggia ${pct}%`,
      liveWeddingHeader: 'Previsioni reali aggiornate per Lamezia Terme e Maida (zona matrimonio):',
      liveNowHeader: 'Meteo reale in tempo reale a Lamezia Terme e Maida:',
      liveNowLine: (cond, temp, wind) => `• Adesso: ${cond}, ${temp}°C (vento ${wind} km/h)`,
      tooFarIntro:
        'Le previsioni meteo reali e affidabili per il 9 maggio 2027 (e per i giorni prima e dopo: 7–11 maggio) saranno disponibili automaticamente circa 16 giorni prima della data (da fine aprile 2027).',
      seasonalSummary:
        'In generale, a inizio maggio a Lamezia Terme e Maida il clima è mite e primaverile (in media 14°–22°C, spesso soleggiato con brezza fresca la sera — consigliamo un coprispalle per i giardini di Tenuta Balzano).',
      todayLine: (cond, temp, minT, maxT) =>
        `Meteo reale di oggi a Lamezia Terme: ${cond}, ${temp}°C (min ${minT}° / max ${maxT}°C).`,
      errorFallback:
        'Al momento non riesco a collegarmi al servizio meteo in tempo reale. Le previsioni reali per il 9 maggio 2027 (e i giorni prima e dopo) saranno consultabili da fine aprile 2027; a inizio maggio in zona Lamezia Terme/Maida la media è di 14°–22°C con serate fresche.',
    },
  },

  en: {
    links: {
      dayDetails: 'Details & venues',
      scheduleAndPlaces: 'Schedule & venues',
      detailsAndMaps: 'Details & maps',
      nearbyBnb: 'Find B&Bs near the Church',
      enterCode: 'Enter invite code',
      contacts: 'Go to Contacts',
      coupleContacts: 'Couple contacts',
      confirmRsvp: 'Confirm attendance',
      openBnb: 'Open B&B section',
      openMaps: 'Open in Google Maps',
      mapsChurch: 'Maps: San Domenico Church',
      mapsTenuta: 'Maps: Tenuta Balzano',
      goToRsvp: 'Go to RSVP',
      goToGift: 'Go to Gift page',
      openAlbum: 'Open Google Drive Folder',
      goToGallery: 'Go to Gallery',
      openTableau: 'Open Seating Chart',
    },
    waPrefill: (nome, senderNote) =>
      `Hi ${nome}, I am writing from the wedding website${senderNote} for some information!`,
    greeting: (greetingName) =>
      `Hello${greetingName}! I am the assistant for Giovanni & Alma’s wedding (9 May 2027). Ask me how to get to Lamezia Terme, the weather, what to wear, the schedule, your B&B, or how to RSVP.`,
    thanks: (greetingName) =>
      `Thank you${greetingName}! If I can help you with anything else, feel free to write again anytime. See you on 9 May!`,
    fallback:
      'I am not sure I understood your question, but I can help you right away with: outfits and dress code based on the weather, live weather (including days before and after), how to get to Lamezia Terme and Maida, the 9 May schedule, B&B details, RSVP, gift info, photo album, or seating tables.\nIf you prefer to speak with us directly, call or message us on WhatsApp below!',
    bnb: {
      noCode:
        'We recommend looking for a B&B in the historic center of Nicastro (Lamezia Terme), near the Church of San Domenico (Corso Numistrano / Piazza Ardito), so you will be very close to the ceremony and about 15 minutes from Tenuta Balzano in Maida.\n\nIf you received a personal invitation code with accommodation included, enter it to check your assigned B&B!',
      noBnbIncluded: (greetingName, code) =>
        `Hi${greetingName}, accommodation is not included with code ${code}, but we warmly recommend looking for a B&B in the historic center of Nicastro (Lamezia Terme), near the Church of San Domenico (Corso Numistrano / Piazza Ardito): it is convenient for the ceremony and about 15 minutes from Tenuta Balzano in Maida. Feel free to message us for personal tips!`,
      unassigned: (greetingName) =>
        `Hi${greetingName}! A B&B for the wedding night (9 → 10 May) is included with your invitation, but it has not been assigned yet. As soon as you confirm your attendance we will assign the property, and here (as well as on the B&B page) you will find its name, address, check-in times, and Google Maps link.`,
      assignedHeader: (greetingName, bnbName) =>
        `Hi${greetingName}! Your assigned B&B is ${bnbName}.`,
      assignedAddress: (address, city) => `Address: ${address}, ${city}.`,
      assignedHours: (checkIn, checkOut) => `Times: check-in ${checkIn} · check-out ${checkOut}.`,
      toConfirm: 'to be confirmed',
      assignedPhone: (phone) => `Property phone: ${phone}.`,
      assignedNotes: (notes) => `Notes: ${notes}`,
      assignedFooter:
        'The night of 9 May is offered by us; any extra nights can be arranged directly with the property.',
    },
    arrival:
      'How to arrive comfortably on 9 May:\n• By plane: Lamezia Terme International Airport (SUF), about 15–20 minutes from the city center and Tenuta Balzano.\n• By train: Lamezia Terme Centrale station (Frecciarossa / Intercity connections).\n• By car: A2 Autostrada del Mediterraneo — Lamezia Terme exit for San Domenico Church (Nicastro) and Maida/Lamezia exit for Tenuta Balzano (Contrada Balzano, Maida).',
    schedule: (dateText) =>
      `We look forward to welcoming you on Sunday, ${dateText}:\n• 15:45 – Welcome at San Domenico Church (Nicastro, Lamezia Terme)\n• 16:00 – Wedding ceremony\n• 18:00 – Aperitivo in the gardens of Tenuta Balzano (Maida)\n• 19:30 – Dinner in Sala Cristal\n• 22:30 – Cake cutting\n• 23:00 – Music and toast`,
    rsvp: (deadline, code) =>
      `You can confirm your attendance by ${deadline} on the RSVP page, indicating the number of guests, children, any allergies or intolerances, and menu preferences.${code ? ` Your code (${code}) already pre-fills your details!` : ''}`,
    gift:
      'Your presence is the greatest gift. If you wish to contribute to our honeymoon, you will find all the details and IBAN on the Gift page.',
    photos:
      'You can upload photos and videos for free to our shared Google Drive folder and browse them directly in the website Gallery.',
    tableau:
      'Our seating chart is inspired by “Echi di Magna Grecia”, with tables named after historic Magna Grecia cities and Calabrian citrus (Locri, Sibari, Crotone, Reggio Calabria, La Zagara, Bergamotto, Cedro, and Ulivo).',
    contacts: 'Of course! You can call us directly or open a WhatsApp chat with one tap below:',
    dressCode: {
      baseTips:
        'Suggested style: formal/elegant wedding attire (please avoid white and ivory, reserved for the bride). For ladies, given the stone square in Nicastro’s historic center and the garden at Tenuta Balzano, we recommend comfortable heels or block/medium heels. Wedding palette: Ceramic Blue, Olive Green, and Gold (just for inspiration — feel free to wear what you love!).',
      liveHeader: (cond, minT, maxT, rain) =>
        `Based on the live forecast for 9 May (${cond}, ${minT}°–${maxT}°C, rain ${rain}%):`,
      warm: '• Warm temperatures: choose light, breathable fabrics (silk, chiffon, refined linen blend) and bright or light shades.',
      cool: '• Cool weather: a long gown or structured suit with a jacket, light coat, or shawl is ideal for the evening in Maida.',
      mild: '• Mild spring weather: an elegant outfit with a light jacket, blazer, or pashmina for dinner and the cake cutting under the olive trees.',
      rain: '• Chance of rain: consider a chic umbrella, closed or comfortable shoes, and slightly shorter hems.',
      seasonalFallback:
        'In early May, Lamezia Terme and Maida typically enjoy mild spring weather (around 14°–22°C, often sunny with a cooler evening breeze).\n• Afternoon (Church at 16:00): elegant outfits in light or medium fabrics.\n• Evening (Tenuta Balzano): bring a light jacket, shawl, or wrap for the garden and cake cutting.\n• Live weather-tailored outfit tips will automatically update from late April 2027!',
    },
    weather: {
      weddingDayTag: ' · Wedding day',
      rainLabel: (pct) => `, rain ${pct}%`,
      liveWeddingHeader: 'Live updated forecast for Lamezia Terme & Maida (wedding area):',
      liveNowHeader: 'Real-time weather in Lamezia Terme & Maida:',
      liveNowLine: (cond, temp, wind) => `• Right now: ${cond}, ${temp}°C (wind ${wind} km/h)`,
      tooFarIntro:
        'Reliable live weather forecasts for 9 May 2027 (and the days before and after: 7–11 May) become available automatically about 16 days ahead (from late April 2027).',
      seasonalSummary:
        'Typically, early May in Lamezia Terme and Maida is mild and spring-like (around 14°–22°C, often sunny with a cool evening breeze — we recommend a wrap for the gardens at Tenuta Balzano).',
      todayLine: (cond, temp, minT, maxT) =>
        `Today’s live weather in Lamezia Terme: ${cond}, ${temp}°C (min ${minT}° / max ${maxT}°C).`,
      errorFallback:
        'I cannot reach the live weather service right now. Real forecasts for 9 May 2027 (and nearby days) will be available from late April 2027; early May in Lamezia Terme/Maida averages 14°–22°C with cool evenings.',
    },
  },

  es: {
    links: {
      dayDetails: 'Detalles y lugares',
      scheduleAndPlaces: 'Horarios y lugares',
      detailsAndMaps: 'Detalles y mapas',
      nearbyBnb: 'Buscar B&B cerca de la Iglesia',
      enterCode: 'Introducir código de invitación',
      contacts: 'Ir a Contactos',
      coupleContacts: 'Contactos de los novios',
      confirmRsvp: 'Confirmar asistencia',
      openBnb: 'Abrir sección B&B',
      openMaps: 'Abrir en Google Maps',
      mapsChurch: 'Maps: Iglesia San Domenico',
      mapsTenuta: 'Maps: Tenuta Balzano',
      goToRsvp: 'Ir al RSVP',
      goToGift: 'Ir a la página Regalo',
      openAlbum: 'Abrir carpeta Google Drive',
      goToGallery: 'Ir a la Galería',
      openTableau: 'Abrir distribución de mesas',
    },
    waPrefill: (nome, senderNote) =>
      `Hola ${nome}, te escribo desde la web de la boda${senderNote} para una consulta.`,
    greeting: (greetingName) =>
      `¡Hola${greetingName}! Soy el asistente de la boda de Giovanni y Alma (9 de mayo de 2027). Pregúntame cómo llegar a Lamezia Terme, el tiempo, cómo vestirte, los horarios, tu B&B o cómo confirmar tu asistencia.`,
    thanks: (greetingName) =>
      `¡Gracias a ti${greetingName}! Si puedo ayudarte con algo más, escríbeme cuando quieras. ¡Nos vemos el 9 de mayo!`,
    fallback:
      'No estoy seguro de haber entendido bien tu mensaje, pero puedo ayudarte enseguida con: ropa y código de vestimenta según el tiempo, previsión del tiempo (también días antes y después), cómo llegar a Lamezia Terme y Maida, horarios del 9 de mayo, B&B, RSVP, regalo, álbum de fotos o mesas.\nSi prefieres hablar directamente con nosotros, llámanos o escríbenos por WhatsApp aquí abajo.',
    bnb: {
      noCode:
        'Te recomendamos buscar un B&B en el casco antiguo de Nicastro (Lamezia Terme), cerca de la Iglesia de San Domenico (Corso Numistrano / Piazza Ardito), así estarás muy cerca de la ceremonia y a unos 15 minutos de Tenuta Balzano en Maida.\n\nSi recibiste un código personal de invitación con alojamiento incluido, introdúcelo para comprobar tu asignación.',
      noBnbIncluded: (greetingName, code) =>
        `Hola${greetingName}, con el código ${code} no hay un B&B incluido, pero te recomendamos buscar un alojamiento en el centro histórico de Nicastro (Lamezia Terme), cerca de la Iglesia de San Domenico (Corso Numistrano / Piazza Ardito): estarás muy cómodo para la ceremonia y a unos 15 minutos de Tenuta Balzano en Maida. ¡Escríbenos si quieres consejos personalizados!`,
      unassigned: (greetingName) =>
        `¡Hola${greetingName}! Tu invitación incluye B&B para la noche de la boda (9 → 10 de mayo), pero todavía no ha sido asignado. En cuanto confirméis la asistencia os asignaremos el alojamiento y aquí (y en la página B&B) veréis el nombre, la dirección, los horarios y Google Maps.`,
      assignedHeader: (greetingName, bnbName) =>
        `¡Hola${greetingName}! Tu B&B asignado es ${bnbName}.`,
      assignedAddress: (address, city) => `Dirección: ${address}, ${city}.`,
      assignedHours: (checkIn, checkOut) => `Horarios: check-in ${checkIn} · check-out ${checkOut}.`,
      toConfirm: 'por confirmar',
      assignedPhone: (phone) => `Teléfono del alojamiento: ${phone}.`,
      assignedNotes: (notes) => `Notas: ${notes}`,
      assignedFooter:
        'La noche del 9 de mayo corre por nuestra cuenta; cualquier noche adicional se puede acordar directamente con el alojamiento.',
    },
    arrival:
      'Cómo llegar cómodamente el 9 de mayo:\n• En avión: Aeropuerto Internacional de Lamezia Terme (SUF), a unos 15–20 minutos del centro y de Tenuta Balzano.\n• En tren: Estación Lamezia Terme Centrale (conexiones Frecciarossa / Intercity).\n• En coche: Autopista A2 del Mediterraneo, salida Lamezia Terme para la Iglesia de San Domenico (Nicastro) y salida Maida/Lamezia para Tenuta Balzano (Contrada Balzano, Maida).',
    schedule: (dateText) =>
      `Os esperamos el domingo ${dateText}:\n• 15:45 – Bienvenida en la Iglesia de San Domenico (Nicastro, Lamezia Terme)\n• 16:00 – Ceremonia de la boda\n• 18:00 – Aperitivo en los jardines de Tenuta Balzano (Maida)\n• 19:30 – Cena en la Sala Cristal\n• 22:30 – Corte de la tarta\n• 23:00 – Música y brindis`,
    rsvp: (deadline, code) =>
      `Puedes confirmar tu asistencia antes del ${deadline} desde la página RSVP, indicando el número de invitados, niños, alergias o intolerancias y preferencias de menú.${code ? ` ¡Tu código (${code}) ya rellena tus datos automáticamente!` : ''}`,
    gift:
      'Vuestra presencia es el mejor regalo. Si deseáis contribuir a nuestra luna de miel, encontraréis todos los detalles y el IBAN en la página Regalo.',
    photos:
      'Podéis subir fotos y vídeos gratis a nuestra carpeta compartida en Google Drive y verlos directamente en la Galería de la web.',
    tableau:
      'La distribución de mesas está inspirada en “Echi di Magna Grecia”, con mesas dedicadas a las ciudades históricas y cítricos de Calabria (Locri, Sibari, Crotone, Reggio Calabria, La Zagara, Bergamotto, Cedro y Ulivo).',
    contacts:
      '¡Claro! Puedes llamarnos directamente o abrir un chat de WhatsApp con un toque aquí abajo:',
    dressCode: {
      baseTips:
        'Estilo recomendado: traje o vestido elegante de ceremonia (evitando el blanco y el marfil, reservados para la novia). Para las mujeres, teniendo en cuenta el atrio de piedra del centro histórico de Nicastro y el jardín de Tenuta Balzano, recomendamos tacones cómodos o tacón medio/ancho. Paleta de la boda: Azul Cerámica, Verde Oliva y Oro (solo como inspiración).',
      liveHeader: (cond, minT, maxT, rain) =>
        `Según la previsión real para el 9 de mayo (${cond}, ${minT}°–${maxT}°C, lluvia ${rain}%):`,
      warm: '• Temperaturas cálidas: mejor tejidos ligeros y transpirables (seda, gasa, lino fino) y colores claros o luminosos.',
      cool: '• Tiempo fresco: recomendamos vestido largo o traje estructurado con chaqueta, abrigo ligero o chal para la noche en Maida.',
      mild: '• Clima primaveral suave: perfecto un conjunto elegante con chaqueta ligera, blazer o pashmina para la cena y el corte de la tarta bajo los olivos.',
      rain: '• Probabilidad de lluvia: conviene llevar un paraguas elegante, calzado cerrado o cómodo y bajos no demasiado largos.',
      seasonalFallback:
        'A principios de mayo en Lamezia Terme y Maida el clima suele ser suave y primaveral (14°–22°C de media, con sol y brisa fresca por la noche).\n• Tarde (Iglesia 16:00): ropa elegante de tejidos medios o ligeros.\n• Noche (Tenuta Balzano): llevad chaqueta ligera, chal o estola para el jardín y el corte de la tarta.\n• ¡Los consejos adaptados al tiempo real se actualizarán automáticamente desde finales de abril de 2027!',
    },
    weather: {
      weddingDayTag: ' · Día de la boda',
      rainLabel: (pct) => `, lluvia ${pct}%`,
      liveWeddingHeader: 'Previsión real actualizada para Lamezia Terme y Maida (zona de la boda):',
      liveNowHeader: 'Tiempo real ahora mismo en Lamezia Terme y Maida:',
      liveNowLine: (cond, temp, wind) => `• Ahora: ${cond}, ${temp}°C (viento ${wind} km/h)`,
      tooFarIntro:
        'Las previsiones reales y fiables para el 9 de mayo de 2027 (y para los días anteriores y posteriores: 7–11 de mayo) estarán disponibles automáticamente unos 16 días antes (desde finales de abril de 2027).',
      seasonalSummary:
        'En general, a principios de mayo en Lamezia Terme y Maida el clima es suave y primaveral (entre 14° y 22°C, con sol y brisa fresca al anochecer — recomendamos una prenda ligera para los jardines de Tenuta Balzano).',
      todayLine: (cond, temp, minT, maxT) =>
        `Tiempo real de hoy en Lamezia Terme: ${cond}, ${temp}°C (mín ${minT}° / máx ${maxT}°C).`,
      errorFallback:
        'Ahora mismo no puedo conectarme al servicio meteorológico en tiempo real. La previsión real para el 9 de mayo de 2027 estará disponible desde finales de abril de 2027; a principios de mayo en la zona la media es de 14°–22°C con noches frescas.',
    },
  },
};

// Descrizioni meteo WMO localizzate in IT / EN / ES
const WMO_LABELS: Record<
  AssistantLanguage,
  {
    clear: string;
    mostlyClear: string;
    partlyCloudy: string;
    cloudy: string;
    fog: string;
    drizzle: string;
    rain: string;
    freezingRain: string;
    snow: string;
    showers: string;
    storm: string;
    variable: string;
  }
> = {
  it: {
    clear: 'Cielo sereno',
    mostlyClear: 'Prevalentemente sereno',
    partlyCloudy: 'Parzialmente nuvoloso',
    cloudy: 'Nuvoloso',
    fog: 'Foschia o nebbia',
    drizzle: 'Pioviggine',
    rain: 'Pioggia',
    freezingRain: 'Pioggia fredda',
    snow: 'Neve',
    showers: 'Rovesci sparsi',
    storm: 'Possibili temporali',
    variable: 'Variabile',
  },
  en: {
    clear: 'Clear sky',
    mostlyClear: 'Mostly clear',
    partlyCloudy: 'Partly cloudy',
    cloudy: 'Cloudy',
    fog: 'Mist or fog',
    drizzle: 'Drizzle',
    rain: 'Rain',
    freezingRain: 'Freezing rain',
    snow: 'Snow',
    showers: 'Scattered showers',
    storm: 'Possible thunderstorms',
    variable: 'Variable',
  },
  es: {
    clear: 'Cielo despejado',
    mostlyClear: 'Mayormente despejado',
    partlyCloudy: 'Parcialmente nublado',
    cloudy: 'Nublado',
    fog: 'Niebla o bruma',
    drizzle: 'Llovizna',
    rain: 'Lluvia',
    freezingRain: 'Lluvia helada',
    snow: 'Nieve',
    showers: 'Chubascos dispersos',
    storm: 'Posibles tormentas',
    variable: 'Variable',
  },
};

// Parole chiave multilingue per riconoscere la domanda dell'invitato
const INTENT_KEYWORDS = {
  greeting: [
    'ciao', 'salve', 'buongiorno', 'buonasera', 'hey',
    'hello', 'hi', 'good morning', 'good evening',
    'hola', 'buenos dias', 'buenas tardes', 'buenas noches',
  ],
  thanks: [
    // IT
    'grazie', 'mille grazie', 'ti ringrazio', 'perfetto', 'tutto chiaro', 'arrivederci',
    'a presto', 'alla prossima', 'buona giornata', 'buona serata', 'basta cosi',
    'nient altro', 'non ho altre domande', 'gentilissim', 'sei stato utile', 'utilissimo',
    // EN
    'thanks', 'thank you', 'thx', 'appreciate', 'perfect', 'all clear', 'bye',
    'goodbye', 'see you', 'have a nice day', 'thats all', 'nothing else', 'helpful',
    // ES
    'gracias', 'muchas gracias', 'te lo agradezco', 'perfecto', 'todo claro',
    'adios', 'hasta luego', 'hasta pronto', 'buen dia', 'eso es todo', 'nada mas',
  ],
  dressCode: [
    // IT
    'vestit', 'vestir', 'abbigliament', 'dress code', 'dresscode', 'indoss', 'look',
    'elegan', 'scarp', 'tacch', 'cravatt', 'abito', 'giacc', 'coprispall', 'stola',
    'sciall', 'color', 'come mi vest', 'cosa metto', 'cosa indoss', 'outfit',
    // EN
    'wear', 'dress', 'clothes', 'clothing', 'attire', 'shoes', 'heels', 'suit',
    'jacket', 'shawl', 'formal', 'what to wear', 'should i wear', 'colors',
    // ES
    'vestirse', 'vestirme', 'ropa', 'traje', 'zapatos', 'tacones', 'chaqueta',
    'chal', 'estola', 'colores', 'que me pongo', 'como vestir', 'elegante', 'vestimenta',
  ],
  weather: [
    // IT
    'meteo', 'tempo', 'piogg', 'piove', 'sole', 'caldo', 'fredd', 'temperatur',
    'prevision', 'clima', 'ombrell', 'vento', 'gradi', 'nuvol',
    'giorno prima', 'giorno dopo', 'oggi', 'domani',
    // EN
    'weather', 'rain', 'sunny', 'sun', 'warm', 'hot', 'cold', 'cool',
    'temperature', 'forecast', 'umbrella', 'wind', 'cloudy', 'degrees',
    'today', 'tomorrow', 'day before', 'day after',
    // ES
    'tiempo', 'lluvia', 'llueve', 'sol', 'soleado', 'calor', 'frio', 'temperatura',
    'prevision', 'pronostico', 'paraguas', 'viento', 'grados', 'nublado',
    'hoy', 'manana', 'dia antes', 'dia despues',
  ],
  bnb: [
    // IT / shared
    'b&b', 'bnb', 'bb', 'bed', 'dormir', 'allogg', 'hotel', 'stanz', 'camer',
    'pernot', 'notte', 'check in', 'checkin', 'check out', 'checkout', 'struttur',
    'dove dorm', 'dove si trova il b', 'raggiung il b',
    // EN
    'stay', 'sleep', 'room', 'accommodation', 'lodging', 'night', 'where is my b',
    'where to stay', 'assigned',
    // ES
    'dormir', 'alojamiento', 'habitacion', 'hospedaje', 'noche', 'donde esta mi b',
    'donde dormir', 'donde quedarme', 'asignado',
  ],
  arrival: [
    // IT
    'arriv', 'lamezia', 'aeroport', 'aereo', 'treno', 'stazion', 'macchin', 'auto',
    'autostrad', 'strada', 'raggiung', 'direzion', 'mappa', 'parchegg', 'indicazion',
    'maida', 'come ci arriv', 'distanz', 'viagg',
    // EN
    'arrive', 'get there', 'get to', 'reach', 'airport', 'plane', 'flight', 'train',
    'station', 'car', 'drive', 'highway', 'road', 'directions', 'parking', 'distance',
    'travel', 'map',
    // ES
    'llegar', 'llego', 'aeropuerto', 'avion', 'vuelo', 'tren', 'estacion', 'coche',
    'auto', 'carretera', 'autopista', 'direcciones', 'aparcamiento', 'estacionamiento',
    'distancia', 'mapa', 'como voy', 'como llegar',
  ],
  schedule: [
    // IT
    'orari', 'ora ', 'quando', 'program', 'cerimoni', 'chies', 'san domenico',
    'riceviment', 'tenuta', 'balzano', 'cena', 'torta', 'music', 'data', 'maggio',
    'inizia', 'finisc',
    // EN
    'schedule', 'time', 'times', 'when', 'program', 'ceremony', 'church',
    'reception', 'dinner', 'cake', 'music', 'date', 'may', 'start', 'starts', 'end',
    // ES
    'horario', 'horarios', 'hora', 'cuando', 'programa', 'ceremonia', 'iglesia',
    'recepcion', 'cena', 'tarta', 'pastel', 'musica', 'fecha', 'mayo', 'empieza', 'termina',
  ],
  rsvp: [
    // IT
    'rsvp', 'conferm', 'presenz', 'partecip', 'allergi', 'celiac', 'glutin',
    'vegetar', 'vegan', 'menu', 'bambin', 'scadenz', 'entro', 'rispond',
    // EN
    'confirm', 'attendance', 'attend', 'rsvp', 'allergy', 'allergies', 'gluten',
    'celiac', 'vegetarian', 'vegan', 'kids', 'children', 'deadline', 'dietary',
    // ES
    'confirmar', 'asistencia', 'asistir', 'alergia', 'alergias', 'celiaco', 'gluten',
    'vegetariano', 'vegano', 'ninos', 'fecha limite', 'plazo', 'responder',
  ],
  gift: [
    // IT
    'regal', 'iban', 'bonific', 'busta', 'nozz', 'lista', 'viaggio di nozze', 'contribu',
    // EN
    'gift', 'present', 'bank', 'transfer', 'honeymoon', 'registry', 'contribute', 'iban',
    // ES
    'regalo', 'transferencia', 'cuenta', 'sobre', 'boda', 'luna de miel', 'contribuir',
  ],
  photos: [
    // IT
    'foto', 'galleri', 'album', 'google foto', 'drive', 'caric', 'immagin', 'scatt',
    // EN
    'photo', 'photos', 'picture', 'pictures', 'gallery', 'upload', 'google photos', 'images',
    // ES
    'fotos', 'galeria', 'subir', 'google fotos', 'imagenes', 'recuerdos',
  ],
  tableau: [
    // IT
    'tavol', 'tableau', 'posto', 'sedut', 'sedere', 'assegnat',
    // EN
    'table', 'tables', 'seat', 'seating', 'where do i sit', 'chart',
    // ES
    'mesa', 'mesas', 'asiento', 'sentarme', 'donde me siento', 'distribucion',
  ],
  contacts: [
    // IT
    'contatt', 'telefon', 'numero', 'email', 'mail', 'chiam', 'giovanni', 'alma',
    'whatsapp', 'parlar', 'qualcun', 'sposi', 'umano', 'persona', 'chat', 'scriv',
    'sentir', 'aiut', 'rubrica',
    // EN
    'contact', 'phone', 'number', 'call', 'talk', 'speak', 'someone', 'couple',
    'bride', 'groom', 'human', 'person', 'help', 'reach out', 'message',
    // ES
    'contacto', 'contactar', 'telefono', 'numero', 'llamar', 'hablar', 'alguien',
    'novios', 'novia', 'novio', 'humano', 'persona', 'ayuda', 'escribir', 'vosotros',
  ],
};

// Rileva automaticamente se l'invitato sta scrivendo in italiano, inglese o spagnolo
export function detectLanguage(
  rawText: string,
  fallbackLang: AssistantLanguage = 'it'
): AssistantLanguage {
  const lower = rawText.toLowerCase();
  const normalized = normalizeQuery(rawText);
  const words = normalized.split(' ').filter(Boolean);
  const wordSet = new Set(words);

  const scores: Record<AssistantLanguage, number> = { it: 0, en: 0, es: 0 };

  // Segnali caratteristici forti sui caratteri originali (prima di rimuovere gli accenti)
  if (/[¿¡ñ]/.test(lower)) scores.es += 5;
  if (
    /(?<![\p{L}\p{N}])(dónde|cómo|cuándo|qué|está|están|mañana|habitación|estación|español|quién|cuál|también|número|teléfono)(?![\p{L}\p{N}])/u.test(
      lower
    )
  ) {
    scores.es += 4;
  }
  if (
    /(?<![\p{L}\p{N}])(città|può|però|già|perché|più|sarà|sì|qual è|c’è|c'è|d’invito|d'invito|così|cos’è|cos'è|dov’è|dov'è)(?![\p{L}\p{N}])/u.test(
      lower
    )
  ) {
    scores.it += 4;
  }

  // Stopword e parole tipiche distinte per lingua (confronto per parola intera)
  const uniqueTokens: Record<AssistantLanguage, string[]> = {
    en: [
      'the', 'is', 'are', 'was', 'will', 'would', 'should', 'could', 'can', 'do', 'does',
      'what', 'where', 'when', 'how', 'which', 'who', 'why', 'near', 'about', 'from',
      'with', 'for', 'and', 'my', 'our', 'your', 'you', 'me', 'us', 'this', 'that',
      'have', 'has', 'need', 'want', 'please', 'thanks', 'thank', 'hello', 'hi', 'hey',
      'weather', 'wear', 'dress', 'outfit', 'clothes', 'shoes', 'heels', 'rain', 'warm',
      'cold', 'hot', 'forecast', 'stay', 'room', 'arrive', 'get', 'airport', 'train',
      'car', 'church', 'wedding', 'schedule', 'time', 'times', 'confirm', 'attendance',
      'gift', 'present', 'honeymoon', 'photos', 'pictures', 'table', 'seating', 'contact',
      'phone', 'call', 'talk', 'speak', 'someone', 'tomorrow', 'today', 'before', 'after',
      'may', 'help', 'english', 'bride', 'groom',
    ],
    es: [
      'hola', 'gracias', 'como', 'donde', 'cuando', 'cual', 'cuales', 'quien', 'porque',
      'quiero', 'puedo', 'puedes', 'necesito', 'tengo', 'tiene', 'esta', 'estan', 'estar',
      'voy', 'para', 'sobre', 'los', 'las', 'unos', 'unas', 'del', 'muy', 'bien', 'mas',
      'pero', 'todo', 'todos', 'favor', 'buenos', 'buenas', 'dias', 'tardes', 'noches',
      'llegar', 'llego', 'ropa', 'vestirme', 'vestirse', 'traje', 'zapatos', 'tacones',
      'chaqueta', 'tiempo', 'lluvia', 'llueve', 'calor', 'frio', 'prevision', 'pronostico',
      'alojamiento', 'habitacion', 'hospedaje', 'dormir', 'boda', 'invitacion', 'codigo',
      'confirmar', 'asistencia', 'regalo', 'mesa', 'mesas', 'llamar', 'hablar', 'alguien',
      'novios', 'vosotros', 'nosotros', 'nuestro', 'vuestro', 'manana', 'hoy', 'antes',
      'despues', 'mayo', 'iglesia', 'horario', 'horarios', 'coche', 'avion', 'estacion',
      'aeropuerto', 'paraguas', 'ayuda', 'espanol', 'cerca', 'tarta', 'ninos',
    ],
    it: [
      'ciao', 'salve', 'buongiorno', 'buonasera', 'grazie', 'come', 'dove', 'quando',
      'cosa', 'quale', 'quali', 'chi', 'perche', 'posso', 'vorrei', 'voglio', 'siamo',
      'sono', 'siete', 'sara', 'che', 'per', 'sul', 'sulla', 'dalla', 'della', 'degli',
      'delle', 'il', 'lo', 'gli', 'un', 'uno', 'una', 'mio', 'mia', 'nostro', 'vostro',
      'arrivare', 'arrivo', 'raggiungere', 'aeroporto', 'stazione', 'macchina', 'treno',
      'aereo', 'autostrada', 'parcheggio', 'vestire', 'vestirsi', 'vestirmi', 'vestito',
      'vestiti', 'abbigliamento', 'scarpe', 'tacchi', 'giacca', 'coprispalle', 'meteo',
      'tempo', 'pioggia', 'piove', 'caldo', 'freddo', 'previsioni', 'domani', 'oggi',
      'dopodomani', 'prima', 'dopo', 'dormire', 'alloggio', 'stanza', 'camera', 'struttura',
      'codice', 'invito', 'orari', 'programma', 'cerimonia', 'chiesa', 'ricevimento',
      'cena', 'torta', 'maggio', 'conferma', 'confermare', 'presenza', 'allergie',
      'bambini', 'scadenza', 'regalo', 'bonifico', 'busta', 'nozze', 'viaggio', 'tavolo',
      'posto', 'sedere', 'contatti', 'telefono', 'chiamare', 'parlare', 'qualcuno',
      'sposi', 'scrivere', 'aiuto', 'vicino', 'italiano',
    ],
  };

  for (const lang of ['it', 'en', 'es'] as const) {
    for (const token of uniqueTokens[lang]) {
      if (wordSet.has(token)) {
        // Parole fortemente esclusive ricevono peso maggiore
        if (
          (lang === 'es' && ['hola', 'gracias', 'donde', 'cuando', 'llegar', 'llego', 'ropa', 'lluvia', 'llueve', 'alojamiento', 'habitacion', 'boda', 'coche', 'avion', 'iglesia', 'vosotros', 'manana', 'mayo', 'tarta', 'ninos', 'cerca', 'paraguas'].includes(token)) ||
          (lang === 'en' && ['the', 'what', 'where', 'when', 'how', 'hello', 'hi', 'thanks', 'thank', 'weather', 'wear', 'dress', 'rain', 'stay', 'wedding', 'arrive', 'please', 'should', 'would', 'tomorrow', 'today', 'may', 'help', 'church', 'phone', 'call', 'talk', 'speak'].includes(token)) ||
          (lang === 'it' && ['ciao', 'salve', 'grazie', 'dove', 'quando', 'che', 'sono', 'sara', 'gli', 'delle', 'della', 'dalla', 'il', 'meteo', 'pioggia', 'piove', 'arrivo', 'arrivare', 'chiesa', 'maggio', 'domani', 'oggi', 'vorrei', 'voglio', 'sposi', 'qualcuno', 'abbigliamento', 'vestiti', 'vestirsi', 'stanza'].includes(token))
        ) {
          scores[lang] += 2;
        } else {
          scores[lang] += 1;
        }
      }
    }
  }

  // Frasi tipiche molto chiare
  if (/\b(thank you|how do i|what should|where is|can i|would like|good morning|good evening|dress code|day before|day after)\b/.test(normalized)) {
    scores.en += 3;
  }
  if (/\b(por favor|buenos dias|buenas tardes|buenas noches|como llego|como llegar|que tiempo|donde esta|quiero hablar|como vestir|luna de miel|de mayo|en coche|en avion)\b/.test(normalized)) {
    scores.es += 3;
  }
  if (/\b(buongiorno|buonasera|come arrivo|che meteo|dove si trova|voglio parlare|come vestirsi|viaggio di nozze|di maggio|in auto|in aereo|vicino alla)\b/.test(normalized)) {
    scores.it += 3;
  }

  const maxScore = Math.max(scores.it, scores.en, scores.es);
  if (maxScore === 0) {
    return fallbackLang;
  }

  // In caso di pareggio mantiene la lingua precedente se tra quelle a pari merito
  const tied = (['it', 'en', 'es'] as const).filter((l) => scores[l] === maxScore);
  if (tied.includes(fallbackLang)) {
    return fallbackLang;
  }
  return tied[0];
}

function describeWmoCode(code: number, lang: AssistantLanguage): string {
  const labels = WMO_LABELS[lang];
  if (code === 0) return labels.clear;
  if (code === 1) return labels.mostlyClear;
  if (code === 2) return labels.partlyCloudy;
  if (code === 3) return labels.cloudy;
  if (code === 45 || code === 48) return labels.fog;
  if (code >= 51 && code <= 57) return labels.drizzle;
  if (code >= 61 && code <= 65) return labels.rain;
  if (code >= 66 && code <= 67) return labels.freezingRain;
  if (code >= 71 && code <= 77) return labels.snow;
  if (code >= 80 && code <= 82) return labels.showers;
  if (code >= 95) return labels.storm;
  return labels.variable;
}

function formatDateForLocale(isoDate: string, lang: AssistantLanguage): string {
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(DATE_LOCALES[lang], {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  });
}

async function fetchWeatherReply(
  normalizedQuery: string,
  lang: AssistantLanguage
): Promise<Omit<ChatMessage, 'id' | 'sender'>> {
  const copy = ASSISTANT_COPY[lang];
  const wantsBeforeAfter =
    /prima|dopo|settiman|weekend|8 maggio|10 maggio|7 maggio|11 maggio|before|after|week|8 may|10 may|may 8|may 10|7 may|11 may|antes|despues|semana|fin de semana|8 mayo|10 mayo|8 de mayo|10 de mayo/.test(
      normalizedQuery
    );

  const wantsTodayTomorrow =
    /oggi|adesso|domani|dopodomani|today|now|tomorrow|hoy|ahora|manana/.test(normalizedQuery);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${VENUE_LAT}&longitude=${VENUE_LON}` +
      `&current=temperature_2m,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=Europe%2FRome&forecast_days=16`;

    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('weather_http_error');
    const data = (await res.json()) as OpenMeteoDailyResponse;

    const daily = data.daily;
    if (!daily?.time?.length) throw new Error('weather_empty');

    const weddingIdx = daily.time.indexOf(WEDDING_DATE_ISO);
    const lines: string[] = [];

    // Caso 1: entro i 16 giorni dal matrimonio -> previsioni reali per il 9 maggio (+ prima/dopo)
    if (weddingIdx !== -1 && !wantsTodayTomorrow) {
      const start = wantsBeforeAfter ? Math.max(0, weddingIdx - 2) : Math.max(0, weddingIdx - 1);
      const end = wantsBeforeAfter
        ? Math.min(daily.time.length - 1, weddingIdx + 2)
        : Math.min(daily.time.length - 1, weddingIdx + 1);

      lines.push(copy.weather.liveWeddingHeader);
      for (let i = start; i <= end; i++) {
        const d = daily.time[i];
        const tag = d === WEDDING_DATE_ISO ? copy.weather.weddingDayTag : '';
        const desc = describeWmoCode(daily.weather_code[i], lang);
        const minT = Math.round(daily.temperature_2m_min[i]);
        const maxT = Math.round(daily.temperature_2m_max[i]);
        const rain = daily.precipitation_probability_max?.[i];
        const rainStr = typeof rain === 'number' ? copy.weather.rainLabel(rain) : '';
        lines.push(`• ${formatDateForLocale(d, lang)}${tag}: ${desc}, ${minT}°–${maxT}°C${rainStr}`);
      }
      return {
        text: lines.join('\n'),
        links: [{ label: copy.links.scheduleAndPlaces, to: '/matrimonio' }],
      };
    }

    // Caso 2: richiesta per oggi/domani
    if (wantsTodayTomorrow) {
      lines.push(copy.weather.liveNowHeader);
      if (data.current && typeof data.current.temperature_2m === 'number') {
        const currDesc = describeWmoCode(data.current.weather_code ?? 0, lang);
        const currTemp = Math.round(data.current.temperature_2m);
        const currWind = Math.round(data.current.wind_speed_10m ?? 0);
        lines.push(copy.weather.liveNowLine(currDesc, currTemp, currWind));
      }
      const maxDays = wantsBeforeAfter ? Math.min(5, daily.time.length) : Math.min(3, daily.time.length);
      for (let i = 0; i < maxDays; i++) {
        const desc = describeWmoCode(daily.weather_code[i], lang);
        const minT = Math.round(daily.temperature_2m_min[i]);
        const maxT = Math.round(daily.temperature_2m_max[i]);
        const rain = daily.precipitation_probability_max?.[i];
        const rainStr = typeof rain === 'number' ? copy.weather.rainLabel(rain) : '';
        lines.push(`• ${formatDateForLocale(daily.time[i], lang)}: ${desc}, ${minT}°–${maxT}°C${rainStr}`);
      }
      return { text: lines.join('\n') };
    }

    // Oltre i 16 giorni prima del 9 maggio 2027: spiegazione chiara + meteo reale di oggi
    lines.push(copy.weather.tooFarIntro);
    lines.push(copy.weather.seasonalSummary);
    if (data.current && typeof data.current.temperature_2m === 'number') {
      const currDesc = describeWmoCode(data.current.weather_code ?? 0, lang);
      const currTemp = Math.round(data.current.temperature_2m);
      const todayMin = Math.round(daily.temperature_2m_min[0]);
      const todayMax = Math.round(daily.temperature_2m_max[0]);
      lines.push(copy.weather.todayLine(currDesc, currTemp, todayMin, todayMax));
    }
    return {
      text: lines.join('\n\n'),
      links: [{ label: copy.links.dayDetails, to: '/matrimonio' }],
    };
  } catch {
    return {
      text: copy.weather.errorFallback,
      links: [{ label: copy.links.dayDetails, to: '/matrimonio' }],
    };
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchDressCodeReply(
  lang: AssistantLanguage
): Promise<Omit<ChatMessage, 'id' | 'sender'>> {
  const copy = ASSISTANT_COPY[lang];
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${VENUE_LAT}&longitude=${VENUE_LON}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=Europe%2FRome&forecast_days=16`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('weather_http_error');
    const data = (await res.json()) as OpenMeteoDailyResponse;
    const daily = data.daily;
    const weddingIdx = daily?.time?.indexOf(WEDDING_DATE_ISO) ?? -1;

    if (daily && weddingIdx !== -1) {
      const minT = Math.round(daily.temperature_2m_min[weddingIdx]);
      const maxT = Math.round(daily.temperature_2m_max[weddingIdx]);
      const rain = daily.precipitation_probability_max?.[weddingIdx] ?? 0;
      const cond = describeWmoCode(daily.weather_code[weddingIdx], lang);

      const weatherAdvice: string[] = [copy.dressCode.liveHeader(cond, minT, maxT, rain)];
      if (maxT >= 25) {
        weatherAdvice.push(copy.dressCode.warm);
      } else if (maxT < 19 || minT < 13) {
        weatherAdvice.push(copy.dressCode.cool);
      } else {
        weatherAdvice.push(copy.dressCode.mild);
      }
      if (rain >= 40) {
        weatherAdvice.push(copy.dressCode.rain);
      }

      return {
        text: `${weatherAdvice.join('\n')}\n\n${copy.dressCode.baseTips}`,
        links: [{ label: copy.links.scheduleAndPlaces, to: '/matrimonio' }],
      };
    }
  } catch {
    // Fallback al clima tipico calabrese di inizio maggio
  } finally {
    window.clearTimeout(timer);
  }

  return {
    text: `${copy.dressCode.seasonalFallback}\n\n${copy.dressCode.baseTips}`,
    links: [{ label: copy.links.scheduleAndPlaces, to: '/matrimonio' }],
  };
}

export function isSafeHttps(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    return new URL(raw).protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeTel(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  let normalized = digits;
  if (normalized.startsWith('00')) {
    normalized = normalized.slice(2);
  } else if ((normalized.length === 9 || normalized.length === 10) && normalized.startsWith('3')) {
    normalized = `39${normalized}`;
  }
  const encoded = encodeURIComponent(message);
  return normalized ? `https://wa.me/${normalized}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreIntent(normalized: string, keywords: string[]): number {
  const tokens = new Set(normalized.split(' ').filter(Boolean));
  let score = 0;
  for (const kw of keywords) {
    const cleanKw = kw.trim();
    if (!cleanKw) continue;
    const isShortWord = !cleanKw.includes(' ') && cleanKw.length <= 4;
    const matched = isShortWord ? tokens.has(cleanKw) : normalized.includes(cleanKw);
    if (matched) {
      score += cleanKw.includes(' ') ? 3 : cleanKw.length >= 6 ? 2 : 1;
    }
  }
  return score;
}

function buildCoupleContacts(
  invitation: Invitation | null,
  lang: AssistantLanguage
): ContactCard[] {
  const copy = ASSISTANT_COPY[lang];
  const senderNote = invitation ? ` (${invitation.nomeVisualizzato} - ${invitation.codice})` : '';
  return WEDDING_CONFIG.contatti.map((c) => ({
    nome: c.nome,
    ruolo: c.ruolo,
    telefono: c.telefono,
    waMessage: copy.waPrefill(c.nome, senderNote),
  }));
}

export async function buildSmartReply(
  rawInput: string,
  invitation: Invitation | null,
  assignedBnb: BnbStructure | null,
  fallbackLang: AssistantLanguage = 'it'
): Promise<{ reply: Omit<ChatMessage, 'id' | 'sender'>; lang: AssistantLanguage }> {
  const lang = detectLanguage(rawInput, fallbackLang);
  const copy = ASSISTANT_COPY[lang];
  const q = normalizeQuery(rawInput);
  const greetingName = invitation ? ` ${invitation.nomeVisualizzato}` : '';

  const scores = {
    greeting: scoreIntent(q, INTENT_KEYWORDS.greeting),
    thanks: scoreIntent(q, INTENT_KEYWORDS.thanks),
    dressCode: scoreIntent(q, INTENT_KEYWORDS.dressCode),
    weather: scoreIntent(q, INTENT_KEYWORDS.weather),
    bnb: scoreIntent(q, INTENT_KEYWORDS.bnb),
    arrival: scoreIntent(q, INTENT_KEYWORDS.arrival),
    schedule: scoreIntent(q, INTENT_KEYWORDS.schedule),
    rsvp: scoreIntent(q, INTENT_KEYWORDS.rsvp),
    gift: scoreIntent(q, INTENT_KEYWORDS.gift),
    photos: scoreIntent(q, INTENT_KEYWORDS.photos),
    tableau: scoreIntent(q, INTENT_KEYWORDS.tableau),
    contacts: scoreIntent(q, INTENT_KEYWORDS.contacts),
  };

  if (scores.dressCode >= 1) {
    return { reply: await fetchDressCodeReply(lang), lang };
  }

  if (scores.weather >= 1) {
    return { reply: await fetchWeatherReply(q, lang), lang };
  }

  if (scores.bnb >= 1) {
    // Caso 1: utente senza codice invito
    if (!invitation) {
      return {
        lang,
        reply: {
          text: copy.bnb.noCode,
          links: [
            { label: copy.links.nearbyBnb, href: NEARBY_CHURCH_BNB_MAPS_URL },
            { label: copy.links.enterCode, action: 'open_invite_modal' },
          ],
        },
      };
    }

    // Caso 2: codice inserito ma senza B&B incluso
    if (!invitation.haBnB) {
      return {
        lang,
        reply: {
          text: copy.bnb.noBnbIncluded(greetingName, invitation.codice),
          links: [
            { label: copy.links.nearbyBnb, href: NEARBY_CHURCH_BNB_MAPS_URL },
            { label: copy.links.contacts, to: '/contatti' },
          ],
        },
      };
    }

    // Caso 3: codice inserito, B&B incluso ma non ancora assegnato
    if (!assignedBnb) {
      return {
        lang,
        reply: {
          text: copy.bnb.unassigned(greetingName),
          links: [
            { label: copy.links.confirmRsvp, to: '/rsvp' },
            { label: copy.links.openBnb, to: '/bnb' },
          ],
        },
      };
    }

    // Caso 4: codice inserito, B&B assegnato
    const details = [
      copy.bnb.assignedHeader(greetingName, assignedBnb.nome),
      copy.bnb.assignedAddress(assignedBnb.indirizzo, assignedBnb.citta),
      assignedBnb.checkIn || assignedBnb.checkOut
        ? copy.bnb.assignedHours(
            assignedBnb.checkIn || copy.bnb.toConfirm,
            assignedBnb.checkOut || copy.bnb.toConfirm
          )
        : '',
      assignedBnb.telefono ? copy.bnb.assignedPhone(assignedBnb.telefono) : '',
      assignedBnb.note ? copy.bnb.assignedNotes(assignedBnb.note) : '',
      copy.bnb.assignedFooter,
    ]
      .filter(Boolean)
      .join(' ');

    const links: AssistantLink[] = [{ label: copy.links.openBnb, to: '/bnb' }];
    if (isSafeHttps(assignedBnb.mapsUrl)) {
      links.push({ label: copy.links.openMaps, href: assignedBnb.mapsUrl });
    }
    return { lang, reply: { text: details, links } };
  }

  const best = (Object.entries(scores) as Array<[keyof typeof scores, number]>)
    .filter(([k]) => k !== 'bnb' && k !== 'weather' && k !== 'dressCode')
    .sort((a, b) => b[1] - a[1])[0];

  if (!best || best[1] === 0) {
    return {
      lang,
      reply: {
        text: copy.fallback,
        contacts: buildCoupleContacts(invitation, lang),
        links: [
          { label: copy.links.dayDetails, to: '/matrimonio' },
          { label: copy.links.coupleContacts, to: '/contatti' },
        ],
      },
    };
  }

  // Ringraziamenti e saluti di chiusura hanno priorità sul semplice saluto iniziale
  if (scores.thanks >= 1 && best?.[0] === 'greeting') {
    return {
      lang,
      reply: { text: copy.thanks(greetingName) },
    };
  }

  switch (best[0]) {
    case 'greeting':
      return {
        lang,
        reply: { text: copy.greeting(greetingName) },
      };

    case 'thanks':
      return {
        lang,
        reply: { text: copy.thanks(greetingName) },
      };

    case 'arrival':
      return {
        lang,
        reply: {
          text: copy.arrival,
          links: [
            { label: copy.links.mapsChurch, href: WEDDING_CONFIG.luoghi[0].mapsUrl },
            { label: copy.links.mapsTenuta, href: WEDDING_CONFIG.luoghi[1].mapsUrl },
          ],
        },
      };

    case 'schedule':
      return {
        lang,
        reply: {
          text: copy.schedule(WEDDING_DATE_LABEL[lang]),
          links: [{ label: copy.links.detailsAndMaps, to: '/matrimonio' }],
        },
      };

    case 'rsvp':
      return {
        lang,
        reply: {
          text: copy.rsvp(RSVP_DEADLINE_LABEL[lang], invitation?.codice),
          links: [{ label: copy.links.goToRsvp, to: '/rsvp' }],
        },
      };

    case 'gift':
      return {
        lang,
        reply: {
          text: copy.gift,
          links: [{ label: copy.links.goToGift, to: '/regalo' }],
        },
      };

    case 'photos': {
      const albumUrl = WEDDING_CONFIG.albumCondiviso.url;
      return {
        lang,
        reply: {
          text: copy.photos,
          links: [
            ...(isSafeHttps(albumUrl) ? [{ label: copy.links.openAlbum, href: albumUrl }] : []),
            { label: copy.links.goToGallery, to: '/galleria' },
          ],
        },
      };
    }

    case 'tableau':
      return {
        lang,
        reply: {
          text: copy.tableau,
          links: [{ label: copy.links.openTableau, to: '/tableau' }],
        },
      };

    case 'contacts':
      return {
        lang,
        reply: {
          text: copy.contacts,
          contacts: buildCoupleContacts(invitation, lang),
          links: [{ label: copy.links.contacts, to: '/contatti' }],
        },
      };

    default:
      return {
        lang,
        reply: {
          text: copy.fallback,
          contacts: buildCoupleContacts(invitation, lang),
          links: [
            { label: copy.links.dayDetails, to: '/matrimonio' },
            { label: copy.links.coupleContacts, to: '/contatti' },
          ],
        },
      };
  }
}
