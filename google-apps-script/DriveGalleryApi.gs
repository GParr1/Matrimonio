/**
 * Google Apps Script — API privata per il caricamento e la lettura delle foto del matrimonio
 * Matrimonio Giovanni & Alma — 9 Maggio 2027 ("Echi di Magna Grecia")
 *
 * ISTRUZIONI DI ATTIVAZIONE (circa 2 minuti):
 * 1. Apri https://script.google.com/ e clicca "Nuovo progetto".
 * 2. Cancella il codice di esempio e incolla tutto il contenuto di questo file.
 * 3. Mantieni la cartella Google Drive PRIVATA (solo il tuo account può aprirla):
 *    gli invitati NON riceveranno mai il link alla cartella Drive né potranno modificarla.
 *    Ogni singola foto caricata verrà resa leggibile solo come immagine tramite thumbnail URL.
 * 4. Clicca "Distribuisci" -> "Nuova distribuzione" -> Tipo: "App web":
 *    - Esegui come: "Io (il tuo account)"
 *    - Chi può accedere: "Chiunque"
 *    (Se avevi già distribuito una versione precedente, usa "Gestisci distribuzioni" -> modifica -> "Nuova versione".)
 * 5. Autorizza l'accesso a Google Drive e copia l'URL dell'App web (termina con /exec).
 * 6. Imposta quell'URL nella variabile ambiente VITE_DRIVE_APPS_SCRIPT_URL
 *    (in GitHub Secrets / .env) e pubblica il sito.
 */

var FOLDER_ID = '1bdDyV-BK4H8O5H1VGcv0280_ACCHTrQk';
var MAX_FILES = 150;
var MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
var ALLOWED_MIME_TYPES = {
  'image/jpeg': true,
  'image/png': true,
  'image/webp': true
};

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function sanitizeText(value, maxLen) {
  return String(value || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeFileName(rawName, mimeType) {
  var fallbackExt = mimeType === 'image/png' ? '.png' : mimeType === 'image/webp' ? '.webp' : '.jpg';
  var cleaned = sanitizeText(rawName, 120)
    .replace(/[^\w.\- ]+/g, '_')
    .replace(/\s+/g, '_');
  if (!cleaned) {
    return 'ricordo_matrimonio' + fallbackExt;
  }
  if (!/\.(jpg|jpeg|png|webp)$/i.test(cleaned)) {
    cleaned += fallbackExt;
  }
  return cleaned;
}

function parseMetadata(description) {
  if (!description) return {};
  try {
    var parsed = JSON.parse(description);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    return {};
  }
}

function doGet(e) {
  try {
    var folderId = (e && e.parameter && e.parameter.folderId) ? String(e.parameter.folderId) : FOLDER_ID;
    var folder = DriveApp.getFolderById(folderId);
    var files = folder.getFiles();
    var photos = [];

    while (files.hasNext()) {
      var file = files.next();
      if (file.isTrashed()) continue;

      var mime = file.getMimeType() || '';
      if (!ALLOWED_MIME_TYPES[mime]) continue;

      var id = file.getId();
      var meta = parseMetadata(file.getDescription());
      var rawName = file.getName() || 'Ricordo del matrimonio';
      var cleanTitle = rawName.replace(/\.[a-zA-Z0-9]{2,5}$/, '').replace(/[_-]+/g, ' ').trim();

      photos.push({
        id: id,
        name: sanitizeText(meta.caption || cleanTitle || 'Ricordo del matrimonio', 260),
        author: sanitizeText(meta.author || 'Invitato', 120),
        inviteCode: sanitizeText(meta.inviteCode || '', 64),
        createdTime: file.getDateCreated().toISOString(),
        mimeType: mime,
        size: file.getSize(),
        thumbUrl: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1000',
        url: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1920'
      });
    }

    photos.sort(function (a, b) {
      return b.createdTime.localeCompare(a.createdTime);
    });

    if (photos.length > MAX_FILES) {
      photos = photos.slice(0, MAX_FILES);
    }

    return jsonResponse({
      ok: true,
      total: photos.length,
      photos: photos
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: String(err)
    });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Richiesta vuota.' });
    }

    var body = JSON.parse(e.postData.contents);
    if (!body || body.action !== 'upload') {
      return jsonResponse({ ok: false, error: 'Azione non supportata.' });
    }

    var mimeType = sanitizeText(body.mimeType, 40).toLowerCase();
    if (!ALLOWED_MIME_TYPES[mimeType]) {
      return jsonResponse({
        ok: false,
        error: 'Formato non consentito. Sono ammessi solo JPG, JPEG, PNG e WebP.'
      });
    }

    var inviteCode = sanitizeText(body.inviteCode, 64).toUpperCase().replace(/[^A-Z0-9_\-]/g, '');
    if (!inviteCode || inviteCode.length < 3) {
      return jsonResponse({
        ok: false,
        error: 'Codice invito richiesto per caricare fotografie.'
      });
    }

    var base64 = String(body.base64 || '');
    if (!base64) {
      return jsonResponse({ ok: false, error: 'Dati immagine mancanti.' });
    }

    // Rimuove eventuale prefisso data URI
    var commaIdx = base64.indexOf(',');
    if (commaIdx !== -1) {
      base64 = base64.slice(commaIdx + 1);
    }

    var bytes = Utilities.base64Decode(base64);
    if (!bytes || bytes.length === 0) {
      return jsonResponse({ ok: false, error: 'Immagine non valida.' });
    }
    if (bytes.length > MAX_FILE_SIZE_BYTES) {
      return jsonResponse({
        ok: false,
        error: 'Il file supera il limite massimo di 5 MB.'
      });
    }

    var author = sanitizeText(body.author || 'Invitato', 120) || 'Invitato';
    var caption = sanitizeText(body.caption || '', 260);
    var safeName = sanitizeFileName(body.fileName, mimeType);
    var uniqueName = inviteCode + '_' + new Date().getTime() + '_' + safeName;

    var folder = DriveApp.getFolderById(FOLDER_ID);
    var blob = Utilities.newBlob(bytes, mimeType, uniqueName);
    var file = folder.createFile(blob);

    // Salva metadati nella descrizione del file (la cartella resta privata all'owner)
    file.setDescription(JSON.stringify({
      author: author,
      inviteCode: inviteCode,
      caption: caption,
      uploadedAt: new Date().toISOString()
    }));

    // Rende visibile SOLO il singolo file immagine per la galleria del sito, mai la cartella Drive
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareErr) {
      // Se le policy dell'account bloccano la condivisione automatica, l'admin può controllarla manualmente
    }

    var id = file.getId();
    var createdIso = file.getDateCreated().toISOString();

    return jsonResponse({
      ok: true,
      photo: {
        id: id,
        name: caption || 'Ricordo del matrimonio',
        author: author,
        inviteCode: inviteCode,
        caption: caption,
        createdTime: createdIso,
        mimeType: mimeType,
        size: bytes.length,
        thumbUrl: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1000',
        url: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1920'
      }
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'Errore durante il salvataggio: ' + String(err)
    });
  }
}
