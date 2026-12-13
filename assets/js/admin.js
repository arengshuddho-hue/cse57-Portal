import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getDatabase, ref, onValue, set, push, remove } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyD0WsZH_YyuPADXO525pOkCjaXwDCGCxpc",
  authDomain: "cse-57-portal.firebaseapp.com",
  databaseURL: "https://cse-57-portal-default-rtdb.firebaseio.com",
  projectId: "cse-57-portal",
  storageBucket: "cse-57-portal.firebasestorage.app",
  messagingSenderId: "316724142018",
  appId: "1:316724142018:web:384027899f55a50f88805b",
  measurementId: "G-MY3ZVBD1SZ"
};

const CLOUDINARY_CLOUD_NAME = "dwvomd7wd";
const CLOUDINARY_UPLOAD_PRESET = "CSE57C";

const CLASSROOM_SYNC_URL = "https://script.google.com/macros/s/AKfycbyNvAY1Ute23pNAMk8BX2W0ZV9fYgZs_Icq12Vx-v_FxrScVUgzto-TGCDTWbzY8QrX/exec";

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

let dbData = {};
// ===== Card Layout Manager =====
const ALL_CARDS = [
  { id: 'ROUTINE',    name: 'Exam Routine',       icon: 'fa-calendar-days',        cat: 'academic' },
  { id: 'SUG',        name: 'Suggestions',        icon: 'fa-lightbulb',            cat: 'study' },
  { id: 'NOTES',      name: 'Notes',              icon: 'fa-book-open',            cat: 'study' },
  { id: 'DSA2',       name: 'DSA 2',              icon: 'fa-sitemap',              cat: 'subjects' },
  { id: 'SE',         name: 'Software Engg',      icon: 'fa-diagram-project',      cat: 'subjects' },
  { id: 'MATH',       name: 'Complex Variables',  icon: 'fa-square-root-variable', cat: 'subjects' },
  { id: 'NUM',        name: 'Numerical Methods',  icon: 'fa-calculator',           cat: 'subjects' },
  { id: 'DCOM',       name: 'Data Comm.',         icon: 'fa-network-wired',        cat: 'subjects' },
  { id: 'IPLAB',      name: 'Internet Prog. Lab', icon: 'fa-globe',                cat: 'subjects' },
  { id: 'VAULT',      name: 'Note Vault',         icon: 'fa-key',                  cat: 'personal' },
  { id: 'UPDATE',     name: 'Update Files',       icon: 'fa-cloud-arrow-up',       cat: 'personal' },
  { id: 'CLSROUTINE', name: 'Class Routine',      icon: 'fa-table-list',           cat: 'academic' },
  { id: 'COURSES',    name: 'Upcoming Courses',   icon: 'fa-graduation-cap',       cat: 'academic' },
  { id: 'FACULTY',    name: 'Faculty List',       icon: 'fa-chalkboard-user',      cat: 'academic' },
  { id: 'CLASSROOM',  name: 'Classroom Code',     icon: 'fa-hashtag',              cat: 'academic' },
  { id: 'GCLASSROOM', name: 'Google Classroom',   icon: 'fa-chalkboard',           cat: 'academic' },
  { id: 'PQS',        name: 'PQ Solutions',       icon: 'fa-scroll',               cat: 'study' },
  { id: 'BOOKS',      name: 'Books',              icon: 'fa-book',                 cat: 'study' },
  { id: 'LINKS',      name: 'Reference Links',    icon: 'fa-link',                 cat: 'study' },
  { id: 'HACKATHON',  name: 'Upcoming Hackathon', icon: 'fa-laptop-code',          cat: 'competitive' },
  { id: 'CP',         name: 'Upcoming CP',        icon: 'fa-trophy',               cat: 'competitive' },
  { id: 'CTF',        name: 'Upcoming CTF',       icon: 'fa-flag',                 cat: 'competitive' }
];

function renderEventsSyncMeta(snapshot) {
  const metaEl = document.getElementById('eventsSyncMeta');
  if (!metaEl) return;
  if (!snapshot || !snapshot.syncedAt) {
    metaEl.textContent = 'Auto-syncs 1x/day from Codeforces, CodeChef, LeetCode, AtCoder, Devpost, Devfolio & CTFtime';
    return;
  }
  const cpCount = Array.isArray(snapshot.CP) ? snapshot.CP.length : 0;
  const hackCount = Array.isArray(snapshot.HACKATHON) ? snapshot.HACKATHON.length : 0;
  const ctfCount = Array.isArray(snapshot.CTF) ? snapshot.CTF.length : 0;
  let timeStr = '';
  try {
    timeStr = new Date(Number(snapshot.syncedAt)).toLocaleTimeString('en-US', {
      timeZone: 'Asia/Dhaka',
      hour: 'numeric',
      minute: '2-digit'
    });
  } catch (_) {}
  const datePart = snapshot.syncDate || '';
  metaEl.textContent = `Last synced ${datePart}${timeStr ? ` (${timeStr} BD)` : ''} • CP: ${cpCount}, Hackathon: ${hackCount}, CTF: ${ctfCount}`;
}

window.syncCompetitiveEvents = async function () {
  const btn = document.getElementById('eventsSyncBtn');
  const resultEl = document.getElementById('eventsSyncResult');
  const originalHtml = btn ? btn.innerHTML : '';

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Syncing...';
  }
  if (resultEl) {
    resultEl.innerHTML = `<div style="font-size:0.8rem;color:var(--text-muted);padding:8px 10px;border-radius:8px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.2);">Fetching live BD-eligible CP, Hackathon &amp; CTF events...</div>`;
  }

  try {
    const res = await fetch('/api/events?fresh=1', { cache: 'no-store' });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.success) {
      throw new Error((data && data.error) || `HTTP ${res.status}`);
    }

    const payload = {
      syncDate: String(data.syncDate || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' })),
      syncedAt: Number(data.syncedAt) || Date.now(),
      CP: Array.isArray(data.CP) ? data.CP : [],
      HACKATHON: Array.isArray(data.HACKATHON) ? data.HACKATHON : [],
      CTF: Array.isArray(data.CTF) ? data.CTF : [],
      sources: data.sources && typeof data.sources === 'object' ? data.sources : {}
    };

    await set(ref(db, 'portalConfig/syncedEvents'), payload);
    renderEventsSyncMeta(payload);

    if (resultEl) {
      const sourceEntries = Object.entries(payload.sources);
      const sourceBadges = sourceEntries.map(([name, info]) => {
        const ok = info && info.ok;
        const count = info && typeof info.count === 'number' ? info.count : 0;
        const color = ok ? '#34d399' : '#fbbf24';
        const border = ok ? 'rgba(16,185,129,0.28)' : 'rgba(251,191,36,0.3)';
        const bg = ok ? 'rgba(16,185,129,0.09)' : 'rgba(251,191,36,0.09)';
        return `<span style="display:inline-flex;align-items:center;gap:4px;font-size:0.72rem;padding:2px 8px;border-radius:999px;color:${color};background:${bg};border:1px solid ${border};">${escapeHtml(name)}: ${ok ? count : 'err'}</span>`;
      }).join(' ');

      resultEl.innerHTML = `
        <div style="font-size:0.8rem;color:#34d399;padding:10px 12px;border-radius:8px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25);">
          <div style="font-weight:600;margin-bottom:6px;"><i class="fa-solid fa-circle-check"></i> Synced ${payload.CP.length + payload.HACKATHON.length + payload.CTF.length} upcoming events (CP: ${payload.CP.length}, Hackathon: ${payload.HACKATHON.length}, CTF: ${payload.CTF.length})</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">${sourceBadges}</div>
        </div>`;
    }
  } catch (err) {
    if (resultEl) {
      resultEl.innerHTML = `<div style="font-size:0.8rem;color:#f87171;padding:8px 10px;border-radius:8px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.25);"><i class="fa-solid fa-triangle-exclamation"></i> Event sync failed: ${escapeHtml(err.message || 'Unknown error')}</div>`;
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalHtml || '<i class="fa-solid fa-bolt"></i> Sync Events';
    }
  }
};

const SUBJECT_DEFAULTS = {
  DSA2:  { name: 'DSA 2',              code: 'CSE0613221/222', emoji: '🌳', icon: 'fa-sitemap' },
  SE:    { name: 'Software Engg',      code: 'CSE0613225/226', emoji: '⚙️', icon: 'fa-diagram-project' },
  MATH:  { name: 'Complex Variables',  code: 'MATH0541221',    emoji: '📐', icon: 'fa-square-root-variable' },
  NUM:   { name: 'Numerical Methods',  code: 'CSE0541227',     emoji: '🔢', icon: 'fa-calculator' },
  DCOM:  { name: 'Data Comm.',         code: 'CSE0612223',     emoji: '🌐', icon: 'fa-network-wired' },
  IPLAB: { name: 'Internet Prog. Lab', code: 'CSE0613208',     emoji: '💻', icon: 'fa-globe' }
};

