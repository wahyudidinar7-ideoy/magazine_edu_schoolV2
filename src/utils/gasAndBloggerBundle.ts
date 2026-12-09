// Complete zero-Firebase Google Apps Script (Code.gs) & Blogger HTML/CSS/JS Frontend Kit

export const SHEETS_SCHEMA: Array<{ name: string; columns: string[]; purpose: string }> = [
  {
    name: 'Projects',
    columns: ['id', 'magazineName', 'schoolName', 'schoolAddress', 'educationLevel', 'academicYear', 'editionNumber', 'publishMonth', 'mainTheme', 'tagline', 'picName', 'editorialTeam', 'startDate', 'targetDate', 'status', 'designTemplate', 'archived', 'driveFolderId', 'createdAt', 'updatedAt'],
    purpose: 'Master identitas proyek majalah sekolah',
  },
  {
    name: 'Editions',
    columns: ['id', 'projectId', 'editionNumber', 'publishMonth', 'academicYear', 'totalPages', 'status', 'createdAt', 'updatedAt'],
    purpose: 'Pelacakan edisi per tahun pelajaran',
  },
  {
    name: 'Pages',
    columns: ['id', 'projectId', 'pageNumber', 'title', 'sectionId', 'locked', 'backgroundColor', 'elementsJson', 'updatedAt'],
    purpose: 'Kanvas halaman & koordinat elemen layout JSON',
  },
  {
    name: 'Sections',
    columns: ['id', 'projectId', 'order', 'category', 'title', 'pageCount', 'description', 'targetMaterial', 'linkedArticleIdsJson', 'updatedAt'],
    purpose: 'Perencanaan 28 kategori rubrik & alokasi halaman',
  },
  {
    name: 'Articles',
    columns: ['id', 'projectId', 'sectionId', 'title', 'subtitle', 'author', 'style', 'content', 'wordCount', 'status', 'editorialNote', 'updatedAt'],
    purpose: 'Bank naskah artikel, berita, puisi, dan cerpen',
  },
  {
    name: 'MediaLibrary',
    columns: ['id', 'projectId', 'name', 'category', 'folder', 'caption', 'photographer', 'driveFileId', 'driveUrl', 'widthPx', 'heightPx', 'sizeBytes', 'createdAt'],
    purpose: 'Indeks foto kegiatan, guru, siswa & aset Drive',
  },
  {
    name: 'Templates',
    columns: ['id', 'name', 'category', 'layoutPreset', 'templateConfigJson', 'reusable', 'createdAt'],
    purpose: 'Template desain & preset tata letak reusable',
  },
  {
    name: 'PrintSpecifications',
    columns: ['id', 'projectId', 'paperSize', 'customWidthMm', 'customHeightMm', 'orientation', 'marginTopMm', 'marginBottomMm', 'marginLeftMm', 'marginRightMm', 'bleedMm', 'safeAreaMm', 'colorMode', 'targetDpi', 'finalLocked', 'updatedAt'],
    purpose: 'Spesifikasi teknis ukuran kertas, margin, bleed & prepress',
  },
  {
    name: 'ProductionWorkflow',
    columns: ['id', 'projectId', 'stepNumber', 'name', 'status', 'progress', 'targetDate', 'notes', 'linkedFile', 'checklistJson', 'updatedAt'],
    purpose: '13 tahap alur produksi cetak dari perencanaan hingga arsip',
  },
  {
    name: 'ProductionCosts',
    columns: ['id', 'projectId', 'copies', 'interiorPaper', 'coverPaper', 'interiorPricePerPage', 'coverPricePerCopy', 'bindingType', 'bindingCostPerCopy', 'finishingCost', 'extraCost', 'estimatedTotal', 'actualTotalCost', 'updatedAt'],
    purpose: 'Kalkulator estimasi dan realisasi biaya cetak',
  },
  {
    name: 'PrintOrders',
    columns: ['id', 'projectId', 'printerVendor', 'copies', 'orderDate', 'expectedDelivery', 'status', 'notes', 'updatedAt'],
    purpose: 'Catatan pemesanan cetak ke percetakan fisik',
  },
  {
    name: 'Proofing',
    columns: ['id', 'projectId', 'approved', 'approvalNote', 'approvedDate', 'checklistJson', 'updatedAt'],
    purpose: 'Checklist pemeriksaan & persetujuan proof sebelum cetak',
  },
  {
    name: 'QualityControl',
    columns: ['id', 'projectId', 'inspectorName', 'sampleChecked', 'passed', 'defectNotes', 'checkedAt'],
    purpose: 'Log pemeriksaan hasil cetak fisik & penjilidan',
  },
  {
    name: 'RevisionHistory',
    columns: ['id', 'projectId', 'timestamp', 'module', 'summary'],
    purpose: 'Riwayat revisi dan log aktivitas redaksi',
  },
  {
    name: 'Archives',
    columns: ['id', 'projectId', 'magazineName', 'year', 'editionNumber', 'theme', 'driveArchiveFolderId', 'snapshotJsonUrl', 'archivedAt'],
    purpose: 'Arsip proyek selesai & tautan paket arsip Google Drive',
  },
  {
    name: 'Settings',
    columns: ['key', 'value', 'updatedAt'],
    purpose: 'Konfigurasi studio pribadi (tanpa kredensial rahasia)',
  },
];

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * MAGAZINE EDU SCHOOL — Backend Google Apps Script (Tanpa Firebase)
 * Database: Google Sheets (16 Tabel Relasional)
 * Storage: Google Drive (Struktur Folder Otomatis)
 * AI Opsional: Gemini API melalui Script Properties (GEMINI_API_KEY)
 */

