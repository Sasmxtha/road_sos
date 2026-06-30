// ================================================================
//  RoadSOS — Medical Documents Module (medical-docs.js)
//  Encrypted doc storage (IndexedDB + AES-256-GCM)
//  QR code generation for medical snapshots
//  Medical view (QR scan landing page)
// ================================================================

const DB_NAME = 'RoadSOS_MedicalDocs';
const STORE_NAME = 'documents';
const DB_VERSION = 1;
const MAX_FILES = 20;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
const CATEGORIES = [
  'Lab Report', 'Prescription', 'X-Ray', 'MRI/CT Scan',
  'Discharge Summary', 'Insurance', 'Vaccination', 'Other'
];

let _toastFn = (msg, type) => console.log(`[${type}] ${msg}`);

export { CATEGORIES };

// ── Initialize ───────────────────────────────────────────────────

export function initMedicalDocs({ toast }) {
  _toastFn = toast || _toastFn;
  checkMedicalViewParam();
}

// ── IndexedDB Wrapper ────────────────────────────────────────────

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveDocToDB(id, encryptedData) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ id, data: encryptedData });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getDocFromDB(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result?.data || null);
    req.onerror = () => reject(req.error);
  });
}

async function deleteDocFromDB(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ── Encryption (AES-256-GCM) ─────────────────────────────────────

async function getEncryptionKey() {
  const token = localStorage.getItem('sb-access-token') || 'fallback_local_secret_token';
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw', encoder.encode(token), { name: 'PBKDF2' }, false, ['deriveBits', 'deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: encoder.encode('RoadSOS_Docs_Salt_v1'), iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptFile(arrayBuffer) {
  const key = await getEncryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, arrayBuffer);
  return { iv: Array.from(iv), ciphertext: Array.from(new Uint8Array(encrypted)) };
}

async function decryptFile(encryptedObj) {
  const key = await getEncryptionKey();
  const iv = new Uint8Array(encryptedObj.iv);
  const ciphertext = new Uint8Array(encryptedObj.ciphertext);
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
  return decrypted;
}

// ── Document Metadata (localStorage) ─────────────────────────────

function getDocsMeta() {
  try { return JSON.parse(localStorage.getItem('roadsos_docs_meta') || '[]'); }
  catch { return []; }
}

function saveDocsMeta(meta) {
  localStorage.setItem('roadsos_docs_meta', JSON.stringify(meta));
}

function generateId() {
  return 'doc_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
}

// ── Public API ───────────────────────────────────────────────────

/**
 * Upload and encrypt a document.
 * @param {File} file
 * @param {{ name: string, category: string, notes?: string }} metadata
 */
export async function uploadDocument(file, metadata) {
  // Validate
  const docs = getDocsMeta();
  if (docs.length >= MAX_FILES) {
    throw new Error(`Maximum ${MAX_FILES} documents allowed. Please delete some first.`);
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB.`);
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Invalid file type. Allowed: PDF, JPG, PNG.');
  }

  // Read file
  const arrayBuffer = await file.arrayBuffer();

  // Encrypt
  const encrypted = await encryptFile(arrayBuffer);

  // Save to IndexedDB
  const id = generateId();
  await saveDocToDB(id, encrypted);

  // Save metadata
  const docMeta = {
    id,
    name: metadata.name || file.name,
    category: metadata.category || 'Other',
    notes: metadata.notes || '',
    fileName: file.name,
    fileType: file.type,
    fileSize: file.size,
    uploadedAt: new Date().toISOString()
  };
  docs.push(docMeta);
  saveDocsMeta(docs);

  return docMeta;
}

/**
 * Get all document metadata.
 */
export function getDocuments() {
  return getDocsMeta();
}

/**
 * Get a decrypted document file as Blob.
 */
export async function getDocumentFile(id) {
  const encrypted = await getDocFromDB(id);
  if (!encrypted) throw new Error('Document not found');
  const decrypted = await decryptFile(encrypted);
  const meta = getDocsMeta().find(d => d.id === id);
  return new Blob([decrypted], { type: meta?.fileType || 'application/octet-stream' });
}

/**
 * Delete a document.
 */
export async function deleteDocument(id) {
  await deleteDocFromDB(id);
  const docs = getDocsMeta().filter(d => d.id !== id);
  saveDocsMeta(docs);
}

// ── Document Viewer ──────────────────────────────────────────────

export async function openDocViewer(id) {
  const modal = document.getElementById('doc-viewer-modal');
  const content = document.getElementById('doc-viewer-content');
  const titleEl = document.getElementById('doc-viewer-title');
  if (!modal || !content) return;

  const meta = getDocsMeta().find(d => d.id === id);
  if (!meta) { _toastFn('Document not found', 'error'); return; }

  if (titleEl) titleEl.textContent = meta.name;
  content.innerHTML = '<div class="doc-viewer-loading"><div class="doc-viewer-spinner"></div><p>Decrypting…</p></div>';
  modal.classList.remove('hidden');

  try {
    const blob = await getDocumentFile(id);
    const url = URL.createObjectURL(blob);

    if (meta.fileType.startsWith('image/')) {
      content.innerHTML = `<img src="${url}" alt="${meta.name}" class="doc-viewer-img" />`;
    } else if (meta.fileType === 'application/pdf') {
      content.innerHTML = `<iframe src="${url}" class="doc-viewer-pdf" title="${meta.name}"></iframe>`;
    } else {
      content.innerHTML = '<p style="color:var(--text-2);text-align:center;padding:40px;">Preview not available for this file type.</p>';
    }
  } catch (e) {
    content.innerHTML = `<p style="color:var(--red);text-align:center;padding:40px;">Failed to decrypt document: ${e.message}</p>`;
  }
}

export function closeDocViewer() {
  const modal = document.getElementById('doc-viewer-modal');
  if (modal) modal.classList.add('hidden');
  const content = document.getElementById('doc-viewer-content');
  if (content) content.innerHTML = '';
}

// ── Medical Docs Modal UI ────────────────────────────────────────

export function openMedicalDocsModal() {
  const modal = document.getElementById('medical-docs-modal');
  if (modal) modal.classList.remove('hidden');
  renderDocsList();
  refreshQRCode();
  bindDocsUI();
}

export function closeMedicalDocsModal() {
  const modal = document.getElementById('medical-docs-modal');
  if (modal) modal.classList.add('hidden');
}

let docsUIBound = false;

function bindDocsUI() {
  if (docsUIBound) return;
  docsUIBound = true;

  // Upload zone
  const dropZone = document.getElementById('docs-upload-zone');
  const fileInput = document.getElementById('docs-file-input');
  if (dropZone && fileInput) {
    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      if (e.dataTransfer.files.length) handleDocUpload(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', () => {
      if (fileInput.files.length) handleDocUpload(fileInput.files[0]);
      fileInput.value = '';
    });
  }

  // Upload form submit
  const uploadBtn = document.getElementById('docs-upload-btn');
  if (uploadBtn) {
    uploadBtn.addEventListener('click', () => {
      const pendingFile = window._pendingDocFile;
      if (!pendingFile) { _toastFn('Please select a file first', 'warning'); return; }
      const name = document.getElementById('doc-name-input')?.value.trim() || pendingFile.name;
      const category = document.getElementById('doc-category-select')?.value || 'Other';
      const notes = document.getElementById('doc-notes-input')?.value.trim() || '';
      doUpload(pendingFile, { name, category, notes });
    });
  }

  // Close viewer
  const closeViewerBtn = document.getElementById('doc-viewer-close');
  if (closeViewerBtn) closeViewerBtn.addEventListener('click', closeDocViewer);

  // Download QR
  const downloadQR = document.getElementById('qr-download-btn');
  if (downloadQR) {
    downloadQR.addEventListener('click', () => {
      const canvas = document.querySelector('#medical-qr-container canvas');
      if (!canvas) { _toastFn('No QR code generated', 'warning'); return; }
      const link = document.createElement('a');
      link.download = 'RoadSOS_Medical_QR.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  }
}

function handleDocUpload(file) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    _toastFn('Invalid file type. Allowed: PDF, JPG, PNG.', 'error');
    return;
  }
  if (file.size > MAX_FILE_SIZE) {
    _toastFn('File too large. Maximum 5MB.', 'error');
    return;
  }

  window._pendingDocFile = file;
  const nameInput = document.getElementById('doc-name-input');
  if (nameInput) nameInput.value = file.name.replace(/\.[^.]+$/, '');

  const uploadForm = document.getElementById('docs-upload-form');
  if (uploadForm) uploadForm.classList.remove('hidden');

  const zone = document.getElementById('docs-upload-zone');
  if (zone) {
    zone.classList.add('has-file');
    const label = zone.querySelector('.upload-zone-label');
    if (label) label.textContent = file.name;
  }
}

async function doUpload(file, metadata) {
  const uploadBtn = document.getElementById('docs-upload-btn');
  if (uploadBtn) { uploadBtn.disabled = true; uploadBtn.textContent = 'Encrypting…'; }

  try {
    await uploadDocument(file, metadata);
    _toastFn('Document uploaded & encrypted!', 'success');
    window._pendingDocFile = null;

    // Reset form
    const form = document.getElementById('docs-upload-form');
    if (form) form.classList.add('hidden');
    const zone = document.getElementById('docs-upload-zone');
    if (zone) { zone.classList.remove('has-file'); const l = zone.querySelector('.upload-zone-label'); if (l) l.textContent = 'Tap or drag files here'; }
    document.getElementById('doc-name-input').value = '';
    document.getElementById('doc-notes-input').value = '';
    document.getElementById('doc-category-select').value = 'Other';

    renderDocsList();
    refreshQRCode();
  } catch (e) {
    _toastFn(e.message, 'error');
  } finally {
    if (uploadBtn) { uploadBtn.disabled = false; uploadBtn.textContent = 'Upload & Encrypt'; }
  }
}

function renderDocsList() {
  const list = document.getElementById('docs-list');
  if (!list) return;

  const docs = getDocuments();
  const countEl = document.getElementById('docs-count');
  if (countEl) countEl.textContent = `${docs.length}/${MAX_FILES}`;

  if (!docs.length) {
    list.innerHTML = '<div class="docs-empty"><span>📄</span><p>No documents yet</p><p class="docs-empty-sub">Upload medical documents for emergency access</p></div>';
    return;
  }

  const catIcons = {
    'Lab Report': '🧪', 'Prescription': '💊', 'X-Ray': '🩻', 'MRI/CT Scan': '🧠',
    'Discharge Summary': '🏥', 'Insurance': '🛡️', 'Vaccination': '💉', 'Other': '📄'
  };

  list.innerHTML = docs.map(doc => {
    const icon = catIcons[doc.category] || '📄';
    const size = doc.fileSize < 1024 ? `${doc.fileSize}B` :
                 doc.fileSize < 1048576 ? `${(doc.fileSize / 1024).toFixed(1)}KB` :
                 `${(doc.fileSize / 1048576).toFixed(1)}MB`;
    const date = new Date(doc.uploadedAt).toLocaleDateString();
    return `
      <div class="doc-card" data-id="${doc.id}">
        <div class="doc-card-icon">${icon}</div>
        <div class="doc-card-info">
          <div class="doc-card-name">${doc.name}</div>
          <div class="doc-card-meta">
            <span class="doc-card-cat">${doc.category}</span>
            <span>${size}</span>
            <span>${date}</span>
          </div>
          ${doc.notes ? `<div class="doc-card-notes">${doc.notes}</div>` : ''}
        </div>
        <div class="doc-card-actions">
          <button class="doc-btn-view" onclick="window._viewDoc('${doc.id}')" title="View">👁️</button>
          <button class="doc-btn-delete" onclick="window._deleteDoc('${doc.id}')" title="Delete">🗑️</button>
        </div>
      </div>`;
  }).join('');
}

// Expose to window for onclick handlers
window._viewDoc = function(id) { openDocViewer(id); };
window._deleteDoc = async function(id) {
  if (!confirm('Delete this document? This cannot be undone.')) return;
  try {
    await deleteDocument(id);
    _toastFn('Document deleted', 'info');
    renderDocsList();
    refreshQRCode();
  } catch (e) {
    _toastFn('Failed to delete: ' + e.message, 'error');
  }
};

// ── QR Code Generation ───────────────────────────────────────────

export function refreshQRCode() {
  const container = document.getElementById('medical-qr-container');
  if (!container) return;

  // Build medical snapshot
  const profile = getMedicalProfileData();
  const docs = getDocuments();

  const snapshot = {
    v: 1,
    bg: profile.bloodGroup || 'Unknown',
    al: profile.allergies || [],
    co: profile.conditions || [],
    md: profile.medications || [],
    sg: profile.surgeries || [],
    docs: docs.map(d => d.name).slice(0, 10),
    ts: Date.now()
  };

  const jsonStr = JSON.stringify(snapshot);

  // Build the URL with medical_view parameter
  const baseUrl = window.location.origin + window.location.pathname;
  const viewUrl = `${baseUrl}?medical_view=${encodeURIComponent(btoa(jsonStr))}`;

  // Clear previous QR
  container.innerHTML = '';

  // Generate QR code using qrcode.js (loaded via CDN)
  if (typeof QRCode !== 'undefined') {
    try {
      new QRCode(container, {
        text: viewUrl,
        width: 200,
        height: 200,
        colorDark: '#F0F6FC',
        colorLight: '#0B0E14',
        correctLevel: QRCode.CorrectLevel.M
      });
    } catch (e) {
      container.innerHTML = '<p style="color:var(--text-3);font-size:0.8rem;">QR generation failed</p>';
    }
  } else {
    container.innerHTML = '<p style="color:var(--text-3);font-size:0.8rem;">QR library not loaded</p>';
  }
}

function getMedicalProfileData() {
  try {
    // Try the direct (unencrypted) medical profile first
    const raw = localStorage.getItem('medical_profile');
    if (!raw) return {};
    const data = JSON.parse(raw);
    // The profile may be encrypted or plain depending on how it was saved
    return {
      bloodGroup: data.bloodGroup || data.blood || 'Unknown',
      allergies: Array.isArray(data.allergies) ? data.allergies : [],
      conditions: Array.isArray(data.chronic_conditions) ? data.chronic_conditions : (Array.isArray(data.conditions) ? data.conditions : []),
      medications: Array.isArray(data.medications) ? data.medications : (Array.isArray(data.meds) ? data.meds : []),
      surgeries: Array.isArray(data.surgeries_implants) ? data.surgeries_implants : (Array.isArray(data.surgeries) ? data.surgeries : [])
    };
  } catch {
    return {};
  }
}

// ── Medical View (QR Scan Landing Page) ──────────────────────────

function checkMedicalViewParam() {
  const params = new URLSearchParams(window.location.search);
  const encoded = params.get('medical_view');
  if (!encoded) return;

  try {
    const json = atob(decodeURIComponent(encoded));
    const data = JSON.parse(json);
    renderMedicalView(data);
  } catch (e) {
    console.error('Invalid medical view data:', e);
  }
}

function renderMedicalView(data) {
  // Hide everything else
  document.querySelectorAll('.screen, #main-app, #loading-screen, #login-screen, #signup-screen').forEach(el => {
    if (el) el.classList.add('hidden');
  });
  document.querySelector('.liquid-bg-blobs')?.classList.add('hidden');

  const screen = document.getElementById('medical-view-screen');
  if (!screen) return;

  screen.classList.remove('hidden');

  const formatList = (arr) => {
    if (!arr || !arr.length) return '<span class="mv-none">None reported</span>';
    return arr.map(item => `<span class="mv-tag">${item}</span>`).join('');
  };

  const date = data.ts ? new Date(data.ts).toLocaleString() : 'Unknown';

  screen.innerHTML = `
    <div class="medical-view-card">
      <div class="mv-header">
        <div class="mv-brand"><span>🚨</span><span>RoadSOS</span></div>
        <div class="mv-title">Emergency Medical Card</div>
        <div class="mv-badge">SCAN VERIFIED</div>
      </div>

      <div class="mv-body">
        <div class="mv-section mv-blood">
          <div class="mv-blood-icon">🩸</div>
          <div>
            <div class="mv-label">Blood Group</div>
            <div class="mv-blood-value">${data.bg || 'Unknown'}</div>
          </div>
        </div>

        <div class="mv-section">
          <div class="mv-section-title">⚠️ Allergies</div>
          <div class="mv-tags">${formatList(data.al)}</div>
        </div>

        <div class="mv-section">
          <div class="mv-section-title">❤️ Chronic Conditions</div>
          <div class="mv-tags">${formatList(data.co)}</div>
        </div>

        <div class="mv-section">
          <div class="mv-section-title">💊 Current Medications</div>
          <div class="mv-tags">${formatList(data.md)}</div>
        </div>

        <div class="mv-section">
          <div class="mv-section-title">🔪 Surgeries / Implants</div>
          <div class="mv-tags">${formatList(data.sg)}</div>
        </div>

        ${data.docs && data.docs.length ? `
        <div class="mv-section">
          <div class="mv-section-title">📄 Documents on File</div>
          <div class="mv-doc-list">
            ${data.docs.map(d => `<div class="mv-doc-item">📎 ${d}</div>`).join('')}
          </div>
        </div>` : ''}
      </div>

      <div class="mv-footer">
        <div class="mv-timestamp">Generated: ${date}</div>
        <div class="mv-disclaimer">⚠️ This information is self-reported by the patient.<br>Always verify with official medical records when possible.</div>
      </div>
    </div>
  `;
}

// ── Close modal ──────────────────────────────────────────────────
window._closeMedicalDocs = function() { closeMedicalDocsModal(); };
window._closeDocViewer = function() { closeDocViewer(); };