const AUTO_OPEN_EXCLUDED = new Set(['UPDATE']);
let cardLayout = null;   // [{id, hidden}]
let dragIndex = null;
let currentAutoOpenCard = '';
let subjectMeta = {};    // { [id]: { name, code } }
let driveConfig = {
  url: '',
  autoSync: true,
  targetEmail: 'notehub3c2@gmail.com',
  rootFolderUrl: ''
};
let driveSyncSecret = '';

function getCardDisplayName(cardId) {
  const custom = subjectMeta && subjectMeta[cardId];
  if (custom && custom.name) return custom.name;
  const meta = ALL_CARDS.find(c => c.id === cardId);
  return meta ? meta.name : cardId;
}

function showInlineFeedback(boxId, kind, message) {
  const box = document.getElementById(boxId);
  if (!box) return;
  const color = kind === 'err' ? '#f87171' : '#34d399';
  const icon = kind === 'err' ? 'fa-circle-exclamation' : 'fa-circle-check';
  box.style.display = 'block';
  box.style.color = color;
  box.innerHTML = `<i class="fa-solid ${icon}"></i> ${escapeHtml(message)}`;
}

function getAutoOpenEligibleCards() {
  const source = Array.isArray(cardLayout)
    ? cardLayout
    : ALL_CARDS.map(c => ({ id: c.id, hidden: false }));

  return source
    .filter(entry => !entry.hidden && !AUTO_OPEN_EXCLUDED.has(entry.id))
    .map(entry => ALL_CARDS.find(c => c.id === entry.id))
    .filter(Boolean);
}

window.renderAutoOpenOptions = function (preserveDraft = false) {
  const select = document.getElementById('autoOpenCardSelect');
  const badge = document.getElementById('autoOpenStatusBadge');
  const clearBtn = document.getElementById('clearAutoOpenBtn');
  if (!select) return;

  const eligible = getAutoOpenEligibleCards();
  const previousDraft = preserveDraft ? select.value : currentAutoOpenCard;

  select.innerHTML = '<option value="">Off (Normal Portal View)</option>' +
    eligible.map(c => `<option value="${c.id}">${escapeHtml(getCardDisplayName(c.id))}</option>`).join('');

  const canSelect = eligible.some(c => c.id === previousDraft);
  select.value = canSelect ? previousDraft : '';

  const activeMeta = eligible.find(c => c.id === currentAutoOpenCard);
  if (badge) {
    if (activeMeta) {
      badge.textContent = 'Active: ' + getCardDisplayName(activeMeta.id);
      badge.classList.add('is-active');
    } else {
      badge.textContent = 'Off';
      badge.classList.remove('is-active');
    }
  }
  if (clearBtn) {
    clearBtn.style.display = currentAutoOpenCard ? 'inline-flex' : 'none';
  }
};

async function persistAutoOpenCard(cardId) {
  const saveBtn = document.getElementById('saveAutoOpenBtn');
  const clearBtn = document.getElementById('clearAutoOpenBtn');
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
  }
  if (clearBtn) clearBtn.disabled = true;

  try {
    await set(ref(db, 'portalConfig/autoOpenCard'), cardId || null);
    currentAutoOpenCard = cardId || '';
    window.renderAutoOpenOptions(false);
    window.renderCardLayout();
    const displayName = currentAutoOpenCard ? getCardDisplayName(currentAutoOpenCard) : '';
    showInlineFeedback(
      'autoOpenFeedback',
      'ok',
      displayName
        ? `Saved! Portal khullei "${displayName}" auto-open hobe.`
        : 'Auto-Open turned off. Normal portal view active.'
    );
  } catch (err) {
    showInlineFeedback('autoOpenFeedback', 'err', 'Save failed: ' + err.message);
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> Apply';
    }
    if (clearBtn) clearBtn.disabled = false;
  }
}

window.saveAutoOpenCard = function () {
  const select = document.getElementById('autoOpenCardSelect');
  const chosenId = select ? select.value : '';
  return persistAutoOpenCard(chosenId);
};

window.clearAutoOpenCard = function () {
  return persistAutoOpenCard('');
};

// ===== Editable Subject Card Names =====
function syncSubjectOptionLabels() {
  ['categorySelect', 'editItemCategory'].forEach(selectId => {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    Object.entries(SUBJECT_DEFAULTS).forEach(([id, def]) => {
      const opt = sel.querySelector(`option[value="${id}"]`);
      if (opt) {
        opt.textContent = `${def.emoji} ${getCardDisplayName(id)}`;
      }
    });
  });
}

window.renderSubjectEditor = function () {
  const box = document.getElementById('subjectEditorList');
  if (!box) return;

  box.innerHTML = Object.entries(SUBJECT_DEFAULTS).map(([id, def]) => {
    const saved = (subjectMeta && subjectMeta[id]) || {};
    const nameVal = saved.name || def.name;
    const codeVal = saved.code || def.code;
    return `
      <div class="subject-edit-row" data-subject-row="${id}">
        <div class="subject-edit-meta">
          <div class="layout-icon"><i class="fa-solid ${def.icon}"></i></div>
          <span class="subject-id-tag">${id}</span>
        </div>
        <div class="subject-edit-fields">
          <div class="subject-field-wrap">
            <label for="subjName_${id}">Subject Name</label>
            <input type="text" id="subjName_${id}" class="subject-name-input" data-subject-id="${id}" value="${escapeHtml(nameVal)}" maxlength="60" placeholder="${escapeHtml(def.name)}">
          </div>
          <div class="subject-field-wrap">
            <label for="subjCode_${id}">Course Code</label>
            <input type="text" id="subjCode_${id}" class="subject-code-input" data-subject-id="${id}" value="${escapeHtml(codeVal)}" maxlength="40" placeholder="${escapeHtml(def.code)}">
          </div>
        </div>
      </div>`;
  }).join('');
};

window.openSubjectEditor = function (subjectId) {
  if (typeof window.switchAdminView === 'function') {
    window.switchAdminView('subjects');
  }
  window.renderSubjectEditor();
  const row = document.querySelector(`.subject-edit-row[data-subject-row="${subjectId}"]`);
  const input = document.getElementById(`subjName_${subjectId}`);
  if (row) {
    row.classList.add('is-highlighted');
    setTimeout(() => row.classList.remove('is-highlighted'), 1600);
  }
  if (input) {
    setTimeout(() => {
      input.focus();
      input.select();
    }, 60);
  }
};

async function persistSubjectMeta(payload, successMsg) {
  const btn = document.getElementById('saveSubjectsBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
  }
  try {
    const valueToWrite = payload && Object.keys(payload).length ? payload : null;
    await set(ref(db, 'portalConfig/subjectMeta'), valueToWrite);
    subjectMeta = valueToWrite || {};
    window.renderSubjectEditor();
    window.renderCardLayout();
    window.renderAutoOpenOptions(false);
    syncSubjectOptionLabels();
    showInlineFeedback('subjectEditorFeedback', 'ok', successMsg);
  } catch (err) {
    showInlineFeedback('subjectEditorFeedback', 'err', 'Save failed: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Names';
    }
  }
}

window.saveSubjectNames = function () {
  const payload = {};
  for (const [id, def] of Object.entries(SUBJECT_DEFAULTS)) {
    const nameEl = document.getElementById(`subjName_${id}`);
    const codeEl = document.getElementById(`subjCode_${id}`);
    const name = (nameEl ? nameEl.value : def.name).trim();
    const code = (codeEl ? codeEl.value : def.code).trim() || def.code;
    if (!name) {
      showInlineFeedback('subjectEditorFeedback', 'err', `Please enter a valid name for ${id}.`);
      if (nameEl) nameEl.focus();
      return;
    }
    if (name !== def.name || code !== def.code) {
      payload[id] = { name, code };
    }
  }
  return persistSubjectMeta(payload, 'Saved! User portal e subject names live update hoye jabe.');
};

window.resetSubjectNames = function () {
  if (!confirm('Reset all subject card names and codes to defaults?')) return;
  return persistSubjectMeta(null, 'All subject names reset to defaults.');
};

function buildLayoutFromConfig(saved) {
  // saved = array of {id, hidden} from Firebase (may be null/outdated)
  const result = [];
  const seen = new Set();
  if (Array.isArray(saved)) {
    saved.forEach(s => {
      if (ALL_CARDS.find(c => c.id === s.id) && !seen.has(s.id)) {
        result.push({ id: s.id, hidden: !!s.hidden });
        seen.add(s.id);
      }
    });
  }
  // new cards that aren't saved yet go to the end (visible)
  ALL_CARDS.forEach(c => {
    if (!seen.has(c.id)) result.push({ id: c.id, hidden: false });
  });
  return result;
}