var ROOT_FOLDER_NAME = 'MAGAZINE EDU SCHOOL';

var SHEET_SCHEMAS = ${JSON.stringify(
  SHEETS_SCHEMA.reduce<Record<string, string[]>>((acc, s) => {
    acc[s.name] = s.columns;
    return acc;
  }, {}),
  null,
  2
)};

/**
 * Jalankan fungsi ini SATU KALI dari editor Apps Script untuk membuat seluruh 16 sheet
 * dan folder induk Google Drive secara otomatis.
 */
function setupStudioEnvironment() {
  var ss = getOrCreateSpreadsheet_();
  var sheetNames = Object.keys(SHEET_SCHEMAS);
  sheetNames.forEach(function(name) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    var headers = SHEET_SCHEMAS[name];
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F1F5F9');
      sheet.setFrozenRows(1);
    }
  });
  var rootFolder = getOrCreateFolder_(DriveApp.getRootFolder(), ROOT_FOLDER_NAME);
  getOrCreateFolder_(rootFolder, 'Templates');
  getOrCreateFolder_(rootFolder, 'Backup');
  Logger.log('Inisialisasi selesai. Spreadsheet ID: ' + ss.getId() + ' | Drive Folder ID: ' + rootFolder.getId());
  return {
    spreadsheetId: ss.getId(),
    spreadsheetUrl: ss.getUrl(),
    rootFolderId: rootFolder.getId()
  };
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'health';
  try {
    if (action === 'health') {
      return jsonResponse_({
        ok: true,
        app: 'MAGAZINE EDU SCHOOL',
        aiConfigured: Boolean(PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY')),
        timestamp: new Date().toISOString()
      });
    }
    if (action === 'init') {
      return jsonResponse_({ ok: true, data: setupStudioEnvironment() });
    }
    if (action === 'listProjects') {
      return jsonResponse_({ ok: true, projects: readTable_('Projects') });
    }
    if (action === 'loadProject') {
      var projectId = e.parameter.projectId;
      if (!projectId) throw new Error('projectId wajib diisi');
      return jsonResponse_({ ok: true, project: loadFullProject_(projectId) });
    }
    if (action === 'backupAll') {
      return jsonResponse_({ ok: true, backup: exportFullBackup_() });
    }
    return jsonResponse_({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    var action = body.action || '';

    if (action === 'saveProjectBundle') {
      if (!body.project || !body.project.id) throw new Error('Data project tidak valid.');
      var res = saveProjectBundle_(body.project);
      return jsonResponse_({ ok: true, result: res });
    }

    if (action === 'ensureDriveFolders') {
      var folders = ensureProjectDriveFolders_(body.year || '2026', body.edition || 'Edisi 01');
      return jsonResponse_({ ok: true, folders: folders });
    }

    if (action === 'uploadMedia') {
      var uploaded = uploadFileToDrive_(body);
      return jsonResponse_({ ok: true, file: uploaded });
    }

    if (action === 'aiWrite') {
      var aiResult = callOptionalGemini_(body);
      return jsonResponse_({ ok: true, result: aiResult });
    }

    if (action === 'createBackup') {
      var backupFile = saveBackupToDrive_();
      return jsonResponse_({ ok: true, backupFile: backupFile });
    }

    return jsonResponse_({ ok: false, error: 'Action POST tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SPREADSHEET_ID');
  if (ssId) {
    try { return SpreadsheetApp.openById(ssId); } catch (e) {}
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    props.setProperty('SPREADSHEET_ID', active.getId());
    return active;
  }
  var created = SpreadsheetApp.create('MAGAZINE EDU SCHOOL - DATABASE');
  props.setProperty('SPREADSHEET_ID', created.getId());
  return created;
}

function getOrCreateFolder_(parent, name) {
  var safeName = String(name).replace(/[\\\\/:*?"<>|]/g, '_');
  var iter = parent.getFoldersByName(safeName);
  if (iter.hasNext()) return iter.next();
  return parent.createFolder(safeName);
}

function ensureProjectDriveFolders_(year, edition) {
  var root = getOrCreateFolder_(DriveApp.getRootFolder(), ROOT_FOLDER_NAME);
  var yearFolder = getOrCreateFolder_(root, String(year));
  var editionFolder = getOrCreateFolder_(yearFolder, String(edition));
  var subNames = [
    '01_Identitas', '02_Artikel', '03_Foto', '04_Ilustrasi',
    '05_Desain', '06_Proof', '07_Final_Print', '08_Laporan'
  ];
  var subfolders = {};
  subNames.forEach(function(sub) {
    subfolders[sub] = getOrCreateFolder_(editionFolder, sub).getId();
  });
  return {
    rootId: root.getId(),
    yearId: yearFolder.getId(),
    editionId: editionFolder.getId(),
    subfolders: subfolders
  };
}

function uploadFileToDrive_(body) {
  var maxBytes = 10 * 1024 * 1024; // Batas aman 10 MB per file
  var base64Data = String(body.base64Data || '');
  var raw = Utilities.base64Decode(base64Data.indexOf(',') > -1 ? base64Data.split(',')[1] : base64Data);
  if (raw.length > maxBytes) throw new Error('Ukuran file melebihi batas 10 MB.');

  var safeName = String(body.fileName || 'file_majalah').replace(/[^a-zA-Z0-9._-]/g, '_');
  var mimeType = body.mimeType || 'image/png';
  var folders = ensureProjectDriveFolders_(body.year || '2026', body.edition || 'Edisi 01');
  var targetFolderId = folders.subfolders[body.subfolder || '03_Foto'] || folders.editionId;
  var folder = DriveApp.getFolderById(targetFolderId);
  var blob = Utilities.newBlob(raw, mimeType, safeName);
  var file = folder.createFile(blob);
  return {
    fileId: file.getId(),
    name: file.getName(),
    url: file.getUrl()
  };
}

function upsertRow_(sheetName, keyCol, keyVal, rowObj) {
  var ss = getOrCreateSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    setupStudioEnvironment();
    sheet = ss.getSheetByName(sheetName);
  }
  var headers = SHEET_SCHEMAS[sheetName];
  var values = sheet.getDataRange().getValues();
  var keyIdx = headers.indexOf(keyCol);
  var rowValues = headers.map(function(h) {
    var val = rowObj[h];
    if (val === undefined || val === null) return '';
    return typeof val === 'object' ? JSON.stringify(val) : val;
  });

  for (var r = 1; r < values.length; r++) {
    if (String(values[r][keyIdx]) === String(keyVal)) {
      sheet.getRange(r + 1, 1, 1, headers.length).setValues([rowValues]);
      return;
    }
  }
  sheet.appendRow(rowValues);
}

function readTable_(sheetName) {
  var ss = getOrCreateSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  return data.slice(1).map(function(row) {
    var obj = {};
    headers.forEach(function(h, idx) { obj[h] = row[idx]; });
    return obj;
  });
}

function saveProjectBundle_(project) {
  var now = new Date().toISOString();
  var year = (project.publishMonth || '2026').match(/20\\d{2}/) ? (project.publishMonth.match(/20\\d{2}/)[0]) : '2026';
  var folders = ensureProjectDriveFolders_(year, project.editionNumber || 'Edisi 01');

  upsertRow_('Projects', 'id', project.id, Object.assign({}, project, {
    driveFolderId: folders.editionId,
    updatedAt: now
  }));

  if (Array.isArray(project.pages)) {
    project.pages.forEach(function(p) {
      upsertRow_('Pages', 'id', p.id, {
        id: p.id,
        projectId: project.id,
        pageNumber: p.pageNumber,
        title: p.title,
        sectionId: p.sectionId || '',
        locked: Boolean(p.locked),
        backgroundColor: p.backgroundColor,
        elementsJson: JSON.stringify(p.elements || []),
        updatedAt: now
      });
    });
  }

  if (Array.isArray(project.sections)) {
    project.sections.forEach(function(s) {
      upsertRow_('Sections', 'id', s.id, {
        id: s.id,
        projectId: project.id,
        order: s.order,
        category: s.category,
        title: s.title,
        pageCount: s.pageCount,
        description: s.description,
        targetMaterial: s.targetMaterial,
        linkedArticleIdsJson: JSON.stringify(s.linkedArticleIds || []),
        updatedAt: now
      });
    });
  }

  if (Array.isArray(project.articles)) {
    project.articles.forEach(function(a) {
      upsertRow_('Articles', 'id', a.id, Object.assign({}, a, { projectId: project.id, updatedAt: now }));
    });
  }

  upsertRow_('PrintSpecifications', 'id', 'spec-' + project.id, Object.assign({}, project.pageSpec, project.printSpec, {
    id: 'spec-' + project.id,
    projectId: project.id,
    updatedAt: now
  }));

  upsertRow_('RevisionHistory', 'id', 'rev-' + Date.now(), {
    id: 'rev-' + Date.now(),
    projectId: project.id,
    timestamp: now,
    module: 'Sinkronisasi',
    summary: 'Sinkronisasi paket proyek ke Google Sheets & Google Drive.'
  });

  return { projectId: project.id, folders: folders, syncedAt: now };
}

function loadFullProject_(projectId) {
  var projects = readTable_('Projects').filter(function(p) { return p.id === projectId; });
  if (!projects.length) throw new Error('Proyek tidak ditemukan.');
  var pages = readTable_('Pages').filter(function(p) { return p.projectId === projectId; }).map(function(p) {
    p.elements = p.elementsJson ? JSON.parse(p.elementsJson) : [];
    return p;
  });
  var sections = readTable_('Sections').filter(function(s) { return s.projectId === projectId; });
  var articles = readTable_('Articles').filter(function(a) { return a.projectId === projectId; });
  return { project: projects[0], pages: pages, sections: sections, articles: articles };
}

function exportFullBackup_() {
  var dump = {};
  Object.keys(SHEET_SCHEMAS).forEach(function(name) {
    dump[name] = readTable_(name);
  });
  return { exportedAt: new Date().toISOString(), tables: dump };
}

function saveBackupToDrive_() {
  var root = getOrCreateFolder_(DriveApp.getRootFolder(), ROOT_FOLDER_NAME);
  var backupFolder = getOrCreateFolder_(root, 'Backup');
  var payload = JSON.stringify(exportFullBackup_(), null, 2);
  var fileName = 'Backup_Magazine_Edu_School_' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd_HHmmss') + '.json';
  var file = backupFolder.createFile(fileName, payload, 'application/json');
  return { fileId: file.getId(), fileName: file.getName(), url: file.getUrl() };
}

function callOptionalGemini_(req) {
  var apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    return {
      mode: 'no-ai-fallback',
      title: req.topic || 'Draf Artikel Sekolah',
      body: 'API AI belum diatur pada Script Properties. Anda tetap dapat menulis dan menyunting artikel secara manual.'
    };
  }
  var endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey);
  var prompt = 'Anda editor majalah sekolah berbahasa Indonesia. Jaga keaslian karya siswa & jangan mengarang fakta sekolah. Tugas: ' + (req.task || 'Membuat artikel') + ' | Gaya: ' + (req.style || 'Edukatif') + ' | Topik: ' + (req.topic || '');
  var resp = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    muteHttpExceptions: true
  });
  var json = JSON.parse(resp.getContentText());
  var text = (json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts[0].text) || '';
  return { mode: 'gemini-gas', title: req.topic || 'Hasil AI', body: text };
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
`;

export const BLOGGER_EMBED_HTML = `<!-- ============================================================
  MAGAZINE EDU SCHOOL — BLOGGER HOSTED EDITION (HTML5 + CSS3 + JS)
  Tempelkan seluruh kode ini pada Halaman Statis Blogger (Mode HTML)
  Tanpa Firebase · Terhubung ke Google Apps Script Web App Anda
============================================================ -->
<div id="mes-blogger-studio" style="font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:#f8fafc;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;">
  <style>
    #mes-blogger-studio * { box-sizing: border-box; }
    .mes-header { background:#0f172a; color:#fff; padding:16px 24px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; }
    .mes-title { font-size:18px; font-weight:700; margin:0; }
    .mes-sub { font-size:12px; color:#94a3b8; margin:2px 0 0; }
    .mes-shell { display:grid; grid-template-columns:240px 1fr; min-height:620px; }
    .mes-nav { background:#fff; border-right:1px solid #e2e8f0; padding:16px; display:flex; flex-direction:column; gap:6px; }
    .mes-nav button { text-align:left; background:transparent; border:1px solid transparent; padding:10px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600; color:#334155; }
    .mes-nav button.active { background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; }
    .mes-main { padding:24px; overflow:auto; }
    .mes-card { background:#fff; border:1px solid #e2e8f0; border-radius:8px; padding:18px; margin-bottom:16px; }
    .mes-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:12px; margin-bottom:16px; }
    .mes-kpi { background:#fff; border:1px solid #e2e8f0; border-radius:8px; padding:14px; }
    .mes-kpi small { color:#64748b; display:block; font-size:12px; }
    .mes-kpi strong { font-size:22px; display:block; margin-top:4px; font-variant-numeric:tabular-nums; }
    .mes-btn { background:#1d4ed8; color:#fff; border:none; padding:9px 16px; border-radius:6px; font-size:13px; font-weight:600; cursor:pointer; }
    .mes-btn-sec { background:#f1f5f9; color:#0f172a; border:1px solid #cbd5e1; padding:9px 14px; border-radius:6px; font-size:13px; font-weight:600; cursor:pointer; }
    .mes-input { width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px; margin-top:4px; margin-bottom:10px; }
    .mes-canvas-wrap { display:flex; justify-content:center; padding:24px; background:#e2e8f0; border-radius:8px; }
    .mes-page { width:420px; height:594px; background:#fff; position:relative; box-shadow:0 8px 24px rgba(15,23,42,.15); overflow:hidden; }
    @media (max-width:860px) { .mes-shell { grid-template-columns:1fr; } }
  </style>

  <div class="mes-header">
    <div>
      <h2 class="mes-title">MAGAZINE EDU SCHOOL</h2>
      <p class="mes-sub">Personal School Magazine Production Studio · Blogger + Google Apps Script</p>
    </div>
    <div style="display:flex;gap:8px;">
      <button class="mes-btn-sec" onclick="mesSyncGas()">Sinkronisasi Sheets/Drive</button>
      <button class="mes-btn" onclick="window.print()">Cetak / Simpan PDF Proof</button>
    </div>
  </div>

  <div class="mes-shell">
    <aside class="mes-nav">
      <button class="active" onclick="mesTab('dash', this)">Dashboard Produksi</button>
      <button onclick="mesTab('proj', this)">Proyek & Identitas</button>
      <button onclick="mesTab('editor', this)">Editor Halaman Visual</button>
      <button onclick="mesTab('cost', this)">Kalkulator Biaya Cetak</button>
      <button onclick="mesTab('cfg', this)">Koneksi Google Apps Script</button>
    </aside>

    <main class="mes-main">
      <section id="tab-dash" class="mes-tab">
        <div class="mes-grid">
          <div class="mes-kpi"><small>Proyek Aktif</small><strong id="kpi-proj">1</strong></div>
          <div class="mes-kpi"><small>Jumlah Halaman</small><strong id="kpi-pages">16</strong></div>
          <div class="mes-kpi"><small>Artikel Tersimpan</small><strong id="kpi-art">6</strong></div>
          <div class="mes-kpi"><small>Status Cetak</small><strong>Proofing</strong></div>
        </div>
        <div class="mes-card">
          <h3 style="margin-top:0;">Proyek Contoh: Sekolahku, Kreativitas dan Prestasi</h3>
          <p style="font-size:13px;color:#475569;">Antarmuka Blogger ini menyimpan data lokal di browser sekaligus mendukung sinkronisasi dua arah ke Google Sheets (16 sheet) dan Google Drive melalui Web App Google Apps Script.</p>
        </div>
      </section>

      <section id="tab-proj" class="mes-tab" style="display:none;">
        <div class="mes-card">
          <h3 style="margin-top:0;">Identitas Majalah Sekolah</h3>
          <label>Nama Majalah<input id="f-mag" class="mes-input" value="GENIUS EDUKASI"></label>
          <label>Nama Sekolah<input id="f-sch" class="mes-input" value="SMP Harapan Nusantara"></label>
          <label>Tema Utama<input id="f-thm" class="mes-input" value="Sekolahku, Kreativitas dan Prestasi"></label>
          <button class="mes-btn" onclick="mesSaveLocal()">Simpan Identitas</button>
        </div>
      </section>

      <section id="tab-editor" class="mes-tab" style="display:none;">
        <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
          <button class="mes-btn" onclick="mesAddText()">+ Tambah Kotak Teks</button>
          <button class="mes-btn-sec" onclick="mesPrevPage()">Halaman Sebelumnya</button>
          <span id="mes-page-ind" style="align-self:center;font-size:13px;font-weight:600;">Halaman 1 / 16</span>
          <button class="mes-btn-sec" onclick="mesNextPage()">Halaman Berikutnya</button>
        </div>
        <div class="mes-canvas-wrap">
          <div id="mes-canvas" class="mes-page"></div>
        </div>
      </section>

      <section id="tab-cost" class="mes-tab" style="display:none;">
        <div class="mes-card">
          <h3 style="margin-top:0;">Kalkulator Biaya Cetak Fisik</h3>
          <label>Jumlah Eksemplar<input id="c-qty" type="number" class="mes-input" value="250" oninput="mesCalcCost()"></label>
          <label>Jumlah Halaman<input id="c-pgs" type="number" class="mes-input" value="16" oninput="mesCalcCost()"></label>
          <label>Harga Cetak Isi / Halaman (Rp)<input id="c-ipp" type="number" class="mes-input" value="1100" oninput="mesCalcCost()"></label>
          <p id="c-result" style="font-size:15px;font-weight:700;color:#1d4ed8;">Estimasi Total: Rp 4.400.000</p>
        </div>
      </section>

      <section id="tab-cfg" class="mes-tab" style="display:none;">
        <div class="mes-card">
          <h3 style="margin-top:0;">Koneksi Google Apps Script Web App</h3>
          <label>URL Deployment Web App (https://script.google.com/macros/s/.../exec)
            <input id="f-gas" class="mes-input" placeholder="Tempel URL Web App Apps Script di sini">
          </label>
          <button class="mes-btn" onclick="mesSaveGasUrl()">Simpan & Uji Koneksi</button>
          <p id="gas-status" style="font-size:12px;color:#475569;margin-top:10px;"></p>
        </div>
      </section>
    </main>
  </div>

  <script>
    (function() {
      var state = JSON.parse(localStorage.getItem('mes_blogger_state') || 'null') || {
        gasUrl: '',
        pageIdx: 0,
        pages: Array.from({length:16}, function(_, i) {
          return { num: i+1, elements: [{ id:'t'+i, x:30, y:40, text: i===0 ? 'GENIUS EDUKASI\\nSekolahku, Kreativitas dan Prestasi' : 'Halaman ' + (i+1) + ' — Area Konten Majalah' }] };
        })
      };

      window.mesTab = function(id, btn) {
        document.querySelectorAll('#mes-blogger-studio .mes-tab').forEach(function(el) { el.style.display = 'none'; });
        document.getElementById('tab-' + id).style.display = 'block';
        document.querySelectorAll('#mes-blogger-studio .mes-nav button').forEach(function(b) { b.classList.remove('active'); });
        if (btn) btn.classList.add('active');
        if (id === 'editor') renderCanvas();
      };

      function renderCanvas() {
        var canvas = document.getElementById('mes-canvas');
        var pg = state.pages[state.pageIdx];
        document.getElementById('mes-page-ind').textContent = 'Halaman ' + pg.num + ' / ' + state.pages.length;
        canvas.innerHTML = '';
        pg.elements.forEach(function(el) {
          var div = document.createElement('div');
          div.contentEditable = true;
          div.textContent = el.text;
          div.style.cssText = 'position:absolute;left:' + el.x + 'px;top:' + el.y + 'px;width:360px;padding:8px;border:1px dashed #94a3b8;font-size:15px;line-height:1.5;white-space:pre-wrap;cursor:move;';
          div.oninput = function() { el.text = div.textContent; saveState(); };
          canvas.appendChild(div);
        });
      }

      window.mesAddText = function() {
        state.pages[state.pageIdx].elements.push({ id: 'e' + Date.now(), x: 30, y: 120, text: 'Klik untuk menyunting teks artikel...' });
        saveState();
        renderCanvas();
      };
      window.mesPrevPage = function() { if (state.pageIdx > 0) { state.pageIdx--; renderCanvas(); } };
      window.mesNextPage = function() { if (state.pageIdx < state.pages.length - 1) { state.pageIdx++; renderCanvas(); } };
      window.mesSaveLocal = function() { saveState(); alert('Identitas disimpan di browser.'); };
      window.mesCalcCost = function() {
        var q = Number(document.getElementById('c-qty').value || 0);
        var p = Number(document.getElementById('c-pgs').value || 0);
        var ipp = Number(document.getElementById('c-ipp').value || 0);
        var total = q * p * ipp;
        document.getElementById('c-result').textContent = 'Estimasi Total Isi: Rp ' + total.toLocaleString('id-ID');
      };
      window.mesSaveGasUrl = function() {
        state.gasUrl = document.getElementById('f-gas').value.trim();
        saveState();
        if (!state.gasUrl) return;
        fetch(state.gasUrl + '?action=health').then(function(r){ return r.json(); }).then(function(d){
          document.getElementById('gas-status').textContent = d.ok ? 'Terhubung ke Google Apps Script!' : 'Gagal terhubung.';
        }).catch(function(e){ document.getElementById('gas-status').textContent = 'Error: ' + e.message; });
      };
      window.mesSyncGas = function() {
        if (!state.gasUrl) { alert('Atur URL Google Apps Script di menu Koneksi terlebih dahulu.'); return; }
        fetch(state.gasUrl, {
          method: 'POST',
          body: JSON.stringify({ action: 'saveProjectBundle', project: { id: 'blogger-proj-1', magazineName: document.getElementById('f-mag').value, schoolName: document.getElementById('f-sch').value, mainTheme: document.getElementById('f-thm').value, pages: state.pages } })
        }).then(function(r){ return r.json(); }).then(function(d){
          alert(d.ok ? 'Berhasil disinkronkan ke Google Sheets & Google Drive!' : ('Gagal: ' + d.error));
        });
      };
      function saveState() { localStorage.setItem('mes_blogger_state', JSON.stringify(state)); }
      document.getElementById('f-gas').value = state.gasUrl || '';
    })();
  </script>
</div>`;
