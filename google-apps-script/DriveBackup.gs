/**
 * CSE-57 Section C Portal — Google Drive Subject Archive & Serial Backup
 * Deploy under: notehub3c2@gmail.com
 *
 * Setup:
 * 1. Log in to https://script.google.com with notehub3c2@gmail.com
 * 2. Create a New Project, paste this entire file, and Save.
 * 3. Click Deploy -> New deployment -> Select type: Web app
 *    - Execute as: Me (notehub3c2@gmail.com)
 *    - Who has access: Anyone
 * 4. Authorize Google Drive access and copy the Web App URL (/exec) into Admin -> Options -> Backup & Drive Archive.
 */

const EXPECTED_ACCOUNT = 'notehub3c2@gmail.com';
const ROOT_FOLDER_NAME = 'CSE-57 Portal Archive';
const MANIFEST_FILE_NAME = '_sync_manifest.json';
const INDEX_FILE_NAME = '00_Subject_Notes_Index.txt';
const FULL_BACKUP_FILE_NAME = 'portal_full_backup.json';

// Optional shared secret: set this OR Script Properties -> SYNC_SECRET in Apps Script.
// When set, every POST request must pass matching body.secret from Admin -> Backup & Drive Archive.
const SYNC_SECRET = '';

function getExpectedSecret() {
  try {
    var propSecret = PropertiesService.getScriptProperties().getProperty('SYNC_SECRET');
    if (propSecret) return String(propSecret).trim();
  } catch (e) {}
  return String(SYNC_SECRET || '').trim();
}