window.renderCardLayout = function () {
  const box = document.getElementById('cardLayoutList');
  if (!box || !cardLayout) return;
  box.innerHTML = '';

  cardLayout.forEach((entry, index) => {
    const meta = ALL_CARDS.find(c => c.id === entry.id);
    if (!meta) return;

    const isAutoOpen = !entry.hidden && entry.id === currentAutoOpenCard;
    const isSubject = meta.cat === 'subjects';
    const displayName = getCardDisplayName(entry.id);
    const row = document.createElement('div');
    row.className = 'layout-row' + (entry.hidden ? ' is-hidden' : '');
    row.draggable = true;
    row.dataset.index = index;

    row.innerHTML = `
      <span class="layout-handle"><i class="fa-solid fa-grip-vertical"></i></span>
      <div class="layout-icon"><i class="fa-solid ${meta.icon}"></i></div>
      <div class="layout-name">${escapeHtml(displayName)}</div>
      ${isAutoOpen ? '<span class="layout-auto-badge"><i class="fa-solid fa-bolt"></i> Auto-Open</span>' : ''}
      <span class="layout-cat">${meta.cat}</span>
      ${isSubject ? `<button class="layout-btn" title="Edit subject name" onclick="openSubjectEditor('${meta.id}')"><i class="fa-solid fa-pen"></i></button>` : ''}
      <button class="layout-btn" title="Move up" onclick="moveCard(${index}, -1)"><i class="fa-solid fa-arrow-up"></i></button>
      <button class="layout-btn" title="Move down" onclick="moveCard(${index}, 1)"><i class="fa-solid fa-arrow-down"></i></button>
      <button class="layout-btn ${entry.hidden ? 'eye-off' : 'eye-on'}" title="${entry.hidden ? 'Show' : 'Hide'}" onclick="toggleCardHidden(${index})">
        <i class="fa-solid ${entry.hidden ? 'fa-eye-slash' : 'fa-eye'}"></i>
      </button>
    `;

    // Drag & drop (desktop)
    row.addEventListener('dragstart', (e) => {
      dragIndex = index;
      row.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    row.addEventListener('dragend', () => {
      row.classList.remove('dragging');
      document.querySelectorAll('.layout-row').forEach(r => r.classList.remove('drag-over'));
    });
    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      row.classList.add('drag-over');
    });
    row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      if (dragIndex === null || dragIndex === index) return;
      const moved = cardLayout.splice(dragIndex, 1)[0];
      cardLayout.splice(index, 0, moved);
      dragIndex = null;
      window.renderCardLayout();
      window.renderAutoOpenOptions(true);
    });

    box.appendChild(row);
  });
};

window.moveCard = function (index, dir) {
  const target = index + dir;
  if (target < 0 || target >= cardLayout.length) return;
  const tmp = cardLayout[index];
  cardLayout[index] = cardLayout[target];
  cardLayout[target] = tmp;
  window.renderCardLayout();
  window.renderAutoOpenOptions(true);
};

window.toggleCardHidden = function (index) {
  cardLayout[index].hidden = !cardLayout[index].hidden;
  window.renderCardLayout();
  window.renderAutoOpenOptions(true);
};

window.saveCardLayout = async function () {
  const btn = document.getElementById('saveLayoutBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
  try {
    await set(ref(db, 'portalConfig/cards'), cardLayout);
    // If the currently auto-open card was hidden, automatically disable auto-open
    const autoOpenEntry = cardLayout.find(e => e.id === currentAutoOpenCard);
    if (currentAutoOpenCard && autoOpenEntry && autoOpenEntry.hidden) {
      await set(ref(db, 'portalConfig/autoOpenCard'), null);
      currentAutoOpenCard = '';
      window.renderAutoOpenOptions(false);
      window.renderCardLayout();
    }
    alert('Layout saved! User section e live update hoye jabe.');
  } catch (err) {
    alert('Save failed: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Layout';
  }
};

window.resetCardLayout = function () {
  if (!confirm('Default order e ferot jabe (shob card visible). Sure?')) return;
  cardLayout = ALL_CARDS.map(c => ({ id: c.id, hidden: false }));
  window.renderCardLayout();
  window.renderAutoOpenOptions(true);
};
onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminScreen').style.display = 'block';
    
    onValue(ref(db, 'portalData'), (snapshot) => {
      if (snapshot.val()) dbData = snapshot.val();
      window.renderItems();
    });

    // Live stats & device tracking
    onValue(ref(db, 'presence/active'), (snap) => {
      const data = snap.val() || {};
      const count = snap.exists() ? Object.keys(data).length : 0;
      const el = document.getElementById('statActiveNow');
      if(el) el.textContent = count;

      // Update active devices list
      const devicesBox = document.getElementById('activeDevicesList');
      if (devicesBox) {
        const entries = Object.values(data);
        if (entries.length === 0) {
          devicesBox.innerHTML = '<span style="color:#8b949e; font-size:0.85em;">No active visitors</span>';
        } else {
          devicesBox.innerHTML = entries.map(item => {
            const icon = item.device === 'Mobile' ? 'fa-mobile-screen' : (item.device === 'Tablet' ? 'fa-tablet-screen-button' : 'fa-laptop');
            const os = escapeHtml(item.os || 'Unknown OS');
            const browser = escapeHtml(item.browser || 'Browser');
            return `<span style="display:inline-flex; align-items:center; gap:6px; background:rgba(86,211,100,0.1); border:1px solid rgba(86,211,100,0.25); color:#56d364; border-radius:20px; padding:4px 10px; font-size:0.8em;"><i class="fa-solid ${icon}"></i> ${os} · ${browser}</span>`;
          }).join('');
        }
      }
    });

    onValue(ref(db, 'stats/totalVisits'), (snap) => {
      const el = document.getElementById('statTotalVisits');
      if(el) el.textContent = snap.exists() ? snap.val() : 0;
    });

    // Recent visitor logs
    onValue(ref(db, 'presence/history'), (snap) => {
      const logsBox = document.getElementById('visitorLogsList');
      const badge = document.getElementById('visitorCountBadge');
      if (!logsBox) return;
      if (!snap.exists()) {
        logsBox.innerHTML = '<div style="color:#8b949e; font-size:0.85em; text-align:center; padding:15px;">No visitor logs yet.</div>';
        if (badge) badge.textContent = '0 visits logged';
        return;
      }
      const raw = snap.val() || {};
      const list = Object.entries(raw)
        .map(([k, v]) => ({ id: k, ...v }))
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
        .slice(0, 40);

      if (badge) badge.textContent = `${list.length} recent visits`;

      logsBox.innerHTML = list.map(v => {
        const icon = v.device === 'Mobile' ? 'fa-mobile-screen' : (v.device === 'Tablet' ? 'fa-tablet-screen-button' : 'fa-laptop');
        const os = escapeHtml(v.os || 'Unknown OS');
        const browser = escapeHtml(v.browser || 'Browser');
        const screen = escapeHtml(v.screen || '');
        const isNew = !!v.isNew;
        const count = v.visitCount || 1;
        const refName = escapeHtml(v.referrer || 'Direct');
        const timeAgo = getTimeAgo(v.timestamp || Date.now());

        return `
          <div style="display:flex; align-items:center; justify-content:space-between; background:var(--bg-color); border:1px solid var(--border-color); border-radius:8px; padding:8px 12px; font-size:0.85em; gap:8px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:10px;">
              <i class="fa-solid ${icon}" style="color:var(--accent-blue); font-size:1.1em; width:16px; text-align:center;"></i>
              <div>
                <span style="font-weight:600; color:var(--text-main);">${os} · ${browser}</span>
                ${screen ? `<span style="color:#8b949e; font-size:0.85em; margin-left:6px;">(${screen})</span>` : ''}
                <span style="color:#8b949e; font-size:0.8em; margin-left:6px;"><i class="fa-solid fa-arrow-turn-down-right" style="font-size:0.7em;"></i> ${refName}</span>
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:0.75em; padding:2px 8px; border-radius:12px; background:${isNew ? 'rgba(63,185,80,0.15)' : 'rgba(56,189,248,0.14)'}; color:${isNew ? '#56d364' : '#38bdf8'};">
                ${isNew ? 'New Visitor' : 'Visit #' + count}
              </span>
              <span style="color:#8b949e; font-size:0.8em;">${timeAgo}</span>
            </div>
          </div>`;
      }).join('');
    });

    // Card layout config
    onValue(ref(db, 'portalConfig/cards'), (snap) => {
      cardLayout = buildLayoutFromConfig(snap.val());
      window.renderCardLayout();
      window.renderAutoOpenOptions(false);
    });

    // Startup auto-open card config
    onValue(ref(db, 'portalConfig/autoOpenCard'), (snap) => {
      currentAutoOpenCard = snap.exists() && snap.val() ? String(snap.val()) : '';
      window.renderAutoOpenOptions(false);
      window.renderCardLayout();
    });

    // Editable subject card names & codes
    window.renderSubjectEditor();
    onValue(ref(db, 'portalConfig/subjectMeta'), (snap) => {
      const val = snap.val();
      subjectMeta = (val && typeof val === 'object') ? val : {};
      window.renderSubjectEditor();
      window.renderCardLayout();
      window.renderAutoOpenOptions(false);
      syncSubjectOptionLabels();
    });

    // Google Drive subject archive config
    onValue(ref(db, 'portalConfig/driveBackup'), (snap) => {
      const cfg = snap.val() || {};
      driveConfig = {
        url: cfg.url || '',
        autoSync: cfg.autoSync !== false,
        targetEmail: cfg.targetEmail || 'notehub3c2@gmail.com',
        rootFolderUrl: cfg.rootFolderUrl || ''
      };
      renderDriveConfigUI();
    });

    // Private Drive sync secret (admin-only under portalPrivate)
    onValue(ref(db, 'portalPrivate/driveBackupSecret'), (snap) => {
      driveSyncSecret = snap.exists() && snap.val() ? String(snap.val()) : '';
      renderDriveConfigUI();
    });

    // Competitive Events daily sync status (CP / Hackathon / CTF)
    onValue(ref(db, 'portalConfig/syncedEvents'), (snap) => {
      renderEventsSyncMeta(snap.val() || null);
    });
  } else {
    if (typeof window.closeBulkClearModal === 'function') window.closeBulkClearModal();
    if (typeof window.closeEditModal === 'function') window.closeEditModal();
    if (typeof window.switchAdminView === 'function') window.switchAdminView('overview');
    document.getElementById('loginScreen').style.display = 'block';
    document.getElementById('adminScreen').style.display = 'none';
  }
});

