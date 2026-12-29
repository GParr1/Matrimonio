/**
 * Google Apps Script — API gratuita per leggere le immagini da una cartella Google Drive pubblica
 * Matrimonio Giovanni & Alma — 9 Maggio 2027 ("Echi di Magna Grecia")
 *
 * ISTRUZIONI DI ATTIVAZIONE (circa 2 minuti):
 * 1. Apri https://script.google.com/ e clicca "Nuovo progetto".
 * 2. Cancella il codice di esempio e incolla tutto il contenuto di questo file.
 * 3. Assicurati che la cartella Google Drive abbia condivisione:
 *    "Chiunque abbia il link" -> "Visualizzatore" (o "Editor" per far caricare le foto agli invitati).
 * 4. Clicca "Distribuisci" -> "Nuova distribuzione" -> Tipo: "App web":
 *    - Esegui come: "Io (il tuo account)"
 *    - Chi può accedere: "Chiunque"
 * 5. Autorizza l'accesso a Google Drive e copia l'URL dell'App web (termina con /exec).
 * 6. Incolla quell'URL in src/config/weddingConfig.ts nel campo:
 *    WEDDING_CONFIG.albumCondiviso.driveAppsScriptUrl
 * 7. Esegui `npm run deploy`.
 */

var FOLDER_ID = '1bdDyV-BK4H8O5H1VGcv0280_ACCHTrQk';
var MAX_FILES = 150;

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
      if (mime.indexOf('image/') !== 0) continue;

      var id = file.getId();
      var rawName = file.getName() || 'Ricordo degli invitati';
      var cleanTitle = rawName.replace(/\.[a-zA-Z0-9]{2,5}$/, '').replace(/[_-]+/g, ' ').trim();

      var ownerName = 'Invitato';
      try {
        var owner = file.getOwner();
        if (owner && owner.getName()) {
          ownerName = owner.getName();
        }
      } catch (err) {
        // Ignora se il nome proprietario non è accessibile
      }

      photos.push({
        id: id,
        name: cleanTitle || 'Ricordo del matrimonio',
        author: ownerName,
        createdTime: file.getDateCreated().toISOString(),
        mimeType: mime,
        thumbUrl: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1000',
        url: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1920'
      });
    }

    // Ordina dalla foto più recente alla meno recente
    photos.sort(function (a, b) {
      return b.createdTime.localeCompare(a.createdTime);
    });

    if (photos.length > MAX_FILES) {
      photos = photos.slice(0, MAX_FILES);
    }

    var payload = JSON.stringify({
      ok: true,
      folderId: folderId,
      total: photos.length,
      photos: photos
    });

    return ContentService
      .createTextOutput(payload)
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: false,
        error: String(err)
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