function constantTimeEquals(a, b) {
  var sa = String(a || '');
  var sb = String(b || '');
  if (sa.length !== sb.length) return false;
  var diff = 0;
  for (var i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function sanitizeName(str, fallback) {
  const clean = String(str || fallback || 'Untitled')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (clean || fallback || 'Untitled').slice(0, 90);
}

function padSerial(n) {
  return n < 10 ? '0' + n : String(n);
}

function getOrCreateFolder(parent, name) {
  const safe = sanitizeName(name, 'Folder');
  const it = parent.getFoldersByName(safe);
  if (it.hasNext()) return it.next();
  return parent.createFolder(safe);
}

function getOrCreateRootFolder() {
  const it = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(ROOT_FOLDER_NAME);
}

function upsertTextFile(folder, fileName, content, mimeType) {
  const it = folder.getFilesByName(fileName);
  if (it.hasNext()) {
    const file = it.next();
    file.setContent(content);
    return file;
  }
  return folder.createFile(fileName, content, mimeType || MimeType.PLAIN_TEXT);
}

function loadManifest(folder) {
  const it = folder.getFilesByName(MANIFEST_FILE_NAME);
  if (!it.hasNext()) return {};
  try {
    return JSON.parse(it.next().getBlob().getDataAsString() || '{}') || {};
  } catch (e) {
    return {};
  }
}

function saveManifest(folder, manifest) {
  upsertTextFile(
    folder,
    MANIFEST_FILE_NAME,
    JSON.stringify(manifest, null, 2),
    MimeType.PLAIN_TEXT
  );
}

function isDownloadableFileUrl(url, type) {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  if (url.indexOf('drive.google.com') !== -1 || url.indexOf('docs.google.com') !== -1 || url.indexOf('youtube.com') !== -1 || url.indexOf('youtu.be') !== -1) {
    return false;
  }
  if (type === 'file' || type === 'image' || type === 'upload') return true;
  if (url.indexOf('res.cloudinary.com') !== -1) return true;
  return /\.(pdf|png|jpe?g|webp|gif|docx?|pptx?|xlsx?|zip)(\?|$)/i.test(url);
}

function guessExtension(url, contentType, itemType) {
  const urlMatch = (url || '').match(/\.([a-z0-9]{2,5})(?:[?#]|$)/i);
  if (urlMatch) return '.' + urlMatch[1].toLowerCase();
  const ct = (contentType || '').toLowerCase();
  if (ct.indexOf('pdf') !== -1) return '.pdf';
  if (ct.indexOf('png') !== -1) return '.png';
  if (ct.indexOf('webp') !== -1) return '.webp';
  if (ct.indexOf('gif') !== -1) return '.gif';
  if (ct.indexOf('jpeg') !== -1 || ct.indexOf('jpg') !== -1) return '.jpg';
  if (itemType === 'image') return '.jpg';
  if (itemType === 'file' || itemType === 'upload') return '.pdf';
  return '';
}

function syncSingleCategory(rootFolder, categoryKey, folderTitle, items) {
  const folderName = sanitizeName(folderTitle || categoryKey, categoryKey);
  const subjectFolder = getOrCreateFolder(rootFolder, folderName);
  const manifest = loadManifest(subjectFolder);
  const list = Array.isArray(items) ? items : [];

  const indexLines = [
    '====================================================',
    'Subject / Category: ' + folderName + ' (' + categoryKey + ')',
    'Total Items: ' + list.length,
    'Last Synced: ' + new Date().toISOString(),
    '====================================================',
    ''
  ];

  let syncedFiles = 0;
  let skippedExisting = 0;
  let errors = [];

  for (var i = 0; i < list.length; i++) {
    var raw = list[i];
    var serial = padSerial(i + 1);
    var type = typeof raw === 'string' ? 'link' : (raw.type || 'link');
    var title = typeof raw === 'string' ? (folderName + ' #' + serial) : (raw.title || raw.label || raw.name || (folderName + ' #' + serial));
    var content = typeof raw === 'string' ? raw : (raw.content || raw.file || raw.link || raw.code || '');

    indexLines.push('[' + serial + '] ' + title + ' (' + type.toUpperCase() + ')');
    indexLines.push('     ' + content);
    indexLines.push('');

    if (!isDownloadableFileUrl(content, type)) {
      continue;
    }

    try {
      var existingId = manifest[content];
      var existingFile = null;
      if (existingId) {
        try {
          var f = DriveApp.getFileById(existingId);
          if (f && !f.isTrashed()) existingFile = f;
        } catch (err) {
          existingFile = null;
        }
      }

      if (existingFile) {
        var existingExt = guessExtension(content, existingFile.getMimeType(), type);
        var targetExistingName = serial + '_' + sanitizeName(title, 'File') + existingExt;
        if (existingFile.getName() !== targetExistingName) {
          existingFile.setName(targetExistingName);
        }
        skippedExisting++;
        continue;
      }

      var resp = UrlFetchApp.fetch(content, { muteHttpExceptions: true, followRedirects: true });
      var code = resp.getResponseCode();
      if (code >= 200 && code < 300) {
        var blob = resp.getBlob();
        var ct = (blob.getContentType() || '').toLowerCase();
        if (ct.indexOf('text/html') !== -1) {
          errors.push(serial + '_' + title + ': URL returned webpage instead of file (saved in index)');
          continue;
        }
        var ext = guessExtension(content, ct, type);
        var fileName = serial + '_' + sanitizeName(title, 'File') + ext;
        blob.setName(fileName);
        var created = subjectFolder.createFile(blob);
        manifest[content] = created.getId();
        syncedFiles++;
      } else {
        errors.push(serial + '_' + title + ': HTTP ' + code);
      }
    } catch (err) {
      errors.push(serial + '_' + title + ': ' + err.message);
    }
  }

  upsertTextFile(subjectFolder, INDEX_FILE_NAME, indexLines.join('\n'), MimeType.PLAIN_TEXT);
  saveManifest(subjectFolder, manifest);

  return {
    category: categoryKey,
    folder: folderName,
    totalItems: list.length,
    newFilesSaved: syncedFiles,
    existingFilesChecked: skippedExisting,
    errors: errors
  };
}

function doGet(e) {
  try {
    var activeEmail = '';
    try {
      activeEmail = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || '';
    } catch (err) {}

    var rootFolder = getOrCreateRootFolder();
    return jsonResponse({
      success: true,
      account: activeEmail || 'Authorized Google Account',
      expectedAccount: EXPECTED_ACCOUNT,
      matchesExpected: !activeEmail || activeEmail.toLowerCase() === EXPECTED_ACCOUNT.toLowerCase(),
      secretProtected: Boolean(getExpectedSecret()),
      rootFolder: rootFolder.getName(),
      rootFolderUrl: rootFolder.getUrl()
    });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

function doPost(e) {
  try {
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(rawBody);
    var expectedSecret = getExpectedSecret();
    if (expectedSecret && !constantTimeEquals(body.secret, expectedSecret)) {
      return jsonResponse({ success: false, error: 'Unauthorized: invalid or missing Drive sync secret' });
    }
    var action = body.action || 'syncCategory';
    var rootFolder = getOrCreateRootFolder();

    if (action === 'syncCategory') {
      var res = syncSingleCategory(rootFolder, body.category, body.folderName, body.items || []);
      return jsonResponse({
        success: true,
        result: res,
        rootFolderUrl: rootFolder.getUrl()
      });
    }

    if (action === 'syncFullBackup') {
      var portalData = body.portalData || {};
      var folderNames = body.folderNames || {};
      var results = [];

      Object.keys(portalData).forEach(function (catKey) {
        if (!Array.isArray(portalData[catKey])) return;
        var title = folderNames[catKey] || catKey;
        results.push(syncSingleCategory(rootFolder, catKey, title, portalData[catKey]));
      });

      if (body.fullSnapshot) {
        upsertTextFile(
          rootFolder,
          FULL_BACKUP_FILE_NAME,
          JSON.stringify(body.fullSnapshot, null, 2),
          MimeType.PLAIN_TEXT
        );
      }

      return jsonResponse({
        success: true,
        results: results,
        rootFolderUrl: rootFolder.getUrl()
      });
    }

    return jsonResponse({ success: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}