window.login = function() {
  const email = document.getElementById('adminEmail').value.trim();
  const pass = document.getElementById('password').value;
  
  if(!email || !pass) return alert("Please enter both Email and Password!");
  
  document.getElementById('loading').style.display = 'block';
  
  signInWithEmailAndPassword(auth, email, pass)
    .then((userCredential) => {
      document.getElementById('loading').style.display = 'none';
      document.getElementById('password').value = ''; 
    })
    .catch((error) => {
      document.getElementById('loading').style.display = 'none';
      alert("Login Failed: " + error.message);
    });
};

window.logout = function() {
  signOut(auth).then(() => {
    alert("Logged out successfully!");
  });
};

window.toggleInputMode = function() {
  const type = document.getElementById('itemType').value;
  const linkWrap = document.getElementById('linkInputWrap');
  const fileWrap = document.getElementById('fileInputWrap');

  if (type === 'upload') {
    linkWrap.style.display = 'none';
    fileWrap.style.display = 'block';
  } else {
    linkWrap.style.display = 'block';
    fileWrap.style.display = 'none';
  }
};

async function uploadFileToCloudinary(file, category) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  if (category) {
    formData.append('folder', 'cse57/' + category);
  }

  const isPdf = file.type === 'application/pdf';
  const resourceType = isPdf ? 'raw' : 'auto';

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`, {
    method: 'POST',
    body: formData
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error?.message || 'Upload failed');
  }

  const data = await res.json();
  return data.secure_url;
}

function padSerial(n) {
  return n < 10 ? '0' + n : String(n);
}

window.renderItems = function() {
  const category = document.getElementById('categorySelect').value;
  const items = dbData[category] || [];
  const listEl = document.getElementById('itemList');
  const bulkBar = document.getElementById('itemBulkBar');
  const selectAllCb = document.getElementById('selectAllItemsCb');
  const delSelBtn = document.getElementById('deleteSelectedItemsBtn');
  
  if(category === 'TICKER') {
    document.getElementById('itemType').disabled = true;
    document.getElementById('itemTitle').placeholder = "(Not needed for Ticker)";
    document.getElementById('itemContent').placeholder = "Enter scrolling text message here...";
  } else {
    document.getElementById('itemType').disabled = false;
    document.getElementById('itemTitle').placeholder = "Enter title to display";
    document.getElementById('itemContent').placeholder = "Paste your link here, or write your text...";
  }
  
  if (selectAllCb) selectAllCb.checked = false;
  if (delSelBtn) delSelBtn.style.display = 'none';
  if (bulkBar) bulkBar.style.display = items.length ? 'flex' : 'none';

  listEl.innerHTML = '';
  if (items.length === 0) {
    listEl.innerHTML = '<div style="color:#888; text-align:center; padding: 20px;">No items found.</div>';
    return;
  }
  
  items.forEach((item, index) => {
    const div = document.createElement('div');
    div.className = 'item';
    const serial = padSerial(index + 1);
    
    let displayStr = '';
    if (typeof item === 'string') {
      displayStr = `<span style="color:#888;">[Legacy Data]</span> ${escapeHtml(item)}`;
    } else {
      const typeIcon = item.type === 'link' ? '🔗' : item.type === 'text' ? '📝' : item.type === 'image' ? '🖼️' : item.type === 'file' ? '📤' : '🔢';
      displayStr = `<strong>${escapeHtml(item.title || '(No Title)')}</strong> <span style="color:#888; font-size:12px;">${typeIcon} ${escapeHtml(item.type || 'Ticker')}</span><br><small style="color:#aaa;">${escapeHtml(item.content)}</small>`;
    }
    
    div.innerHTML = `
      <input type="checkbox" class="item-select-cb" data-index="${index}" onchange="updateSelectedItemsUI()" title="Select item">
      <span class="item-serial">#${serial}</span>
      <div class="item-content">${displayStr}</div>
      <div class="item-actions">
        <button class="layout-btn" title="Move up" onclick="moveItem('${category}', ${index}, -1)" ${index === 0 ? 'disabled style="opacity:0.35;cursor:not-allowed;"' : ''}><i class="fa-solid fa-arrow-up"></i></button>
        <button class="layout-btn" title="Move down" onclick="moveItem('${category}', ${index}, 1)" ${index === items.length - 1 ? 'disabled style="opacity:0.35;cursor:not-allowed;"' : ''}><i class="fa-solid fa-arrow-down"></i></button>
        <button class="btn btn-secondary" onclick="openEditItem('${category}', ${index})" style="padding:6px 12px; font-size:12px;"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
        <button class="btn btn-danger" onclick="deleteItem('${category}', ${index})" style="padding:6px 12px; font-size:12px;"><i class="fa-solid fa-trash"></i> Delete</button>
      </div>
    `;
    listEl.appendChild(div);
  });
};

window.updateSelectedItemsUI = function() {
  const cbs = Array.from(document.querySelectorAll('#itemList .item-select-cb'));
  const checkedCount = cbs.filter(cb => cb.checked).length;
  const selectAllCb = document.getElementById('selectAllItemsCb');
  const delSelBtn = document.getElementById('deleteSelectedItemsBtn');
  const countSpan = document.getElementById('selectedItemsCount');

  if (selectAllCb) {
    selectAllCb.checked = cbs.length > 0 && checkedCount === cbs.length;
  }
  if (countSpan) countSpan.textContent = checkedCount;
  if (delSelBtn) delSelBtn.style.display = checkedCount > 0 ? 'inline-flex' : 'none';
};

window.toggleSelectAllItems = function(checked) {
  document.querySelectorAll('#itemList .item-select-cb').forEach(cb => {
    cb.checked = !!checked;
  });
  window.updateSelectedItemsUI();
};

window.deleteSelectedItems = async function() {
  const category = document.getElementById('categorySelect').value;
  const selectedIndices = new Set(
    Array.from(document.querySelectorAll('#itemList .item-select-cb:checked')).map(cb => Number(cb.dataset.index))
  );
  if (!selectedIndices.size) return;
  const label = getCategoryFolderLabel(category);
  if (!confirm(`Delete ${selectedIndices.size} selected item(s) from "${label}"?`)) return;

  dbData[category] = (dbData[category] || []).filter((_, idx) => !selectedIndices.has(idx));
  try {
    await set(ref(db, 'portalData'), dbData);
    window.renderItems();
    triggerAutoDriveSync([category]);
  } catch (err) {
    alert('Bulk delete failed: ' + err.message);
  }
};

window.moveItem = async function(category, index, dir) {
  const list = dbData[category];
  if (!Array.isArray(list)) return;
  const target = index + dir;
  if (target < 0 || target >= list.length) return;
  const tmp = list[index];
  list[index] = list[target];
  list[target] = tmp;
  window.renderItems();
  try {
    await set(ref(db, 'portalData'), dbData);
    triggerAutoDriveSync([category]);
  } catch (err) {
    alert('Reorder save failed: ' + err.message);
  }
};

window.addItem = async function() {
  const category = document.getElementById('categorySelect').value;
  const type = document.getElementById('itemType').value;
  const title = document.getElementById('itemTitle').value.trim();

  if (category !== 'TICKER' && !title) return alert('Please provide a Title!');

  const saveBtn = document.getElementById('saveBtn');
  let valToSave;

  if (type === 'upload') {
    const fileInput = document.getElementById('itemFile');
    const file = fileInput.files[0];
    if (!file) return alert('Please choose a file to upload!');

    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading...';

    try {
      const url = await uploadFileToCloudinary(file, category);
      const isPdf = file.type === 'application/pdf';
      valToSave = { type: isPdf ? 'file' : 'image', title, content: url };
    } catch (err) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save to Database';
      return alert('Upload Failed: ' + err.message);
    }

    saveBtn.disabled = false;
    saveBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save to Database';
    fileInput.value = '';
  } else {
    const content = document.getElementById('itemContent').value.trim();
    if (!content) return alert('Please provide Content or Link!');

    valToSave = { type, title, content };
    if (category === 'TICKER') {
      valToSave = { type: 'ticker', title: 'Notice', content: content };
    }
  }

   if (!dbData[category]) dbData[category] = [];
  dbData[category].push(valToSave);

  try {
    await set(ref(db, 'portalData'), dbData);

    const isSecretCategory = category === 'SECRETC' || category === 'secret' || /secret/i.test(category);
    if (!isSecretCategory) {
      await push(ref(db, 'notifications'), {
        category: category,
        title: valToSave.title || 'Update',
        timestamp: Date.now()
      });
    }

    triggerAutoDriveSync([category]);
    document.getElementById('itemTitle').value = '';
    document.getElementById('itemContent').value = '';
    alert('Item Added Successfully!');
  } catch (err) {
    alert('Something went wrong: ' + err.message);
  }
};
window.deleteItem = async function(category, index) {
  if (confirm('Are you sure you want to delete this?')) {
    dbData[category].splice(index, 1);
    await set(ref(db, 'portalData'), dbData);
    triggerAutoDriveSync([category]);
  }
};

window.syncClassroom = async function() {
  const btn = document.getElementById('classroomSyncBtn');
  const resultBox = document.getElementById('classroomSyncResult');

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Syncing...';
  resultBox.innerHTML = '';

  try {
    const res = await fetch(CLASSROOM_SYNC_URL);
    if (!res.ok) throw new Error('Server error (' + res.status + ')');
    const data = await res.json();

    if (!data.success) throw new Error(data.error || 'Sync failed');

    const allItems = data.newItems || [];
    const newItems = allItems.filter(item => !item.error && item.content);
    const errorItems = allItems.filter(item => item.error);

    if (newItems.length === 0 && errorItems.length === 0) {
      resultBox.innerHTML = '<div style="padding:12px 16px; border-radius:8px; background:rgba(88,166,255,0.08); color:#58a6ff; font-size:0.85em;"><i class="fa-solid fa-circle-check"></i> No new materials found. Everything is up to date.</div>';
    } else {
      newItems.forEach(item => {
        const cat = item.category || 'GCLASSROOM';
        if (!dbData[cat]) dbData[cat] = [];
         dbData[cat].unshift({
          type: item.type || 'link',
          title: item.title,
          content: item.content
        });
      });

      if (newItems.length > 0) {
        await set(ref(db, 'portalData'), dbData);

        await push(ref(db, 'notifications'), {
          category: 'GCLASSROOM',
          title: newItems.length + ' new Classroom material(s)',
          timestamp: Date.now()
        });

        const touched = [...new Set(newItems.map(i => i.category || 'GCLASSROOM'))];
        triggerAutoDriveSync(touched);
      }

      let html = '';
      if (newItems.length > 0) {
        html += '<div style="padding:12px 16px; border-radius:8px; background:rgba(63,185,80,0.08); color:#56d364; font-size:0.85em; margin-bottom:8px;"><i class="fa-solid fa-circle-check"></i> Synced ' + newItems.length + ' new item(s) successfully!</div>';
      }
      if (errorItems.length > 0) {
        html += '<div style="padding:12px 16px; border-radius:8px; background:rgba(248,81,73,0.08); color:#f85149; font-size:0.85em;"><i class="fa-solid fa-circle-exclamation"></i> ' + errorItems.length + ' item(s) failed to sync (check console for details).</div>';
        console.warn('Classroom sync errors:', errorItems);
      }
      resultBox.innerHTML = html;

      const currentCat = document.getElementById('categorySelect').value;
      if (newItems.some(item => (item.category || 'GCLASSROOM') === currentCat)) {
        window.renderItems();
      }
    }

  } catch (err) {
    console.error(err);
    resultBox.innerHTML = '<div style="padding:12px 16px; border-radius:8px; background:rgba(248,81,73,0.08); color:#f85149; font-size:0.85em;"><i class="fa-solid fa-circle-exclamation"></i> Sync failed: ' + err.message + '</div>';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-rotate"></i> Sync from Classroom';
  }
};

// Clean up any accidentally pushed secret notifications from database
onValue(ref(db, 'notifications'), (snap) => {
  const val = snap.val();
  if (val) {
    Object.entries(val).forEach(([id, n]) => {
      if (n && (n.category === 'SECRETC' || /secret/i.test(n.category || '') || /section c/i.test(n.title || ''))) {
        remove(ref(db, `notifications/${id}`)).catch(() => {});
      }
    });
  }
}, { onlyOnce: true });

// ===== Secret Section C password =====
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

window.setSecretPass = async function () {
  const input = document.getElementById('secretPassNew');
  const pass = input.value.trim();
  if (pass.length < 4) return alert('Kom-pokkhe 4 character dao.');
  try {
    await set(ref(db, 'portalConfig/secretHash'), await sha256(pass));
    input.value = '';
    alert('Password set hoyeche!');
  } catch (err) {
    alert('Failed: ' + err.message);
  }
};

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTimeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  const days = Math.floor(hrs / 24);
  return days + 'd ago';
}

// ===== Feature 1: Item Edit System =====
let editingCategory = null;
let editingIndex = null;

window.openEditItem = function(category, index) {
  editingCategory = category;
  editingIndex = index;
  const item = (dbData[category] || [])[index];
  if (!item) return;

  const catSelect = document.getElementById('editItemCategory');
  const typeSelect = document.getElementById('editItemType');
  const titleInput = document.getElementById('editItemTitle');
  const contentInput = document.getElementById('editItemContent');

  if (catSelect) catSelect.value = category;
  if (typeSelect) typeSelect.value = item.type || (typeof item === 'string' ? 'link' : 'text');
  if (titleInput) titleInput.value = typeof item === 'string' ? '' : (item.title || '');
  if (contentInput) contentInput.value = typeof item === 'string' ? item : (item.content || item.file || item.link || item.code || '');

  document.getElementById('editModalOverlay').style.display = 'flex';
};

window.closeEditModal = function() {
  document.getElementById('editModalOverlay').style.display = 'none';
  editingCategory = null;
  editingIndex = null;
};

window.saveEditedItem = async function() {
  if (editingCategory === null || editingIndex === null) return;

  const newCat = document.getElementById('editItemCategory').value;
  const newType = document.getElementById('editItemType').value;
  const newTitle = document.getElementById('editItemTitle').value.trim();
  const newContent = document.getElementById('editItemContent').value.trim();

  if (newCat !== 'TICKER' && !newTitle) return alert('Please enter a Title!');
  if (!newContent) return alert('Please enter Content or Link!');

  const btn = document.getElementById('editSaveBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const updatedItem = {
    type: newType,
    title: newTitle,
    content: newContent
  };

  try {
    if (newCat !== editingCategory) {
      dbData[editingCategory].splice(editingIndex, 1);
      if (!dbData[newCat]) dbData[newCat] = [];
      dbData[newCat].push(updatedItem);
    } else {
      dbData[editingCategory][editingIndex] = updatedItem;
    }

    await set(ref(db, 'portalData'), dbData);
    triggerAutoDriveSync(newCat !== editingCategory ? [editingCategory, newCat] : [newCat]);
    window.closeEditModal();
    window.renderItems();
    alert('Item updated successfully!');
  } catch (err) {
    alert('Failed to update: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Save Changes';
  }
};

// ===== Feature 2: Admin AI Copilot & Auto-Poster =====
let aiAttachedImageBase64 = null;
let aiCurrentPreparedPost = null;

window.setAiQuickPrompt = function(text) {
  const el = document.getElementById('aiPromptInput');
  if (el) el.value = text;
};

window.handleAiImageSelect = function(input) {
  const file = input.files && input.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    aiAttachedImageBase64 = e.target.result;
    document.getElementById('aiImageThumb').src = aiAttachedImageBase64;
    document.getElementById('aiImageName').textContent = file.name;
    document.getElementById('aiImageThumbWrap').style.display = 'flex';
  };
  reader.readAsDataURL(file);
};

window.removeAiImage = function() {
  aiAttachedImageBase64 = null;
  const inp = document.getElementById('aiImageInput');
  if (inp) inp.value = '';
  document.getElementById('aiImageThumbWrap').style.display = 'none';
};

window.dismissAiPreview = function() {
  document.getElementById('aiResultBox').style.display = 'none';
  aiCurrentPreparedPost = null;
};

window.processAiRequest = async function() {
  const promptInput = document.getElementById('aiPromptInput');
  const prompt = (promptInput?.value || '').trim();
  const makePdf = document.getElementById('aiMakePdfToggle')?.checked || false;

  if (!prompt && !aiAttachedImageBase64) {
    return alert('অনুগ্রহ করে একটি ছবি সিলেক্ট করুন অথবা আপনার নির্দেশ লিখুন!');
  }

  const submitBtn = document.getElementById('aiSubmitBtn');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> AI রিড করছে...';

  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('অ্যাডমিন সেশন পাওয়া যায়নি। অনুগ্রহ করে আবার লগইন করুন।');
    }
    const idToken = await currentUser.getIdToken();

    const res = await fetch('/api/admin-ai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + idToken
      },
      body: JSON.stringify({
        prompt: prompt,
        image: aiAttachedImageBase64,
        makePdf: makePdf
      })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'AI প্রসেসিং ব্যর্থ হয়েছে');
    }

    const json = await res.json();
    const data = json.data;

    if (!data) throw new Error('কোনো ডেটা পাওয়া যায়নি');

    aiCurrentPreparedPost = data;

    // Fill UI preview
    document.getElementById('aiReplyMessage').textContent = data.reply || 'AI সফলভাবে পোস্ট তৈরি করেছে।';
    document.getElementById('aiPreviewTitle').value = data.title || '';
    document.getElementById('aiPreviewContent').value = data.content || '';
    document.getElementById('aiCategoryText').textContent = data.category || 'NOTES';
    document.getElementById('aiTargetCategoryBadge').textContent = data.category || 'NOTES';

    document.getElementById('aiResultBox').style.display = 'block';
  } catch (err) {
    alert('AI Error: ' + err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-sparkles"></i> AI স্ক্যান ও প্রসেস';
  }
};

window.publishAiPost = async function() {
  if (!aiCurrentPreparedPost) return;

  const category = aiCurrentPreparedPost.category || 'NOTES';
  const title = (document.getElementById('aiPreviewTitle').value || '').trim();
  const content = (document.getElementById('aiPreviewContent').value || '').trim();
  const makePdf = aiCurrentPreparedPost.makePdf || document.getElementById('aiMakePdfToggle').checked;

  if (!title) return alert('অনুগ্রহ করে একটি Title দিন!');
  if (!content) return alert('Content ফাঁকা রাখা যাবে না!');

  const pubBtn = document.getElementById('aiPublishBtn');
  pubBtn.disabled = true;
  pubBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> পাবলিশ হচ্ছে...';

  try {
    let itemToSave;

    if (makePdf) {
      pubBtn.innerHTML = '<i class="fa-solid fa-file-pdf fa-spin"></i> PDF তৈরি ও আপলোড হচ্ছে...';
      
      // Generate formatted PDF using jsPDF
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();

      doc.setFontSize(16);
      doc.setTextColor(40, 40, 40);
      doc.text(title, 14, 20);

      doc.setDrawColor(180, 180, 180);
      doc.line(14, 24, 196, 24);

      doc.setFontSize(10);
      doc.setTextColor(80, 80, 80);
      doc.text('CSE-57 Section C Academic Repository', 14, 30);

      doc.setFontSize(11);
      doc.setTextColor(30, 30, 30);
      const splitText = doc.splitTextToSize(content, 180);
      doc.text(splitText, 14, 40);

      const pdfBlob = doc.output('blob');
      const cleanFileName = title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 30) + '.pdf';
      const pdfFile = new File([pdfBlob], cleanFileName, { type: 'application/pdf' });

      // Upload to Cloudinary
      const pdfUrl = await uploadFileToCloudinary(pdfFile, category);
      itemToSave = {
        type: 'file',
        title: title,
        content: pdfUrl
      };
    } else {
      itemToSave = {
        type: 'text',
        title: title,
        content: content
      };
    }

    if (!dbData[category]) dbData[category] = [];
    dbData[category].push(itemToSave);

    await set(ref(db, 'portalData'), dbData);

    // Push notification if not secret category
    const isSecretCategory = category === 'SECRETC' || category === 'secret' || /secret/i.test(category);
    if (!isSecretCategory) {
      await push(ref(db, 'notifications'), {
        category: category,
        title: itemToSave.title || 'Update',
        timestamp: Date.now()
      });
    }

    triggerAutoDriveSync([category]);
    alert(`সফলভাবে [${category}] সেকশনে পাবলিশ করা হয়েছে!`);

    // Reset AI state
    window.dismissAiPreview();
    window.removeAiImage();
    document.getElementById('aiPromptInput').value = '';

    // Switch Category view to the published category to immediately see the new item
    document.getElementById('categorySelect').value = category;
    window.renderItems();

  } catch (err) {
    alert('পাবলিশ ব্যর্থ হয়েছে: ' + err.message);
  } finally {
    pubBtn.disabled = false;
    pubBtn.innerHTML = '<i class="fa-solid fa-rocket"></i> Approve & Publish';
  }
};

// ===== Feature 3: Google Drive Subject Archive & Local Backup/Restore =====
const EXTRA_FOLDER_LABELS = {
  TICKER: 'Info Ticker',
  SECRETC: 'Section C (Secret)',
  GC_DSA_LAB: 'Google Classroom - DSA Lab',
  GC_DSA_THEORY: 'Google Classroom - DSA II Theory',
  GC_SE_THEORY: 'Google Classroom - SE Theory',
  GC_SE_LAB: 'Google Classroom - SE Lab',
  GC_DCOM_THEORY: 'Google Classroom - Data Comm Theory',
  GC_IPLAB: 'Google Classroom - IP Lab'
};

function getCategoryFolderLabel(catKey) {
  if (EXTRA_FOLDER_LABELS[catKey]) return EXTRA_FOLDER_LABELS[catKey];
  if (ALL_CARDS.some(c => c.id === catKey)) return getCardDisplayName(catKey);
  return catKey;
}

function buildFolderNamesMap(portalDataObj) {
  const map = {};
  Object.keys(portalDataObj || {}).forEach(k => {
    map[k] = getCategoryFolderLabel(k);
  });
  return map;
}

function renderDriveConfigUI() {
  const urlInp = document.getElementById('driveWebhookUrl');
  const secretInp = document.getElementById('driveSyncSecret');
  const autoToggle = document.getElementById('driveAutoSyncToggle');
  const badge = document.getElementById('driveStatusBadge');
  const targetEl = document.getElementById('driveTargetAccount');
  const folderLink = document.getElementById('driveOpenFolderLink');

  if (urlInp && document.activeElement !== urlInp) {
    urlInp.value = driveConfig.url || '';
  }
  if (secretInp && document.activeElement !== secretInp) {
    secretInp.value = driveSyncSecret || '';
  }
  if (autoToggle) {
    autoToggle.checked = driveConfig.autoSync !== false;
  }
  if (targetEl) {
    targetEl.textContent = driveConfig.targetEmail || 'notehub3c2@gmail.com';
  }
  if (badge) {
    if (driveConfig.url) {
      badge.textContent = driveConfig.autoSync !== false ? 'Connected · Auto-Sync ON' : 'Connected · Manual';
      badge.classList.add('is-active');
    } else {
      badge.textContent = 'Not Connected';
      badge.classList.remove('is-active');
    }
  }
  if (folderLink) {
    if (driveConfig.rootFolderUrl) {
      folderLink.href = driveConfig.rootFolderUrl;
      folderLink.style.display = 'inline-flex';
    } else {
      folderLink.style.display = 'none';
    }
  }
}

async function postToDriveScript(payload) {
  if (!driveConfig.url) throw new Error('Drive Web App URL not configured.');
  const secretToSend = (document.getElementById('driveSyncSecret')?.value || driveSyncSecret || '').trim();
  const bodyPayload = secretToSend ? { ...payload, secret: secretToSend } : payload;
  const res = await fetch(driveConfig.url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(bodyPayload)
  });
  if (!res.ok) throw new Error('Drive script HTTP ' + res.status);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Drive sync returned error');
  if (json.rootFolderUrl && json.rootFolderUrl !== driveConfig.rootFolderUrl) {
    driveConfig.rootFolderUrl = json.rootFolderUrl;
    set(ref(db, 'portalConfig/driveBackup/rootFolderUrl'), json.rootFolderUrl).catch(() => {});
    renderDriveConfigUI();
  }
  return json;
}

async function triggerAutoDriveSync(categories) {
  if (!driveConfig.url || driveConfig.autoSync === false) return;
  const includeSecret = !!document.getElementById('driveIncludeSecretToggle')?.checked;
  const uniqueCats = [...new Set(categories || [])].filter(c => c && (includeSecret || c !== 'SECRETC'));
  if (!uniqueCats.length) return;

  for (const cat of uniqueCats) {
    try {
      await postToDriveScript({
        action: 'syncCategory',
        category: cat,
        folderName: getCategoryFolderLabel(cat),
        items: Array.isArray(dbData[cat]) ? dbData[cat] : []
      });
    } catch (err) {
      console.warn('Auto Drive sync failed for ' + cat + ':', err);
      showInlineFeedback('driveSyncFeedback', 'err', `Auto-sync error (${cat}): ${err.message}`);
    }
  }
}

window.saveDriveConfig = async function (silent = false) {
  const urlInp = document.getElementById('driveWebhookUrl');
  const secretInp = document.getElementById('driveSyncSecret');
  const autoToggle = document.getElementById('driveAutoSyncToggle');
  const saveBtn = document.getElementById('saveDriveUrlBtn');
  const rawUrl = (urlInp ? urlInp.value : '').trim();
  const rawSecret = (secretInp ? secretInp.value : driveSyncSecret || '').trim();

  if (rawUrl && !/^https:\/\/script\.google\.com\//i.test(rawUrl)) {
    return showInlineFeedback('driveSyncFeedback', 'err', 'Please paste a valid https://script.google.com/.../exec Web App URL.');
  }

  if (saveBtn && !silent) {
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
  }
  try {
    const nextCfg = {
      url: rawUrl,
      autoSync: autoToggle ? !!autoToggle.checked : true,
      targetEmail: 'notehub3c2@gmail.com',
      rootFolderUrl: driveConfig.rootFolderUrl || ''
    };
    await set(ref(db, 'portalConfig/driveBackup'), nextCfg);
    await set(ref(db, 'portalPrivate/driveBackupSecret'), rawSecret || null);
    driveConfig = nextCfg;
    driveSyncSecret = rawSecret;
    renderDriveConfigUI();
    if (!silent) {
      showInlineFeedback(
        'driveSyncFeedback',
        'ok',
        rawUrl ? 'Drive backup URL saved! Click Test or Backup All Now.' : 'Drive backup URL cleared.'
      );
    }
  } catch (err) {
    showInlineFeedback('driveSyncFeedback', 'err', 'Save failed: ' + err.message);
  } finally {
    if (saveBtn && !silent) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save';
    }
  }
};

window.testDriveConnection = async function () {
  const urlInp = document.getElementById('driveWebhookUrl');
  const testUrl = (urlInp ? urlInp.value : '').trim() || driveConfig.url;
  if (!testUrl) {
    return showInlineFeedback('driveSyncFeedback', 'err', 'Paste the Google Apps Script Web App URL first.');
  }
  const btn = document.getElementById('testDriveBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Testing...';
  }
  try {
    const res = await fetch(testUrl);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Script returned error');

    if (data.rootFolderUrl) {
      driveConfig.rootFolderUrl = data.rootFolderUrl;
      if (driveConfig.url === testUrl) {
        set(ref(db, 'portalConfig/driveBackup/rootFolderUrl'), data.rootFolderUrl).catch(() => {});
      }
      renderDriveConfigUI();
    }

    const baseNote = data.matchesExpected === false
      ? `Warning: Deployed under ${data.account} instead of notehub3c2@gmail.com!`
      : `Connected to Drive folder "${data.rootFolder}" (${data.account || 'notehub3c2@gmail.com'}).`;
    const secretNote = data.secretProtected
      ? ' · Sync Secret enabled'
      : ' · Tip: Set SYNC_SECRET in Apps Script for extra security';
    showInlineFeedback('driveSyncFeedback', data.matchesExpected === false ? 'err' : 'ok', baseNote + secretNote);
  } catch (err) {
    showInlineFeedback('driveSyncFeedback', 'err', 'Connection test failed: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-plug"></i> Test';
    }
  }
};

window.backupAllToDrive = async function () {
  if (!driveConfig.url) {
    return showInlineFeedback('driveSyncFeedback', 'err', 'Save your Google Apps Script Web App URL first (see Setup Guide below).');
  }
  const btn = document.getElementById('driveBackupAllBtn');
  const includeSecret = !!document.getElementById('driveIncludeSecretToggle')?.checked;

  const filteredData = {};
  Object.entries(dbData || {}).forEach(([k, v]) => {
    if (!Array.isArray(v)) return;
    if (!includeSecret && (k === 'SECRETC' || /^secret/i.test(k))) return;
    filteredData[k] = v;
  });

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Syncing All Subjects to Drive...';
  }
  showInlineFeedback('driveSyncFeedback', 'ok', 'Syncing folders & files to notehub3c2@gmail.com Google Drive...');

  try {
    const res = await postToDriveScript({
      action: 'syncFullBackup',
      portalData: filteredData,
      folderNames: buildFolderNamesMap(filteredData),
      fullSnapshot: {
        exportedAt: new Date().toISOString(),
        portalData: filteredData,
        portalConfig: {
          cards: cardLayout,
          subjectMeta: subjectMeta,
          autoOpenCard: currentAutoOpenCard || null
        }
      }
    });

    const results = Array.isArray(res.results) ? res.results : [];
    const totalNew = results.reduce((s, r) => s + (r.newFilesSaved || 0), 0);
    const totalExisting = results.reduce((s, r) => s + (r.existingFilesChecked || 0), 0);
    const errCount = results.reduce((s, r) => s + ((r.errors && r.errors.length) || 0), 0);

    showInlineFeedback(
      'driveSyncFeedback',
      errCount ? 'err' : 'ok',
      `Done! Synced ${results.length} subject folders (${totalNew} new files saved, ${totalExisting} existing files verified${errCount ? ', ' + errCount + ' warnings' : ''}).`
    );
  } catch (err) {
    showInlineFeedback('driveSyncFeedback', 'err', 'Drive backup failed: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Backup All Subjects to Drive Now';
    }
  }
};

window.copyAppsScriptCode = async function () {
  const btn = document.getElementById('copyGsBtn');
  try {
    const res = await fetch('./google-apps-script/DriveBackup.gs');
    if (!res.ok) throw new Error('Could not load DriveBackup.gs');
    const code = await res.text();
    await navigator.clipboard.writeText(code);
    if (btn) {
      const old = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied DriveBackup.gs!';
      setTimeout(() => { btn.innerHTML = old; }, 1800);
    }
    showInlineFeedback('driveSyncFeedback', 'ok', 'DriveBackup.gs copied! Paste it into script.google.com under notehub3c2@gmail.com.');
  } catch (err) {
    showInlineFeedback('driveSyncFeedback', 'err', 'Copy failed: open google-apps-script/DriveBackup.gs manually.');
  }
};

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

window.exportFullBackupJson = function () {
  const dateTag = new Date().toISOString().slice(0, 10);
  const backupObj = {
    version: 1,
    exportedAt: new Date().toISOString(),
    targetDriveAccount: driveConfig.targetEmail || 'notehub3c2@gmail.com',
    portalData: dbData || {},
    portalConfig: {
      cards: cardLayout,
      subjectMeta: subjectMeta,
      autoOpenCard: currentAutoOpenCard || null
    }
  };
  downloadTextFile(`cse57-portal-backup-${dateTag}.json`, JSON.stringify(backupObj, null, 2), 'application/json;charset=utf-8');
  showInlineFeedback('localBackupFeedback', 'ok', `Downloaded cse57-portal-backup-${dateTag}.json`);
};

window.exportReadableArchive = function () {
  const dateTag = new Date().toISOString().slice(0, 10);
  const lines = [
    'CSE-57 Section C — Subject & Serial Note Archive',
    'Exported: ' + new Date().toISOString(),
    '====================================================',
    ''
  ];

  Object.entries(dbData || {}).forEach(([catKey, items]) => {
    if (!Array.isArray(items) || items.length === 0) return;
    const label = getCategoryFolderLabel(catKey);
    lines.push(`### ${label} [${catKey}] (${items.length} items)`);
    lines.push('----------------------------------------------------');
    items.forEach((item, idx) => {
      const serial = padSerial(idx + 1);
      if (typeof item === 'string') {
        lines.push(`#${serial} [legacy] ${item}`);
      } else {
        const t = (item.type || 'link').toUpperCase();
        lines.push(`#${serial} [${t}] ${item.title || '(No Title)'}`);
        lines.push(`    ${item.content || ''}`);
      }
    });
    lines.push('');
  });

  downloadTextFile(`cse57-serial-notes-${dateTag}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
  showInlineFeedback('localBackupFeedback', 'ok', `Downloaded cse57-serial-notes-${dateTag}.txt`);
};

window.importBackupJson = async function (input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  try {
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    const restoredData = (parsed && parsed.portalData && typeof parsed.portalData === 'object')
      ? parsed.portalData
      : parsed;

    if (!restoredData || typeof restoredData !== 'object' || Array.isArray(restoredData)) {
      throw new Error('Invalid backup JSON format.');
    }

    const cats = Object.keys(restoredData).filter(k => Array.isArray(restoredData[k]));
    const totalItems = cats.reduce((sum, k) => sum + restoredData[k].length, 0);
    if (!cats.length) {
      throw new Error('Backup file contains no portal categories.');
    }

    if (!confirm(`Restore ${totalItems} items across ${cats.length} categories into Firebase? Current portalData will be replaced.`)) {
      input.value = '';
      return;
    }

    await set(ref(db, 'portalData'), restoredData);
    dbData = restoredData;

    if (parsed && parsed.portalConfig && typeof parsed.portalConfig === 'object') {
      if (Array.isArray(parsed.portalConfig.cards)) {
        await set(ref(db, 'portalConfig/cards'), parsed.portalConfig.cards);
      }
      if (parsed.portalConfig.subjectMeta && typeof parsed.portalConfig.subjectMeta === 'object') {
        await set(ref(db, 'portalConfig/subjectMeta'), parsed.portalConfig.subjectMeta);
      }
    }

    window.renderItems();
    showInlineFeedback('localBackupFeedback', 'ok', `Restored ${totalItems} items across ${cats.length} categories!`);
  } catch (err) {
    showInlineFeedback('localBackupFeedback', 'err', 'Restore failed: ' + err.message);
  } finally {
    input.value = '';
  }
};

// ===== Feature 4: Bulk Clear Multiple Cards Data =====
const BULK_CLEAR_EXTRA_CARDS = [
  { id: 'TICKER',         icon: 'fa-bolt',          isSubject: false },
  { id: 'GC_DSA_LAB',     icon: 'fa-flask',         isSubject: false },
  { id: 'GC_DSA_THEORY',  icon: 'fa-sitemap',       isSubject: false },
  { id: 'GC_SE_THEORY',   icon: 'fa-diagram-project', isSubject: false },
  { id: 'GC_SE_LAB',      icon: 'fa-laptop-code',   isSubject: false },
  { id: 'GC_DCOM_THEORY', icon: 'fa-network-wired', isSubject: false },
  { id: 'GC_IPLAB',       icon: 'fa-globe',         isSubject: false },
  { id: 'SECRETC',        icon: 'fa-lock',          isSubject: false }
];

function getBulkClearCategories() {
  const entries = [];
  const seen = new Set();

  ALL_CARDS.forEach(c => {
    if (c.id === 'VAULT' || c.id === 'UPDATE') return;
    seen.add(c.id);
    entries.push({
      id: c.id,
      name: getCategoryFolderLabel(c.id),
      icon: c.icon,
      isSubject: c.cat === 'subjects',
      count: Array.isArray(dbData[c.id]) ? dbData[c.id].length : 0
    });
  });

  BULK_CLEAR_EXTRA_CARDS.forEach(extra => {
    if (seen.has(extra.id)) return;
    seen.add(extra.id);
    entries.push({
      id: extra.id,
      name: getCategoryFolderLabel(extra.id),
      icon: extra.icon,
      isSubject: extra.isSubject,
      count: Array.isArray(dbData[extra.id]) ? dbData[extra.id].length : 0
    });
  });

  Object.keys(dbData || {}).forEach(k => {
    if (!seen.has(k) && Array.isArray(dbData[k])) {
      entries.push({
        id: k,
        name: getCategoryFolderLabel(k),
        icon: 'fa-folder',
        isSubject: false,
        count: dbData[k].length
      });
    }
  });

  return entries;
}

window.openBulkClearModal = function () {
  const listEl = document.getElementById('bulkClearCardsList');
  const overlay = document.getElementById('bulkClearModalOverlay');
  if (!listEl || !overlay) return;

  const categories = getBulkClearCategories();
  listEl.innerHTML = categories.map(cat => {
    const isEmpty = cat.count === 0;
    return `
      <label class="bulk-card-row ${isEmpty ? 'is-empty' : ''}" data-bulk-card="${escapeHtml(cat.id)}">
        <input type="checkbox" class="bulk-card-cb" value="${escapeHtml(cat.id)}" data-count="${cat.count}" data-subject="${cat.isSubject ? '1' : '0'}" ${isEmpty ? 'disabled' : ''} onchange="updateBulkClearSummary()">
        <div class="layout-icon"><i class="fa-solid ${cat.icon}"></i></div>
        <span class="bulk-card-name">${escapeHtml(cat.name)}</span>
        <span class="bulk-card-count ${isEmpty ? '' : 'has-data'}">${isEmpty ? 'Empty' : `${cat.count} item${cat.count === 1 ? '' : 's'}`}</span>
      </label>`;
  }).join('');

  window.updateBulkClearSummary();
  overlay.style.display = 'flex';
};

window.closeBulkClearModal = function () {
  const overlay = document.getElementById('bulkClearModalOverlay');
  if (overlay) overlay.style.display = 'none';
};

window.updateBulkClearSummary = function () {
  const cbs = Array.from(document.querySelectorAll('#bulkClearCardsList .bulk-card-cb'));
  let selectedCards = 0;
  let totalItems = 0;

  cbs.forEach(cb => {
    const row = cb.closest('.bulk-card-row');
    if (cb.checked) {
      selectedCards++;
      totalItems += Number(cb.dataset.count || 0);
      if (row) row.classList.add('is-selected');
    } else if (row) {
      row.classList.remove('is-selected');
    }
  });

  const summaryEl = document.getElementById('bulkClearSummary');
  const confirmBtn = document.getElementById('bulkClearConfirmBtn');
  if (summaryEl) {
    summaryEl.textContent = selectedCards
      ? `${selectedCards} card(s) selected · ${totalItems} item(s) will be deleted`
      : '0 cards selected';
  }
  if (confirmBtn) {
    confirmBtn.disabled = selectedCards === 0;
  }
};

window.selectBulkCardsPreset = function (mode) {
  const cbs = Array.from(document.querySelectorAll('#bulkClearCardsList .bulk-card-cb'));
  cbs.forEach(cb => {
    if (cb.disabled) {
      cb.checked = false;
      return;
    }
    if (mode === 'nonempty') {
      cb.checked = cb.value !== 'SECRETC';
    } else if (mode === 'subjects') {
      cb.checked = cb.dataset.subject === '1';
    } else {
      cb.checked = false;
    }
  });
  window.updateBulkClearSummary();
};

window.confirmBulkClearCards = async function () {
  const selected = Array.from(document.querySelectorAll('#bulkClearCardsList .bulk-card-cb:checked'));
  if (!selected.length) return;

  const keys = selected.map(cb => cb.value);
  const totalItems = selected.reduce((sum, cb) => sum + Number(cb.dataset.count || 0), 0);
  const namesPreview = keys.slice(0, 4).map(k => getCategoryFolderLabel(k)).join(', ') + (keys.length > 4 ? ` +${keys.length - 4} more` : '');

  if (!confirm(`Delete ALL data (${totalItems} items) from ${keys.length} selected card(s)?\n\nCards: ${namesPreview}`)) {
    return;
  }

  const btn = document.getElementById('bulkClearConfirmBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Deleting...';
  }

  try {
    keys.forEach(k => {
      dbData[k] = [];
    });
    await set(ref(db, 'portalData'), dbData);
    window.renderItems();
    window.closeBulkClearModal();
    triggerAutoDriveSync(keys);
    alert(`Cleared ${totalItems} item(s) from ${keys.length} card(s)!`);
  } catch (err) {
    alert('Bulk clear failed: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-trash"></i> Delete Selected Data';
    }
  }
};
