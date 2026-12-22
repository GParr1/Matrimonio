# Giovanni & Alma — 9 Maggio 2027 · *Echi di Magna Grecia*

Sito web del matrimonio di **Giovanni & Alma** con area riservata per gli sposi, gestione inviti/B&B, assistente multilingue con meteo in tempo reale e galleria condivisa collegata a **Google Drive**.

- **Sito pubblicato (Firebase Hosting)**: [https://matrimonio-dce46.web.app](https://matrimonio-dce46.web.app)
- **Cerimonia**: Chiesa di San Domenico (Nicastro, centro storico) · Lamezia Terme (CZ) — **ore 16:00**
- **Ricevimento**: Tenuta Balzano · Maida (CZ)
- **Codice invito dimostrativo**: `FAM-ROSSI27`
- **Cartella condivisa Google Drive**: [Album Condiviso degli Invitati](https://drive.google.com/drive/folders/1bdDyV-BK4H8O5H1VGcv0280_ACCHTrQk?usp=sharing)

---

## Indice

1. [Funzionalità del sito pubblico](#funzionalità-del-sito-pubblico)
2. [Finestra codice d’invito](#finestra-codice-dinvito)
3. [Assistente Invitati multilingue (IT / EN / ES)](#assistente-invitati-multilingue-it--en--es)
4. [Galleria fotografica con Google Drive & Google Apps Script](#galleria-fotografica-con-google-drive--google-apps-script)
5. [Dashboard Sposi (`/admin`)](#dashboard-sposi-admin)
6. [Sicurezza, privacy e prestazioni](#sicurezza-privacy-e-prestazioni)
7. [Struttura del progetto](#struttura-del-progetto)
8. [Configurazione locale e deploy](#configurazione-locale-e-deploy)

---

## Funzionalità del sito pubblico

Design editoriale **“Echi di Magna Grecia”** con forme arrotondate uniformi su card, pulsanti, badge, campi modulo, tabelle e modali, completamente responsive per desktop e smartphone.

- **Home (`/`)**: copertina celebrativa con conto alla rovescia verso il 9 maggio 2027 alle ore 16:00 e accesso rapido alle sezioni principali.
- **Il Nostro Matrimonio**: dettagli della **Chiesa di San Domenico** e di **Tenuta Balzano** con orari, descrizioni, link diretti a Google Maps e programma completo della giornata.
- **Tableau Mariage**: ricerca istantanea per nome ospite o nome del tavolo; carica i tavoli da Firestore con fallback agli 8 tavoli a tema Magna Grecia (*Locri, Sibari, Crotone, Reggio Calabria, La Zagara, Bergamotto, Cedro, Ulivo*).
- **Galleria**: scatti curati e foto degli invitati con filtri per categoria, **paginazione da 6 foto per pagina**, visualizzazione ingrandita in Lightbox e integrazione **Google Drive**.
- **Regalo / Viaggio di Nozze**: descrizione del viaggio con copia rapida di IBAN e causale.
- **Conferma Presenza (RSVP)**: modulo precompilato automaticamente quando l’invitato inserisce il proprio codice invito (nome, numero adulti/bambini, preferenze alimentari/intolleranze, note).
- **Sezione B&B riservata**: accessibile tramite codice invito; gestisce automaticamente tutti i casi:
  - ospite senza codice → suggerimenti su come cercare un B&B vicino al centro storico (Chiesa di San Domenico);
  - ospite con codice ma senza B&B incluso → consigli analoghi vicino alla chiesa;
  - ospite con B&B incluso ma non ancora assegnato → avviso dedicato di assegnazione in corso;
  - ospite con B&B assegnato → scheda completa della struttura (indirizzo, check-in/check-out, telefono, link Google Maps, note).
- **Contatti**: recapiti diretti (chiamata ed email) degli sposi.

---

## Finestra codice d’invito

- Appare all’accesso per personalizzare il saluto, la pagina **B&B** e il modulo **RSVP**.
- Codice d’esempio testabile subito: **`FAM-ROSSI27`** (se creato o modificato su Firestore, i dati del database hanno la priorità).
- **Desktop**: finestra arrotondata centrata, chiudibile con clic fuori dal pannello o con il tasto `Esc`.
- **Mobile**: apertura a **schermo intero** (`100dvh`) con gestione delle safe-area e blocco dello scorrimento di sfondo.

---

## Assistente Invitati multilingue (IT / EN / ES)

Widget chat flottante in basso a destra (a schermo intero su mobile) che risponde in automatico senza costi di API AI esterne:

- **Rilevamento automatico della lingua**: riconosce **italiano**, **inglese** e **spagnolo** (con gestione corretta di caratteri accentati e parole brevi) e mantiene l’ultima lingua usata per messaggi ambigui o molto brevi.
- **Effetto risposta naturale**: mostra un indicatore animato **`Thinking...`** prima di rispondere e mantiene automaticamente il focus sul campo di testo dopo l’invio con `Enter`.
- **Meteo reale**: interroga le previsioni **Open-Meteo** per Lamezia Terme (`38.965, 16.309`) per il giorno del matrimonio e, se richiesto, per i giorni precedenti o successivi (con media stagionale di maggio finché la data è oltre la finestra di previsione a 16 giorni).
- **Dress code legato al meteo**: suggerimenti di abbigliamento elegante calibrati sulle temperature e condizioni previste.
- **B&B personalizzato (4 casi)**: distingue automaticamente tra utente senza codice, codice senza B&B, codice con B&B da assegnare e codice con B&B assegnato.
- **Ringraziamenti e chiusura conversazione**: riconosce messaggi come *“grazie”*, *“thanks”* o *“gracias”* e risponde con un saluto dedicato invitando a riscrivere se serve altro.
- **Contatti rapidi**: mostra schede dirette con pulsanti **Chiama (`tel:`)** e **WhatsApp** per Giovanni e Alma.
- **Testi separati e facili da aggiornare**: tutte le risposte e le traduzioni IT/EN/ES sono centralizzate in **`src/data/assistantReplies.ts`**.

---

## Galleria fotografica con Google Drive & Google Apps Script

L’album condiviso utilizza la cartella Google Drive:
`1bdDyV-BK4H8O5H1VGcv0280_ACCHTrQk`

### Modalità 1 — Attiva subito (iframe ufficiale Google Drive)
Finché `driveAppsScriptUrl` è vuoto in `src/config/weddingConfig.ts`, la sezione **Scatti degli Invitati** (e **Tutte**) mostra direttamente il riquadro ufficiale della cartella Drive (`embeddedfolderview`).

> **Importante**: verifica che nelle impostazioni di condivisione della cartella Google Drive sia attivo **“Chiunque abbia il link”**:
> - *Visualizzatore* se vuoi solo mostrare le foto;
> - *Editor* se vuoi permettere agli invitati di caricarle direttamente nella cartella.

### Modalità 2 — Griglia nativa *Echi di Magna Grecia* con paginazione 6/pagina (opzionale, gratuita)
Per visualizzare le foto caricate su Drive direttamente nella griglia grafica del sito con **paginazione (6 per pagina)** e **Lightbox**, attiva lo script già pronto in **`google-apps-script/DriveGalleryApi.gs`**:

1. Apri [https://script.google.com/](https://script.google.com/) e clicca **Nuovo progetto**.
2. Cancella il codice predefinito e incolla l’intero contenuto di `google-apps-script/DriveGalleryApi.gs`.
3. Clicca **Distribuisci → Nuova distribuzione → Tipo: App web**:
   - **Esegui come**: *Io (il tuo account)*
   - **Chi può accedere**: *Chiunque*
4. Autorizza l’accesso a Google Drive e copia l’URL finale dell’App web (termina con `/exec`).
5. Incolla l’URL in `src/config/weddingConfig.ts`:
   ```ts
   albumCondiviso: {
     titolo: 'Album Condiviso degli Invitati',
     descrizione: '...',
     url: 'https://drive.google.com/drive/folders/1bdDyV-BK4H8O5H1VGcv0280_ACCHTrQk?usp=sharing',
     driveFolderId: '1bdDyV-BK4H8O5H1VGcv0280_ACCHTrQk',
     driveAppsScriptUrl: 'https://script.google.com/macros/s/.../exec',
   }
   ```
6. Esegui `npm run deploy`.

Lo script legge fino a 150 immagini (escludendo cestino e file non immagine), le ordina dalla più recente alla più vecchia e restituisce JSON compatibile con il sito. Le eventuali foto aggiunte manualmente da `/admin → Galleria` su Firestore vengono unite automaticamente nella stessa griglia.

---

## Dashboard Sposi (`/admin`)

Area protetta con autenticazione Google (Firebase Auth), accessibile solo all’account amministratore autorizzato in `firestore.rules`. È organizzata in **6 schede**:

1. **Conferme Invitati**: elenco completo degli RSVP ricevuti, ricerca/filtri, modifica o eliminazione ed **export sicuro CSV / Excel (`.xlsx`)**.
2. **Conferme Parziali**: gestione famiglie, adulti, bambini, bomboniere e stato provvisorio (*Sì / No / In attesa*). Include:
   - **importazione CSV anti-duplicato** (compatibile sia con il *Modello CSV* sia con l’export diretto dell’Excel originale, max 1 MB / 500 righe);
   - generazione automatica di **codice invito crittograficamente casuale** e messaggio di benvenuto;
   - pulsanti rapidi per copiare il codice/invito e aprire **WhatsApp** con messaggio precompilato;
   - assegnazione rapida del B&B e scorrimento automatico al modulo in modifica.
3. **Grafici**: riepiloghi visivi SVG/CSS su bomboniere, composizione adulti/bambini, scarto tra conferme provvisorie e RSVP ufficiali, stato assegnazioni B&B e famiglie ancora senza struttura.
4. **B&B**: aggiunta, modifica ed eliminazione delle strutture convenzionate, **importazione CSV anti-duplicato** (preserva le assegnazioni già fatte), elenco famiglie abbinate e avviso per gli inviti con B&B da assegnare.
5. **Tavoli**: creazione e modifica dei tavoli del Tableau Mariage con ordine, descrizione, capienza ed elenco invitati.
6. **Galleria**: aggiunta manuale di foto tramite link diretto **`https://`**, stato di approvazione, moderazione (approva/nascondi) ed eliminazione.

---

## Sicurezza, privacy e prestazioni

- **Regole Firestore (`firestore.rules`)**: accesso in scrittura riservato all’amministratore per inviti, B&B, tavoli e galleria; verifica dell’invitato tramite lettura puntuale del codice.
- **Content Security Policy (`firebase.json`)**: consente esclusivamente gli origin necessari, tra cui `https://api.open-meteo.com` (meteo), `https://script.google.com` e `https://script.googleusercontent.com` (Apps Script JSON) e `https://drive.google.com` (riquadro galleria Drive), oltre a `Cross-Origin-Opener-Policy: same-origin-allow-popups` per l’accesso admin con popup Google.
- **Hardening applicativo**:
  - sanitizzazione di URL (`https:`) e numeri telefonici (`tel:`);
  - neutralizzazione di formule CSV/Excel negli export (`src/utils/exportGuests.ts`);
  - codici invito generati con `crypto.getRandomValues`;
  - rimozione di informazioni di autenticazione sensibili dai log d’errore Firestore;
  - query galleria senza indici compositi obbligatori (filtro singolo + ordinamento lato client).
- **Mobile UX**: dimensione minima `16px` su tutti i campi input/select/textarea sotto i `768px` per evitare lo zoom automatico su iOS senza bloccare lo zoom manuale dell’utente.
- **Asset ottimizzati**: immagini editoriali in formato **WebP**, font ospitati localmente (`@fontsource/cinzel`, `@fontsource/cormorant-garamond`, `@fontsource/manrope`) e cache immutabile sugli asset statici.

---

## Struttura del progetto

```text
├── firebase.json                     # Configurazione Hosting, header CSP/sicurezza e Firestore
├── firestore.rules                   # Regole di sicurezza Firestore
├── google-apps-script/
│   └── DriveGalleryApi.gs            # API gratuita Apps Script per la cartella Google Drive
├── src/
│   ├── assets/images/                # Immagini WebP ottimizzate
│   ├── config/weddingConfig.ts       # Dati del matrimonio, luoghi, programma, IBAN, Drive
│   ├── context/InviteContext.tsx     # Gestione stato codice invito
│   ├── data/assistantReplies.ts      # Testi e logica multilingue (IT/EN/ES) dell'assistente
│   ├── lib/firebase.ts               # Inizializzazione Firebase (Auth + Firestore)
│   ├── utils/exportGuests.ts         # Export CSV/Excel con protezione formule
│   ├── components/
│   │   ├── GallerySection.tsx        # Galleria (Drive iframe / Apps Script + paginazione 6/pag.)
│   │   ├── InviteCodeModal.tsx       # Popup codice invito (full screen mobile)
│   │   ├── WeddingAssistantWidget.tsx# Assistente chat con Open-Meteo e focus persistente
│   │   └── Admin/                    # Componenti delle 6 schede della dashboard /admin
│   └── pages/                        # Pagine pubbliche e AdminDashboard
└── package.json
```

---

## Configurazione locale e deploy

### Requisiti
- **Node.js** 18+ (o Bun)
- **Firebase CLI** (`npm install -g firebase-tools`) autenticato sul progetto `matrimonio-dce46`

### Comandi principali

```bash
# Installare le dipendenze
npm install

# Avviare in locale sulla porta 3000
npm run dev

# Controllo tipi TypeScript
npm run lint

# Build di produzione
npm run build

# Anteprima locale del build
npm run preview

# Build + deploy di Hosting, header CSP (firebase.json) e regole Firestore
npm run deploy
```

> **Nota**: dopo ogni modifica a `firebase.json` (CSP) o `firestore.rules` è necessario eseguire `npm run deploy` per applicare i cambiamenti su `https://matrimonio-dce46.web.app`.
