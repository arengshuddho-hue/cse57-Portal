// ===== Service Worker Registration (PWA) =====
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(console.error);
  });
}

try {
  const cached = localStorage.getItem('cse57_offline_data');
  if (cached) window.data = JSON.parse(cached);
} catch (e) {}

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getDatabase, ref, onValue, set, get, child } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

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

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ===== Apply admin-defined card layout =====
const LAYOUT_CACHE_KEY = 'cse57_card_layout';

function applyCardLayout(layout) {
  const grid = document.getElementById('mainGrid');
  if (!grid || !Array.isArray(layout)) return;

  const cardMap = {};
  grid.querySelectorAll('.card[data-id]').forEach(c => { cardMap[c.dataset.id] = c; });

  // reorder + hide/show
  layout.forEach(entry => {
    const el = cardMap[entry.id];
    if (!el) return;
    grid.appendChild(el);
    el.classList.toggle('admin-hidden', !!entry.hidden);
    delete cardMap[entry.id];
  });

  // layout-e nei emon card (new card) -> shesh e, visible
  Object.values(cardMap).forEach(el => {
    grid.appendChild(el);
    el.classList.remove('admin-hidden');
  });

  // Keep secret card at the end of the grid so it stays in place
  const secretCard = grid.querySelector('.secret-card');
  if (secretCard) grid.appendChild(secretCard);

  // Remove pre-hide style once dynamic classes are applied
  const earlyStyle = document.getElementById('earlyCardLayout');
  if (earlyStyle) earlyStyle.remove();

  if (typeof updateFilterCounts === 'function') updateFilterCounts();
}

// cache theke age apply (flash komate)
try {
  const cachedLayout = localStorage.getItem(LAYOUT_CACHE_KEY);
  if (cachedLayout) {
    const parsed = JSON.parse(cachedLayout);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => applyCardLayout(parsed));
    } else {
      applyCardLayout(parsed);
    }
  }
} catch (e) {}

// ===== Subject Metadata & Category Registry =====
const CATEGORY_META = {
  TICKER: { label: 'Info Ticker', icon: 'fa-bolt' },
  DSA2: { label: 'DSA 2', icon: 'fa-sitemap' },
  SE: { label: 'Software Engg', icon: 'fa-diagram-project' },
  MATH: { label: 'Complex Variables', icon: 'fa-square-root-variable' },
  NUM: { label: 'Numerical Methods', icon: 'fa-calculator' },
  DCOM: { label: 'Data Communication', icon: 'fa-network-wired' },
  IPLAB: { label: 'Internet Prog. Lab', icon: 'fa-globe' },
  LINKS: { label: 'Reference Links', icon: 'fa-link' },
  COURSES: { label: 'Upcoming Courses', icon: 'fa-graduation-cap' },
  FACULTY: { label: 'Faculty List', icon: 'fa-chalkboard-user' },
  CLASSROOM: { label: 'Classroom Code', icon: 'fa-hashtag' },
  GCLASSROOM: { label: 'Google Classroom', icon: 'fa-chalkboard' },
  GC_DSA_LAB: { label: 'DSA Lab', icon: 'fa-flask' },
  GC_DSA_THEORY: { label: 'DSA II Theory', icon: 'fa-sitemap' },
  GC_SE_THEORY: { label: 'SE Theory', icon: 'fa-diagram-project' },
  GC_SE_LAB: { label: 'SE Lab', icon: 'fa-laptop-code' },
  GC_DCOM_THEORY: { label: 'Data Comm Theory', icon: 'fa-network-wired' },
  GC_IPLAB: { label: 'IP Lab', icon: 'fa-globe' },
  CLSROUTINE: { label: 'Class Routine', icon: 'fa-table-list' },
  HACKATHON: { label: 'Upcoming Hackathon', icon: 'fa-laptop-code' },
  CP: { label: 'Upcoming CP', icon: 'fa-trophy' },
  CTF: { label: 'Upcoming CTF', icon: 'fa-flag' },
  PQS: { label: 'PQ Solutions', icon: 'fa-scroll' },
  ROUTINE: { label: 'Exam Routine', icon: 'fa-calendar-days' },
  NOTES: { label: 'Notes', icon: 'fa-book-open' },
  SUG: { label: 'Suggestions', icon: 'fa-lightbulb' },
  BOOKS: { label: 'Books', icon: 'fa-book' }
};

const SUBJECT_META_CACHE_KEY = 'cse57_subject_meta';
const SUBJECT_DEFAULTS = {
  DSA2:  { name: 'DSA 2',              modalName: 'DSA 2',              code: 'CSE0613221/222' },
  SE:    { name: 'Software Engg',      modalName: 'Software Engg',      code: 'CSE0613225/226' },
  MATH:  { name: 'Complex Variables',  modalName: 'Complex Variables',  code: 'MATH0541221' },
  NUM:   { name: 'Numerical Methods',  modalName: 'Numerical Methods',  code: 'CSE0541227' },
  DCOM:  { name: 'Data Comm.',         modalName: 'Data Communication', code: 'CSE0612223' },
  IPLAB: { name: 'Internet Prog. Lab', modalName: 'Internet Prog. Lab', code: 'CSE0613208' }
};
let currentSubjectMeta = {};
let notifications = [];
let notifLastSeen = parseInt(localStorage.getItem('cse57_notif_last_seen') || '0', 10);

function applySubjectMeta(meta) {
  currentSubjectMeta = (meta && typeof meta === 'object') ? meta : {};

  Object.entries(SUBJECT_DEFAULTS).forEach(([id, def]) => {
    const custom = currentSubjectMeta[id];
    const cardName = (custom && custom.name) ? String(custom.name) : def.name;
    const cardCode = (custom && custom.code) ? String(custom.code) : def.code;

    const cardEl = document.querySelector(`#mainGrid .card[data-id="${id}"]`);
    if (cardEl) {
      const nameEl = cardEl.querySelector('.name');
      const codeEl = cardEl.querySelector('.code');
      if (nameEl) nameEl.textContent = cardName;
      if (codeEl) codeEl.textContent = cardCode;
    }

    document.querySelectorAll('#quickbarPanel a[onclick]').forEach(a => {
      const attr = a.getAttribute('onclick') || '';
      if (attr.includes(`'${id}'`)) {
        const iconEl = a.querySelector('i');
        a.innerHTML = '';
        if (iconEl) a.appendChild(iconEl);
        a.appendChild(document.createTextNode(' ' + cardName));
      }
    });

    if (CATEGORY_META[id]) {
      CATEGORY_META[id].label = (custom && custom.name) ? String(custom.name) : def.modalName;
    }
  });

  if (typeof renderNotifications === 'function' && Array.isArray(notifications) && notifications.length) {
    renderNotifications();
  }
}

try {
  const cachedSubjectMeta = localStorage.getItem(SUBJECT_META_CACHE_KEY);
  if (cachedSubjectMeta) {
    const parsedMeta = JSON.parse(cachedSubjectMeta);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => applySubjectMeta(parsedMeta));
    } else {
      applySubjectMeta(parsedMeta);
    }
  }
} catch (e) {}

// ===== Startup Auto-Open Card State =====
const AUTO_OPEN_CACHE_KEY = 'cse57_auto_open_card';
let liveConfigCardsReady = false;
let liveAutoOpenReady = false;
let livePortalDataReady = false;
let liveSubjectMetaReady = false;
let autoOpenCardId = '';
let hasAutoOpenedOnLoad = false;

function openCardById(cardId) {
  if (!cardId || cardId === 'UPDATE' || /^secret/i.test(cardId)) return false;
  const cards = document.querySelectorAll('#mainGrid .card[data-id]');
  const cardEl = Array.from(cards).find(c => c.dataset.id === cardId);
  if (!cardEl) return false;
  if (cardEl.classList.contains('secret-card') || cardEl.classList.contains('admin-hidden')) return false;
  if (cardEl.tagName === 'A') return false;

  // Do not interrupt if user already opened another overlay
  if (document.querySelector('.overlay.on, .search-overlay.on, .quickbar-overlay.on')) return false;

  cardEl.click();
  return true;
}

function tryAutoOpenCard() {
  if (hasAutoOpenedOnLoad) return;
  if (!liveConfigCardsReady || !liveAutoOpenReady || !livePortalDataReady || !liveSubjectMetaReady) return;

  const trigger = () => {
    if (hasAutoOpenedOnLoad) return;
    hasAutoOpenedOnLoad = true;
    if (autoOpenCardId) {
      openCardById(autoOpenCardId);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', trigger, { once: true });
  } else {
    trigger();
  }
}

// live listener
onValue(ref(db, 'portalConfig/cards'), (snap) => {
  const layout = snap.val();
  if (layout) {
    applyCardLayout(layout);
    try { localStorage.setItem(LAYOUT_CACHE_KEY, JSON.stringify(layout)); } catch (e) {}
  }
  liveConfigCardsReady = true;
  tryAutoOpenCard();
});

onValue(ref(db, 'portalConfig/subjectMeta'), (snap) => {
  const meta = snap.val();
  const apply = () => applySubjectMeta(meta);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, { once: true });
  } else {
    apply();
  }
  try {
    if (meta && typeof meta === 'object') {
      localStorage.setItem(SUBJECT_META_CACHE_KEY, JSON.stringify(meta));
    } else {
      localStorage.removeItem(SUBJECT_META_CACHE_KEY);
    }
  } catch (e) {}
  liveSubjectMetaReady = true;
  tryAutoOpenCard();
});

onValue(ref(db, 'portalConfig/autoOpenCard'), (snap) => {
  autoOpenCardId = snap.exists() && snap.val() ? String(snap.val()) : '';
  try {
    if (autoOpenCardId) {
      localStorage.setItem(AUTO_OPEN_CACHE_KEY, autoOpenCardId);
    } else {
      localStorage.removeItem(AUTO_OPEN_CACHE_KEY);
    }
  } catch (e) {}
  liveAutoOpenReady = true;
  tryAutoOpenCard();
});

// ===== Secret Section C =====
let secretHash = localStorage.getItem('cse57_secret_hash') || null;
onValue(ref(db, 'portalConfig/secretHash'), (snap) => {
  secretHash = snap.val();
  if (secretHash) {
    try { localStorage.setItem('cse57_secret_hash', secretHash); } catch(e) {}
  }
});

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Desktop easter egg: keyboard-e "secret" type kora
let secretBuffer = '';
document.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;

  if (e.key && e.key.length === 1) {
    secretBuffer = (secretBuffer + e.key.toLowerCase()).slice(-6);
    if (secretBuffer === 'secret') {
      secretBuffer = '';
      if (typeof window.toggleSecretCard === 'function') {
        window.toggleSecretCard();
      }
    }
  }
});

window.openSecretGate = function () {
  if (sessionStorage.getItem('sc_ok') === '1') {
    return window.open_modal('Section C', 'Private Notes', 'SECRETC', 'fa-lock');
  }
  document.getElementById('m-title').textContent = 'Section C';
  document.getElementById('m-code').textContent = 'Password required';
  document.getElementById('m-icon').className = 'fa-solid fa-lock';
  document.getElementById('m-pdfs').innerHTML = `
    <input type="password" id="secretPassInput" class="vault-input" placeholder="Enter password" autocomplete="off"
           onkeydown="if(event.key==='Enter') checkSecretPass()">
    <button class="vault-btn" onclick="checkSecretPass()"><i class="fa-solid fa-unlock"></i> Unlock</button>
    <div id="secretMsg"></div>`;
  document.getElementById('overlay').classList.add('on');
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const i = document.getElementById('secretPassInput'); if (i) i.focus(); }, 60);
};

window.checkSecretPass = async function () {
  const input = document.getElementById('secretPassInput');
  const msg = document.getElementById('secretMsg');
  if (!input || !msg) return;
  if (!secretHash) {
    msg.innerHTML = '<div class="vault-msg err"><i class="fa-solid fa-circle-exclamation"></i><div>Password ekhono set kora hoy nai.</div></div>';
    return;
  }
  const h = await sha256(input.value);
  if (h === secretHash) {
    sessionStorage.setItem('sc_ok', '1');
    window.open_modal('Section C', 'Private Notes', 'SECRETC', 'fa-lock');
  } else {
    msg.innerHTML = '<div class="vault-msg err"><i class="fa-solid fa-circle-exclamation"></i><div>Wrong password.</div></div>';
    input.value = '';
  }
};

window.data = window.data || {};

// Fetch Live Data
onValue(ref(db, 'portalData'), (snapshot) => {
  const liveData = snapshot.val();
  if (liveData) {
    window.data = liveData;
    build_ticker();
    try { localStorage.setItem('cse57_offline_data', JSON.stringify(window.data)); } catch (e) {}
    cacheFilesForOffline(window.data);
  }
  livePortalDataReady = true;
  tryAutoOpenCard();
});

// ===== Offline File Caching (PDFs, images) =====
const FILE_CACHE_NAME = 'cse57c-files-v1';

async function cacheFilesForOffline(data){
  if(!('caches' in window)) return;
  try {
    const cache = await caches.open(FILE_CACHE_NAME);
    const urls = new Set();

    Object.values(data).forEach(items => {
      if(!Array.isArray(items)) return;
      items.forEach(item => {
        const url = typeof item === 'string' ? item : (item.content || item.file || item.link || '');
        if(url && /^https?:\/\//i.test(url) && url.includes('cloudinary.com')){
          urls.add(url);
        }
      });
    });

    for(const url of urls){
      const already = await cache.match(url);
      if(already) continue;
      try {
        const res = await fetch(url, { mode: 'cors' });
        if(res.ok) await cache.put(url, res);
      } catch(e) {
        // এই URL cache করা গেল না — চুপচাপ স্কিপ
      }
    }
  } catch(e){
    console.error('File caching failed', e);
  }
}

async function openFileOfflineAware(url, ev){
  if(navigator.onLine) return;

  ev.preventDefault();
  try {
    const cache = await caches.open(FILE_CACHE_NAME);
    const cached = await cache.match(url);
    if(cached){
      const blob = await cached.blob();
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
    } else {
      alert('This file is not saved for offline use yet. Open it once while online, and it will be available offline next time.');
    }
  } catch(e){
    alert('This file could not be opened offline.');
  }
}

// Build Scrolling Ticker
function build_ticker(){
  const track = document.getElementById('ticker-track');
  let items = window.data['TICKER'] || [];
  
  if(items.length === 0) {
    items = [{ content: 'Welcome to CSE-57 Academic Portal!' }];
  }
  
  const doubled = [...items, ...items, ...items];
  track.innerHTML = doubled.map(t => {
    const text = typeof t === 'string' ? t : (t.text || t.content || '');
    return `<span class="ticker-item"><i class="fa-solid fa-bolt"></i>${escapeHtml(text)}</span><span style="color:var(--gold);opacity:0.35;padding:0 4px">&#9670;</span>`;
  }).join('');
}

// UI Functions
window.isDark = true;
window.toggle_theme = function(){
  window.isDark = !window.isDark;
  document.body.classList.toggle('dark', window.isDark);
  document.body.classList.toggle('light', !window.isDark);
}

// Modal Logic (Completely Upgraded)
const GCLASSROOM_SUBJECTS = [
  { key: 'GC_DSA_LAB', label: 'DSA Lab', icon: 'fa-flask' },
  { key: 'GC_DSA_THEORY', label: 'DSA II Theory', icon: 'fa-sitemap' },
  { key: 'GC_SE_THEORY', label: 'SE Theory', icon: 'fa-diagram-project' },
  { key: 'GC_SE_LAB', label: 'SE Lab', icon: 'fa-laptop-code' },
  { key: 'GC_DCOM_THEORY', label: 'Data Comm Theory', icon: 'fa-network-wired' },
  { key: 'GC_IPLAB', label: 'IP Lab', icon: 'fa-globe' }
];

window.openClassroomHub = function(){
  document.getElementById('m-title').textContent = 'Google Classroom';
  document.getElementById('m-code').textContent = 'Select a subject';
  document.getElementById('m-icon').className = 'fa-solid fa-chalkboard';

  const list = document.getElementById('m-pdfs');
  list.innerHTML = '';

  GCLASSROOM_SUBJECTS.forEach(sub => {
    const count = (window.data[sub.key] || []).length;
    const div = document.createElement('div');
    div.className = 'pdf-item';
    div.style.cursor = 'pointer';
    div.innerHTML = `<div class="fi"><i class="fa-solid ${sub.icon}"></i></div><span class="pdf-label">${sub.label}</span><span class="pdf-num">${count}</span><i class="fa-solid fa-arrow-right pdf-arrow"></i>`;
    div.onclick = () => window.open_modal(sub.label, 'Google Classroom', sub.key, sub.icon);
    list.appendChild(div);
  });

  document.getElementById('overlay').classList.add('on');
  document.body.style.overflow = 'hidden';
}
// ===== Daily Auto-Synced Competitive Events (CP / Hackathon / CTF) =====
const EVENTS_CACHE_KEY = 'cse57_live_events_v1';
const EVENT_CATEGORIES = new Set(['CP', 'HACKATHON', 'CTF']);
let liveEventsState = { CP: [], HACKATHON: [], CTF: [], syncDate: '', syncedAt: 0 };
let firebaseEventsSnapshot = null;
let eventsFetching = false;
let activeModalContext = null;

function getTodayDhakaDateKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

try {
  const cachedEvents = localStorage.getItem(EVENTS_CACHE_KEY);
  if (cachedEvents) {
    const parsedEv = JSON.parse(cachedEvents);
    if (parsedEv && typeof parsedEv === 'object') {
      liveEventsState = {
        CP: Array.isArray(parsedEv.CP) ? parsedEv.CP : [],
        HACKATHON: Array.isArray(parsedEv.HACKATHON) ? parsedEv.HACKATHON : [],
        CTF: Array.isArray(parsedEv.CTF) ? parsedEv.CTF : [],
        syncDate: parsedEv.syncDate || '',
        syncedAt: Number(parsedEv.syncedAt || 0)
      };
    }
  }
} catch (e) {}

function getSyncedEventsForCategory(key) {
  const localList = Array.isArray(liveEventsState[key]) ? liveEventsState[key] : [];
  if (localList.length) return localList;
  const fbList = firebaseEventsSnapshot && Array.isArray(firebaseEventsSnapshot[key]) ? firebaseEventsSnapshot[key] : [];
  return fbList;
}

function getActiveEventsSyncDate() {
  if (liveEventsState.syncDate) return liveEventsState.syncDate;
  if (firebaseEventsSnapshot && firebaseEventsSnapshot.syncDate) return firebaseEventsSnapshot.syncDate;
  return '';
}

async function ensureDailyEventsSync(force = false) {
  if (eventsFetching) return;
  const todayKey = getTodayDhakaDateKey();
  const hasCachedData = liveEventsState.CP.length || liveEventsState.HACKATHON.length || liveEventsState.CTF.length;
  const isFreshToday = liveEventsState.syncDate === todayKey && (Date.now() - liveEventsState.syncedAt < 24 * 60 * 60 * 1000);
  if (!force && hasCachedData && isFreshToday) return;
  if (!navigator.onLine) return;

  eventsFetching = true;
  try {
    const res = await fetch(force ? '/api/events?fresh=1' : '/api/events');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data && data.success) {
      liveEventsState = {
        CP: Array.isArray(data.CP) ? data.CP : [],
        HACKATHON: Array.isArray(data.HACKATHON) ? data.HACKATHON : [],
        CTF: Array.isArray(data.CTF) ? data.CTF : [],
        syncDate: data.syncDate || todayKey,
        syncedAt: Number(data.syncedAt || Date.now())
      };
      try { localStorage.setItem(EVENTS_CACHE_KEY, JSON.stringify(liveEventsState)); } catch (e) {}
    }
  } catch (err) {
    console.warn('Events daily sync skipped:', err.message);
  } finally {
    eventsFetching = false;
    if (activeModalContext && EVENT_CATEGORIES.has(activeModalContext.key)) {
      const overlay = document.getElementById('overlay');
      if (overlay && overlay.classList.contains('on')) {
        window.open_modal(activeModalContext.name, activeModalContext.code, activeModalContext.key, activeModalContext.icon);
      }
    }
  }
}

window.refreshLiveEvents = function () {
  const btn = document.getElementById('eventRefreshBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Syncing...';
  }
  return ensureDailyEventsSync(true);
};

onValue(ref(db, 'portalConfig/syncedEvents'), (snap) => {
  const val = snap.val();
  if (val && typeof val === 'object') {
    firebaseEventsSnapshot = val;
    if (activeModalContext && EVENT_CATEGORIES.has(activeModalContext.key)) {
      const overlay = document.getElementById('overlay');
      if (overlay && overlay.classList.contains('on')) {
        window.open_modal(activeModalContext.name, activeModalContext.code, activeModalContext.key, activeModalContext.icon);
      }
    }
  }
});

ensureDailyEventsSync(false);

// ===== Saved Bookmarks ("Saved for Exam") + Contest Countdown & Google Calendar =====
const BOOKMARKS_KEY = 'cse57_bookmarks_v1';

function loadBookmarks() {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveBookmarksList(list) {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(list));
  } catch (_) {}
  updateBookmarkCountBadges();
}

function makeBookmarkId(category, type, title, content) {
  const cleanKey = String(content || title || '').trim();
  return `${String(category || 'PORTAL')}|${String(type || 'link')}|${cleanKey}`;
}

function isBookmarked(id) {
  return loadBookmarks().some(b => b && b.id === id);
}

function updateBookmarkCountBadges() {
  const count = loadBookmarks().length;
  const topBadge = document.getElementById('savedBookmarkCount');
  const qbBadge = document.getElementById('qbSavedCount');
  if (topBadge) topBadge.textContent = String(count);
  if (qbBadge) qbBadge.textContent = String(count);
}

function toggleBookmarkItem(payload) {
  if (!payload || !payload.id) return false;
  const list = loadBookmarks();
  const idx = list.findIndex(b => b && b.id === payload.id);
  let savedNow = false;
  if (idx >= 0) {
    list.splice(idx, 1);
    savedNow = false;
  } else {
    list.unshift({ ...payload, savedAt: Date.now() });
    savedNow = true;
  }
  saveBookmarksList(list);
  return savedNow;
}

function createBookmarkButton(payload, onChanged) {
  const btn = document.createElement('button');
  btn.type = 'button';
  const saved = isBookmarked(payload.id);
  btn.className = `item-action-btn bookmark-btn${saved ? ' is-saved' : ''}`;
  btn.title = saved ? 'Remove from Saved for Exam' : 'Save for Exam';
  btn.setAttribute('aria-label', btn.title);
  btn.innerHTML = `<i class="${saved ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>`;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggleBookmarkItem(payload);
    btn.classList.toggle('is-saved', nowSaved);
    btn.title = nowSaved ? 'Remove from Saved for Exam' : 'Save for Exam';
    btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = `<i class="${nowSaved ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>`;
    if (typeof onChanged === 'function') onChanged(nowSaved);
  });
  return btn;
}

function parseDurationToMs(durStr) {
  const s = String(durStr || '').trim();
  if (!s) return 2 * 3600 * 1000;
  // HH:MM format (e.g., AtCoder "01:40")
  const colonMatch = s.match(/^(\d+):(\d{2})$/);
  if (colonMatch) {
    return (Number(colonMatch[1]) * 60 + Number(colonMatch[2])) * 60 * 1000;
  }
  let totalMs = 0;
  const dMatch = s.match(/(\d+)\s*d/i);
  const hMatch = s.match(/(\d+)\s*h/i);
  const mMatch = s.match(/(\d+)\s*m/i);
  if (dMatch) totalMs += Number(dMatch[1]) * 86400 * 1000;
  if (hMatch) totalMs += Number(hMatch[1]) * 3600 * 1000;
  if (mMatch) totalMs += Number(mMatch[1]) * 60 * 1000;
  return totalMs > 0 ? totalMs : 2 * 3600 * 1000;
}

function hasRealEventStart(ev) {
  if (!ev) return false;
  if (ev.exactStart === false || ev.platform === 'Devpost') return false;
  return Number(ev.startMs) > 0;
}

function formatEventCountdown(startMs, durationStr) {
  const start = Number(startMs);
  if (!start || !Number.isFinite(start)) return null;
  const now = Date.now();
  const durMs = parseDurationToMs(durationStr);

  if (now >= start && now <= start + durMs) {
    return { label: 'Live Now', cls: 'is-live' };
  }
  const diff = start - now;
  if (diff <= 0) return null;

  const totalMins = Math.max(1, Math.floor(diff / 60000));
  const days = Math.floor(totalMins / 1440);
  const hrs = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;

  if (days >= 1) {
    return { label: `Starts in ${days}d${hrs ? ` ${hrs}h` : ''}`, cls: 'is-upcoming' };
  }
  if (hrs >= 1) {
    return { label: `Starts in ${hrs}h ${mins}m`, cls: 'is-soon' };
  }
  return { label: `Starts in ${mins}m`, cls: 'is-soon' };
}

function toGoogleCalendarUtc(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function buildGoogleCalendarUrl(ev) {
  if (!hasRealEventStart(ev)) return '';
  const start = Number(ev.startMs);
  const end = start + parseDurationToMs(ev.duration);
  const safeLink = safeExternalUrl(ev.content);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${ev.platform ? `[${ev.platform}] ` : ''}${ev.title || 'Contest'}`,
    dates: `${toGoogleCalendarUtc(start)}/${toGoogleCalendarUtc(end)}`,
    details: `Event Link: ${safeLink}\nMode: ${ev.mode || 'Online'}\nSynced from CSE-57 Section C Portal`,
    location: ev.mode === 'Onsite (BD)' ? 'Bangladesh (Onsite)' : safeLink
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function renderEventRowElement(ev, idx, categoryKey, categoryLabel, allowBookmark = true, onBookmarkChange = null) {
  const safeUrl = /^https?:\/\//i.test(ev.content || '') ? ev.content : '#';
  const num = idx + 1;
  const serial = num < 10 ? '0' + num : String(num);
  const evIcon = categoryKey === 'CP' ? 'fa-code' : categoryKey === 'CTF' ? 'fa-flag' : 'fa-laptop-code';
  const countdown = hasRealEventStart(ev) ? formatEventCountdown(ev.startMs, ev.duration) : null;
  const gcalUrl = buildGoogleCalendarUrl(ev);

  const metaBits = [
    `<span class="event-platform-pill">${escapeHtml(ev.platform || 'Event')}</span>`,
    countdown ? `<span class="event-countdown-pill ${countdown.cls}">${escapeHtml(countdown.label)}</span>` : '',
    ev.when ? `<span>${escapeHtml(ev.when)}</span>` : '',
    ev.duration ? `<span>· ${escapeHtml(ev.duration)}</span>` : '',
    ev.mode ? `<span class="event-mode-pill">${escapeHtml(ev.mode)}</span>` : ''
  ].filter(Boolean).join('');

  const wrap = document.createElement('div');
  wrap.className = 'resource-row-wrap';

  const a = document.createElement('a');
  a.href = safeUrl;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.className = 'pdf-item event-item';
  a.innerHTML = `
    <div class="fi"><i class="fa-solid ${evIcon}"></i></div>
    <div class="pdf-label">
      <span class="event-title-text">${escapeHtml(ev.title || 'Event')}</span>
      <div class="event-meta-row">${metaBits}</div>
    </div>
    <span class="pdf-num">${serial}</span>
    <i class="fa-solid fa-arrow-up-right-from-square pdf-arrow"></i>`;
  wrap.appendChild(a);

  const actionsCol = document.createElement('div');
  actionsCol.className = 'resource-row-actions';
  if (gcalUrl) {
    const cal = document.createElement('a');
    cal.href = gcalUrl;
    cal.target = '_blank';
    cal.rel = 'noopener noreferrer';
    cal.className = 'item-action-btn event-cal-btn';
    cal.title = 'Add to Google Calendar';
    cal.setAttribute('aria-label', 'Add to Google Calendar');
    cal.innerHTML = '<i class="fa-regular fa-calendar-plus"></i>';
    actionsCol.appendChild(cal);
  }
  if (allowBookmark) {
    const bmId = makeBookmarkId(categoryKey, 'event', ev.title, safeUrl);
    actionsCol.appendChild(createBookmarkButton({
      id: bmId,
      category: categoryKey,
      categoryLabel,
      type: 'event',
      title: ev.title || 'Event',
      content: safeUrl,
      platform: ev.platform || '',
      when: ev.when || '',
      duration: ev.duration || '',
      mode: ev.mode || '',
      startMs: Number(ev.startMs) || 0,
      exactStart: ev.exactStart !== false
    }, onBookmarkChange));
  }
  if (actionsCol.children.length) wrap.appendChild(actionsCol);
  return wrap;
}

window.clearAllBookmarks = function () {
  if (!confirm('Remove all Saved for Exam bookmarks from this device?')) return;
  saveBookmarksList([]);
  if (activeModalContext && activeModalContext.key === '__BOOKMARKS__') {
    window.openBookmarksModal();
  }
};

window.openBookmarksModal = function () {
  activeModalContext = {
    name: 'Saved for Exam',
    code: 'Personal Bookmarks · Stored on this device',
    key: '__BOOKMARKS__',
    icon: 'fa-bookmark'
  };
  document.getElementById('m-title').textContent = activeModalContext.name;
  document.getElementById('m-code').textContent = activeModalContext.code;
  document.getElementById('m-icon').className = 'fa-solid fa-bookmark';

  const list = document.getElementById('m-pdfs');
  list.innerHTML = '';
  const bookmarks = loadBookmarks();

  if (!bookmarks.length) {
    list.innerHTML = '<div class="empty-state"><i class="fa-regular fa-bookmark"></i>No saved items yet.<br><span style="font-size:0.85em;opacity:0.8;">Open any subject, note, PQ, or contest and tap the bookmark button to save it for exams.</span></div>';
    document.getElementById('overlay').classList.add('on');
    document.body.style.overflow = 'hidden';
    return;
  }

  const bar = document.createElement('div');
  bar.className = 'event-sync-bar';
  bar.innerHTML = `
    <span><i class="fa-solid fa-bookmark" style="color:#e2b96f;"></i> ${bookmarks.length} saved item${bookmarks.length === 1 ? '' : 's'} on this browser</span>
    <button type="button" class="event-sync-refresh bookmark-clear-btn" onclick="clearAllBookmarks()">
      <i class="fa-solid fa-trash-can"></i> Clear All
    </button>`;
  list.appendChild(bar);

  const refreshSavedView = () => window.openBookmarksModal();

  bookmarks.forEach((bm, idx) => {
    if (bm.type === 'event') {
      list.appendChild(renderEventRowElement(bm, idx, bm.category, bm.categoryLabel || bm.category, true, refreshSavedView));
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'resource-row-wrap';
    const catPill = `<span class="saved-cat-tag">${escapeHtml(bm.categoryLabel || bm.category || 'Portal')}</span>`;

    if (bm.type === 'text') {
      const div = document.createElement('div');
      div.className = 'info-box';
      div.innerHTML = `<i class="fa-solid fa-circle-info"></i> <div>${catPill}<strong>${escapeHtml(bm.title || 'Note')}</strong><br>${escapeHtml(bm.content || '').replace(/\n/g, '<br>')}</div>`;
      wrap.appendChild(div);
    } else if (bm.type === 'code') {
      const div = document.createElement('div');
      div.className = 'pdf-item code-type';
      div.innerHTML = `<div class="fi"><i class="fa-solid fa-hashtag"></i></div><span class="pdf-label">${escapeHtml(bm.title || 'Code')}${catPill}</span>`;
      const chip = document.createElement('span');
      chip.className = 'code-chip';
      chip.textContent = bm.content || '';
      chip.addEventListener('click', () => window.copy_code(chip, bm.content || ''));
      div.appendChild(chip);
      wrap.appendChild(div);
    } else {
      const safeUrl = safeExternalUrl(bm.content);
      const isImg = bm.type === 'image';
      const num = idx + 1;
      const serial = num < 10 ? '0' + num : String(num);
      const a = document.createElement('a');
      a.href = safeUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = `pdf-item ${isImg ? 'img-type' : 'pdf-type'}`;
      if (!isImg) {
        a.onclick = (ev) => {
          if (safeUrl === '#') { ev.preventDefault(); return false; }
          return openFileOfflineAware(safeUrl, ev);
        };
      }
      a.innerHTML = `<div class="fi"><i class="fa-solid ${isImg ? 'fa-image' : 'fa-file-pdf'}"></i></div><span class="pdf-label">${escapeHtml(bm.title || 'Saved File')}<small>${catPill}</small></span><span class="pdf-num">${serial}</span><i class="fa-solid fa-arrow-right pdf-arrow"></i>`;
      wrap.appendChild(a);
    }

    const actions = document.createElement('div');
    actions.className = 'resource-row-actions';
    actions.appendChild(createBookmarkButton(bm, refreshSavedView));
    wrap.appendChild(actions);
    list.appendChild(wrap);
  });

  document.getElementById('overlay').classList.add('on');
  document.body.style.overflow = 'hidden';
};

updateBookmarkCountBadges();

window.open_modal = function(name, code, key, icon){
  const subjDef = SUBJECT_DEFAULTS[key];
  const subjCustom = currentSubjectMeta[key];
  if (subjDef && subjCustom && (name === subjDef.name || name === subjDef.modalName)) {
    if (subjCustom.name) name = subjCustom.name;
    if (subjCustom.code) code = subjCustom.code;
  }

  activeModalContext = { name, code, key, icon };
  document.getElementById('m-title').textContent = name;
  document.getElementById('m-code').textContent = code;
  document.getElementById('m-icon').className = 'fa-solid ' + (icon || 'fa-file');
  
  const list = document.getElementById('m-pdfs');
  list.innerHTML = '';
  const files = window.data[key] || [];
  const isEventCategory = EVENT_CATEGORIES.has(key);
  const syncedEvents = isEventCategory ? getSyncedEventsForCategory(key) : [];

  if (isEventCategory) {
    ensureDailyEventsSync(false);
    const syncBar = document.createElement('div');
    syncBar.className = 'event-sync-bar';
    const syncDateLabel = getActiveEventsSyncDate();
    syncBar.innerHTML = `
      <span><i class="fa-solid fa-bolt"></i> Auto-synced daily (${syncDateLabel ? escapeHtml(syncDateLabel) + ' · ' : ''}BD Time · Online &amp; BD)</span>
      <button type="button" class="event-sync-refresh" id="eventRefreshBtn" onclick="refreshLiveEvents()">
        <i class="fa-solid fa-arrows-rotate"></i> Refresh
      </button>`;
    list.appendChild(syncBar);
  }
  
  if(!files.length && !syncedEvents.length){
    const emptyMsg = isEventCategory && eventsFetching
      ? '<div class="empty-state"><i class="fa-solid fa-spinner fa-spin"></i>Syncing upcoming events...</div>'
      : `<div class="empty-state"><i class="fa-regular fa-folder-open"></i>${isEventCategory ? 'No upcoming events found right now.' : 'Not available yet.'}</div>`;
    list.insertAdjacentHTML('beforeend', emptyMsg);
    document.getElementById('overlay').classList.add('on');
    document.body.style.overflow = 'hidden';
    return;
  }

  if (isEventCategory && files.length && syncedEvents.length) {
    list.insertAdjacentHTML('beforeend', '<div class="event-section-label">Pinned / Admin Added</div>');
  }
  
  const canBookmarkCategory = key !== 'SECRETC';

  files.forEach((item, i) => {
    let type = 'link';
    let title = name + ' File ' + (i+1);
    let content = '';
    
    // Fallback for old string data
    if (typeof item === 'string') {
      content = item;
      if (/\.(jpg|jpeg|png|gif|webp)$/i.test(item)) type = 'image';
    } else {
      type = item.type || 'link';
      title = item.title || item.label || item.name || title;
      content = item.content || item.file || item.link || item.code || '';
      
      // Auto-detect old data structures
      if (key === 'CLASSROOM' && item.code) type = 'code';
    }

    const bmPayload = {
      id: makeBookmarkId(key, type, title, content),
      category: key,
      categoryLabel: name,
      type,
      title,
      content
    };

    if (type === 'image') {
      const safeUrl = safeExternalUrl(content);
      const imgWrap = document.createElement('div');
      imgWrap.className = 'routine-img-wrap';
      imgWrap.innerHTML = `<img src="${escapeHtml(safeUrl)}" alt="${escapeHtml(title)}">`;
      list.appendChild(imgWrap);

      const row = document.createElement('div');
      row.className = 'resource-row-wrap';
      const a = document.createElement('a');
      a.href = safeUrl; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = 'pdf-item img-type';
      a.innerHTML = `<div class="fi"><i class="fa-solid fa-expand"></i></div><span class="pdf-label">${escapeHtml(title)} (Full Screen)</span><span class="pdf-num">0${i+1}</span>`;
      row.appendChild(a);
      if (canBookmarkCategory) {
        const actions = document.createElement('div');
        actions.className = 'resource-row-actions';
        actions.appendChild(createBookmarkButton(bmPayload));
        row.appendChild(actions);
      }
      list.appendChild(row);
    } 
    else if (type === 'text') {
      const row = document.createElement('div');
      row.className = 'resource-row-wrap';
      const div = document.createElement('div');
      div.className = 'info-box';
      div.innerHTML = `<i class="fa-solid fa-circle-info"></i> <div><strong>${escapeHtml(title)}</strong><br>${escapeHtml(content).replace(/\n/g, '<br>')}</div>`;
      row.appendChild(div);
      if (canBookmarkCategory) {
        const actions = document.createElement('div');
        actions.className = 'resource-row-actions';
        actions.appendChild(createBookmarkButton(bmPayload));
        row.appendChild(actions);
      }
      list.appendChild(row);
    }
    else if (type === 'code') {
      const row = document.createElement('div');
      row.className = 'resource-row-wrap';
      const div = document.createElement('div');
      div.className = 'pdf-item code-type';
      div.innerHTML = `<div class="fi"><i class="fa-solid fa-hashtag"></i></div><span class="pdf-label">${escapeHtml(title)}</span>`;
      const chip = document.createElement('span');
      chip.className = 'code-chip';
      chip.textContent = content;
      chip.addEventListener('click', () => window.copy_code(chip, content));
      div.appendChild(chip);
      row.appendChild(div);
      if (canBookmarkCategory) {
        const actions = document.createElement('div');
        actions.className = 'resource-row-actions';
        actions.appendChild(createBookmarkButton(bmPayload));
        row.appendChild(actions);
      }
      list.appendChild(row);
    }
    else {
      // Default: Link (PDF, YouTube, etc.)
      const safeUrl = safeExternalUrl(content);
      const row = document.createElement('div');
      row.className = 'resource-row-wrap';
      const a = document.createElement('a');
      a.href = safeUrl; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = 'pdf-item pdf-type';
      a.onclick = (ev) => {
        if (safeUrl === '#') { ev.preventDefault(); return false; }
        return openFileOfflineAware(safeUrl, ev);
      };
      
      let iconClass = 'fa-file-pdf';
      let iconColorClass = 'pdf-type'; 
      
      if(content.includes('youtube.com') || content.includes('youtu.be')) {
        iconClass = 'fa-youtube fa-brands';
        iconColorClass = 'hack-type'; 
      }
      else if(content.includes('drive.google.com')) {
        iconClass = 'fa-google-drive fa-brands';
        iconColorClass = 'links-type'; 
      }
      else if(content.includes('github.com')) {
        iconClass = 'fa-github fa-brands';
        iconColorClass = 'routine-type';
      }
      
      a.innerHTML = `<div class="fi ${iconColorClass}"><i class="${iconClass.includes('fa-brands') ? '' : 'fa-solid'} ${iconClass}"></i></div><span class="pdf-label">${escapeHtml(title)}</span><span class="pdf-num">0${i+1}</span><i class="fa-solid fa-arrow-right pdf-arrow"></i>`;
      row.appendChild(a);
      if (canBookmarkCategory) {
        const actions = document.createElement('div');
        actions.className = 'resource-row-actions';
        actions.appendChild(createBookmarkButton(bmPayload));
        row.appendChild(actions);
      }
      list.appendChild(row);
    }
  });

  if (isEventCategory && syncedEvents.length) {
    if (files.length) {
      list.insertAdjacentHTML('beforeend', '<div class="event-section-label">Upcoming Live Events</div>');
    }
    syncedEvents.forEach((ev, idx) => {
      list.appendChild(renderEventRowElement(ev, idx, key, name, true, null));
    });
  }
  
  document.getElementById('overlay').classList.add('on');
  document.body.style.overflow = 'hidden';
}

window.copy_code = function(el, code){
  navigator.clipboard.writeText(code).then(()=>{
    const old = el.textContent;
    el.textContent = 'Copied!';
    setTimeout(() => { el.textContent = old; }, 1200);
  });
}

window.close_modal = function(){
  activeModalContext = null;
  document.getElementById('overlay').classList.remove('on');
  document.body.style.overflow = '';
}
window.close_outside = function(e){
  if(e.target.id === 'overlay') window.close_modal();
}
document.addEventListener('keydown', e => {
  if(e.key === 'Escape') window.close_modal();
});

// ===== Search Palette (Cmd+K) =====
let paletteActiveIndex = -1;
let paletteMatches = [];

function normalize(str){
  return (str || '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}

// Card data collected from existing onclick attributes, no HTML change needed
function getSearchIndex(){
  const cards = document.querySelectorAll('.grid .card[onclick]');
  const index = [];
  cards.forEach(card => {
    const onclickStr = card.getAttribute('onclick') || '';
    const m = onclickStr.match(/open_modal\('([^']*)','([^']*)','([^']*)','([^']*)'\)/);
    if(m){
      const key = m[3];
      const custom = currentSubjectMeta[key];
      index.push({
        name: (custom && custom.name) ? custom.name : m[1],
        code: (custom && custom.code) ? custom.code : m[2],
        key,
        icon: m[4]
      });
    }
  });
  return index;
}

window.openSearchPalette = function(){
  document.getElementById('searchOverlay').classList.add('on');
  document.body.style.overflow = 'hidden';
  const input = document.getElementById('paletteInput');
  input.value = '';
  paletteSearch('');
  setTimeout(() => input.focus(), 50);
}

window.closeSearchPalette = function(){
  document.getElementById('searchOverlay').classList.remove('on');
  document.body.style.overflow = '';
}

window.closeSearchOutside = function(e){
  if(e.target.id === 'searchOverlay') closeSearchPalette();
}

function getItemSearchIndex(){
  const index = [];
  Object.keys(window.data || {}).forEach(catKey => {
    if(catKey === 'TICKER') return;
    const meta = CATEGORY_META[catKey];
    if(!meta) return;
    const items = window.data[catKey] || [];
    items.forEach(item => {
      if(typeof item === 'string') return;
      const title = item.title || item.label || item.name;
      if(!title) return;
      index.push({
        name: title,
        code: meta.label,
        key: catKey,
        icon: meta.icon
      });
    });
  });

  EVENT_CATEGORIES.forEach(catKey => {
    const meta = CATEGORY_META[catKey];
    const events = getSyncedEventsForCategory(catKey);
    events.forEach(ev => {
      if (!ev || !ev.title) return;
      index.push({
        name: ev.title,
        code: `${ev.platform || meta.label}${ev.when ? ' · ' + ev.when : ''}`,
        key: catKey,
        icon: meta.icon
      });
    });
  });

  return index;
}

window.paletteSearch = function(query){
  const q = normalize(query);
  const emptyState = document.getElementById('paletteEmptyState');
  const resultsBox = document.getElementById('paletteResults');
  const noResult = document.getElementById('paletteNoResult');

  if(!q){
    emptyState.style.display = 'block';
    resultsBox.style.display = 'none';
    resultsBox.innerHTML = '';
    noResult.style.display = 'none';
    paletteMatches = [];
    paletteActiveIndex = -1;
    return;
  }

  const all = [...getSearchIndex(), ...getItemSearchIndex()];
  paletteMatches = all.filter(item =>
    normalize(item.name).includes(q) || normalize(item.code).includes(q)
  ).slice(0, 10);

  emptyState.style.display = 'none';

  if(paletteMatches.length === 0){
    resultsBox.style.display = 'none';
    resultsBox.innerHTML = '';
    noResult.style.display = 'flex';
    paletteActiveIndex = -1;
    return;
  }

  noResult.style.display = 'none';
  resultsBox.style.display = 'flex';
  paletteActiveIndex = 0;

  resultsBox.innerHTML = paletteMatches.map((item, i) => `
    <div class="palette-row ${i === 0 ? 'active' : ''}" data-index="${i}"
         onmouseenter="setPaletteActive(${i})"
         onclick="chooseMatch(${i})">
      <div class="fi"><i class="fa-solid ${item.icon}"></i></div>
      <div class="palette-row-text">
        <div class="palette-row-name">${escapeHtml(item.name)}</div>
        <div class="palette-row-code">${escapeHtml(item.code)}</div>
      </div>
      <i class="fa-solid fa-arrow-right palette-row-arrow"></i>
    </div>
  `).join('');
}

window.setPaletteActive = function(i){
  paletteActiveIndex = i;
  document.querySelectorAll('.palette-row').forEach(r => r.classList.remove('active'));
  const row = document.querySelector(`.palette-row[data-index="${i}"]`);
  if(row) row.classList.add('active');
}

window.chooseMatch = function(i){
  const item = paletteMatches[i];
  if(!item) return;
  closeSearchPalette();
  window.open_modal(item.name, item.code, item.key, item.icon);
}

// Keyboard: Cmd/Ctrl+K to open, Esc to close, Arrow keys + Enter inside palette
document.addEventListener('keydown', function(e){
  const isOpen = document.getElementById('searchOverlay').classList.contains('on');

  if((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){
    e.preventDefault();
    isOpen ? closeSearchPalette() : window.openSearchPalette();
    return;
  }

  if(!isOpen) return;

  if(e.key === 'Escape'){
    closeSearchPalette();
  } else if(e.key === 'ArrowDown'){
    e.preventDefault();
    if(paletteMatches.length){
      paletteActiveIndex = (paletteActiveIndex + 1) % paletteMatches.length;
      setPaletteActive(paletteActiveIndex);
    }
  } else if(e.key === 'ArrowUp'){
    e.preventDefault();
    if(paletteMatches.length){
      paletteActiveIndex = (paletteActiveIndex - 1 + paletteMatches.length) % paletteMatches.length;
      setPaletteActive(paletteActiveIndex);
    }
  } else if(e.key === 'Enter'){
    e.preventDefault();
    if(paletteActiveIndex >= 0) chooseMatch(paletteActiveIndex);
  }
});


const vaultFirebaseConfig = {
  apiKey: "AIzaSyDtECNnScV_uie6qvmb-HAxQ6dKDglxOfA",
  authDomain: "c-uits.firebaseapp.com",
  databaseURL: "https://c-uits-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "c-uits",
  storageBucket: "c-uits.firebasestorage.app",
  messagingSenderId: "1048855243261",
  appId: "1:1048855243261:web:57835bd57476d65c181194"
};

const CLOUDINARY_CLOUD_NAME = "dwvomd7wd";
const CLOUDINARY_UPLOAD_PRESET = "CSE57C";


const VAULT_NOTE_TTL_MS = 30 * 24 * 60 * 60 * 1000; 

const vaultApp = initializeApp(vaultFirebaseConfig, "vaultApp");
const vaultDb = getDatabase(vaultApp);

let vaultContentType = 'text'; 
let vaultChosenFile = null;
let currentVaultCode = null; 

function sanitizeVaultCode(raw){
  // Keep codes URL/DB-key safe: letters, numbers, dash, underscore only
  return (raw || '').trim().replace(/[.#$\[\]\/\s]/g, '-').slice(0, 60);
}

window.openVaultModal = function(){
  document.getElementById('vaultOverlay').classList.add('on');
  document.body.style.overflow = 'hidden';
  switchVaultTab('access');
}

window.closeVaultModal = function(){
  document.getElementById('vaultOverlay').classList.remove('on');
  document.body.style.overflow = '';
}

window.closeVaultOutside = function(e){
  if(e.target.id === 'vaultOverlay') window.closeVaultModal();
}

document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){
    const v = document.getElementById('vaultOverlay');
    if(v && v.classList.contains('on')) window.closeVaultModal();
  }
});

window.switchVaultTab = function(tab){
  const accessBtn = document.getElementById('vaultTabAccessBtn');
  const createBtn = document.getElementById('vaultTabCreateBtn');
  const accessPane = document.getElementById('vaultAccessPane');
  const createPane = document.getElementById('vaultCreatePane');

  if(tab === 'access'){
    accessBtn.classList.add('active'); createBtn.classList.remove('active');
    accessPane.style.display = 'flex'; createPane.style.display = 'none';
  } else {
    createBtn.classList.add('active'); accessBtn.classList.remove('active');
    createPane.style.display = 'flex'; accessPane.style.display = 'none';
  }
}

window.generateVaultCode = function(){
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for(let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  document.getElementById('vaultCreateCode').value = code;
}

window.setVaultContentType = function(type){
  vaultContentType = type;
  vaultChosenFile = null;

  document.querySelectorAll('#vaultTypeToggle .vault-type-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.type === type);
  });

  const textWrap = document.getElementById('vaultTextWrap');
  const webWrap = document.getElementById('vaultWebWrap');
  const fileWrap = document.getElementById('vaultFileWrap');
  const langWrap = document.getElementById('vaultLangWrap');
  const textarea = document.getElementById('vaultTextInput');
  const dropText = document.getElementById('vaultFileDropText');
  const fileInput = document.getElementById('vaultFileInput');
  const createRunBtn = document.getElementById('vaultCreateRunBtn');

  document.getElementById('vaultCreateRunOutput').innerHTML = '';
  document.getElementById('vaultWebRunOutput').innerHTML = '';

  if(type === 'code'){
    langWrap.style.display = 'block';
    fileWrap.style.display = 'none';
    onVaultLangChange();
  } else if(type === 'text'){
    langWrap.style.display = 'none';
    fileWrap.style.display = 'none';
    webWrap.style.display = 'none';
    textWrap.style.display = 'block';
    textarea.classList.remove('as-code');
    textarea.placeholder = 'Write your note here...';
    createRunBtn.style.display = 'none';
  } else {
    langWrap.style.display = 'none';
    textWrap.style.display = 'none';
    webWrap.style.display = 'none';
    fileWrap.style.display = 'block';
    fileInput.accept = type === 'image' ? 'image/*' : 'application/pdf';
    dropText.textContent = type === 'image' ? 'Click to choose an image' : 'Click to choose a PDF';
  }
}

window.onVaultLangChange = function(){
  const lang = document.getElementById('vaultLangSelect').value;
  const textWrap = document.getElementById('vaultTextWrap');
  const webWrap = document.getElementById('vaultWebWrap');
  const textarea = document.getElementById('vaultTextInput');
  const createRunBtn = document.getElementById('vaultCreateRunBtn');

  document.getElementById('vaultCreateRunOutput').innerHTML = '';
  document.getElementById('vaultWebRunOutput').innerHTML = '';

  if(lang === 'web'){
    textWrap.style.display = 'none';
    webWrap.style.display = 'block';
  } else {
    textWrap.style.display = 'block';
    webWrap.style.display = 'none';
    textarea.classList.add('as-code');
    textarea.placeholder = 'Paste or write your code here...';
    createRunBtn.style.display = 'flex';
  }
}

window.switchWebPanel = function(panel){
  document.querySelectorAll('#vaultWebWrap .vault-web-tab').forEach(t => t.classList.toggle('active', t.dataset.panel === panel));
  document.getElementById('vaultWebHtml').style.display = panel === 'html' ? 'block' : 'none';
  document.getElementById('vaultWebCss').style.display = panel === 'css' ? 'block' : 'none';
  document.getElementById('vaultWebJs').style.display = panel === 'js' ? 'block' : 'none';
}

window.onVaultFileChosen = function(input){
  const f = input.files && input.files[0];
  vaultChosenFile = f || null;
  const dropText = document.getElementById('vaultFileDropText');
  dropText.textContent = f ? f.name : 'Click to choose a file';
}

function vaultShowMsg(containerId, kind, html){
  document.getElementById(containerId).innerHTML =
    `<div class="vault-msg ${kind}"><i class="fa-solid ${kind === 'ok' ? 'fa-circle-check' : kind === 'err' ? 'fa-circle-exclamation' : 'fa-spinner fa-spin'}"></i><div>${html}</div></div>`;
}

async function uploadToCloudinary(file){
  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  const res = await fetch(url, { method: 'POST', body: formData });
  if(!res.ok) throw new Error('Upload failed (' + res.status + ')');
  const result = await res.json();
  if(!result.secure_url) throw new Error('No URL returned from upload');
  return result.secure_url;
}

window.saveVaultNote = async function(){
  const rawCode = document.getElementById('vaultCreateCode').value;
  const code = sanitizeVaultCode(rawCode);
  const saveBtn = document.getElementById('vaultSaveBtn');

  if(!code){
    vaultShowMsg('vaultCreateResult', 'err', 'Please set a code before saving.');
    return;
  }

  let payload = null;

    if(vaultContentType === 'text'){
    const text = document.getElementById('vaultTextInput').value;
    if(!text.trim()){
      vaultShowMsg('vaultCreateResult', 'err', 'Note is empty — write something first.');
      return;
    }
    payload = { mode: 'text', content: text, createdAt: Date.now() };
  } else if(vaultContentType === 'code'){
    const lang = document.getElementById('vaultLangSelect').value;
    if(lang === 'web'){
      const html = document.getElementById('vaultWebHtml').value;
      const css = document.getElementById('vaultWebCss').value;
      const js = document.getElementById('vaultWebJs').value;
      if(!html.trim() && !css.trim() && !js.trim()){
        vaultShowMsg('vaultCreateResult', 'err', 'Note is empty — write something first.');
        return;
      }
      payload = { mode: 'code', language: 'web', content: JSON.stringify({html, css, js}), createdAt: Date.now() };
    } else {
      const text = document.getElementById('vaultTextInput').value;
      if(!text.trim()){
        vaultShowMsg('vaultCreateResult', 'err', 'Note is empty — write something first.');
        return;
      }
      payload = { mode: 'code', language: lang, content: text, createdAt: Date.now() };
    }
  } else {
    if(!vaultChosenFile){
      vaultShowMsg('vaultCreateResult', 'err', 'Please choose a file first.');
      return;
    }
  }

  saveBtn.disabled = true;
  vaultShowMsg('vaultCreateResult', 'loading', 'Checking code availability...');

  try {
    // Don't silently overwrite an existing note
    const existing = await get(child(ref(vaultDb), 'notes/' + code));
    if(existing.exists()){
      vaultShowMsg('vaultCreateResult', 'err', 'This code is already taken. Please choose another one.');
      saveBtn.disabled = false;
      return;
    }

    if(vaultContentType === 'image' || vaultContentType === 'pdf'){
      vaultShowMsg('vaultCreateResult', 'loading', 'Uploading file...');
      const url = await uploadToCloudinary(vaultChosenFile);
      payload = { mode: vaultContentType, content: url, createdAt: Date.now() };
    }

    vaultShowMsg('vaultCreateResult', 'loading', 'Saving your note...');
    await set(ref(vaultDb, 'notes/' + code), payload);

    vaultShowMsg('vaultCreateResult', 'ok',
      `Saved! Your code is <strong>${code}</strong> — write it down, this is the only way back in. Notes are automatically deleted after 30 days.`);

       // reset form
    document.getElementById('vaultCreateCode').value = '';
    document.getElementById('vaultTextInput').value = '';
    document.getElementById('vaultWebHtml').value = '';
    document.getElementById('vaultWebCss').value = '';
    document.getElementById('vaultWebJs').value = '';
    document.getElementById('vaultWebRunOutput').innerHTML = '';
    document.getElementById('vaultCreateRunOutput').innerHTML = '';
    vaultChosenFile = null;
    document.getElementById('vaultFileInput').value = '';
    const dropText = document.getElementById('vaultFileDropText');
    if(dropText) dropText.textContent = 'Click to choose a file';

  } catch(err){
    console.error(err);
    vaultShowMsg('vaultCreateResult', 'err', 'Something went wrong saving your note. Please try again.');
  } finally {
    saveBtn.disabled = false;
  }
}

window.fetchVaultNote = async function(){
  const rawCode = document.getElementById('vaultAccessCode').value;
  const code = sanitizeVaultCode(rawCode);

  if(!code){
    vaultShowMsg('vaultAccessResult', 'err', 'Please enter a code.');
    return;
  }

  vaultShowMsg('vaultAccessResult', 'loading', 'Looking up your note...');

  try {
    const snap = await get(child(ref(vaultDb), 'notes/' + code));
    if(!snap.exists()){
      vaultShowMsg('vaultAccessResult', 'err', 'No note found for this code. Double-check and try again.');
      return;
    }

    const note = snap.val();

    // Auto-expire: notes older than 30 days are deleted on access
    if(note.createdAt && (Date.now() - note.createdAt > VAULT_NOTE_TTL_MS)){
      await set(ref(vaultDb, 'notes/' + code), null);
      vaultShowMsg('vaultAccessResult', 'err', 'This note has expired and was automatically deleted. Notes are kept for 30 days only.');
      return;
    }

    currentVaultCode = code;
    renderVaultNote(note, code);

  } catch(err){
    console.error(err);
    vaultShowMsg('vaultAccessResult', 'err', 'Something went wrong fetching your note. Please try again.');
  }
}

function escapeHtml(str){
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeExternalUrl(raw){
  const val = String(raw || '').trim();
  if (!val) return '#';
  if (/^(https?:\/\/|mailto:)/i.test(val) || /^(\.\/|\/)?assets\//i.test(val)) {
    return val;
  }
  return '#';
}

function getExpiryLabel(createdAt){
  if(!createdAt) return '';
  const msLeft = createdAt + VAULT_NOTE_TTL_MS - Date.now();
  if(msLeft <= 0) return 'Expiring soon.';
  const daysLeft = Math.ceil(msLeft / (24 * 60 * 60 * 1000));
  if(daysLeft <= 1) return 'Expires in less than a day (notes auto-delete after 30 days).';
  return `Expires in ${daysLeft} days (notes auto-delete after 30 days).`;
}

function renderVaultNote(note, code){
  const box = document.getElementById('vaultAccessResult');
  const badgeLabel = { text: 'TEXT NOTE', code: 'CODE SNIPPET', image: 'IMAGE', pdf: 'PDF' }[note.mode] || 'NOTE';
  let bodyHtml = '';

    if(note.mode === 'text'){
    bodyHtml = `<div class="vault-note-text">${escapeHtml(note.content)}</div>`;
  } else if(note.mode === 'code'){
    if(note.language === 'web'){
      let parts;
      try { parts = JSON.parse(note.content); } catch(e){ parts = { html: note.content, css: '', js: '' }; }
      bodyHtml = `
        <div class="vault-web-view-tabs">
          <button class="vault-web-tab active" onclick="switchViewWebPanel(this,'html')"><i class="fa-brands fa-html5"></i> HTML</button>
          <button class="vault-web-tab" onclick="switchViewWebPanel(this,'css')"><i class="fa-brands fa-css3-alt"></i> CSS</button>
          <button class="vault-web-tab" onclick="switchViewWebPanel(this,'js')"><i class="fa-brands fa-js"></i> JS</button>
        </div>
        <pre class="vault-note-code" id="vaultViewHtml"><code>${escapeHtml(parts.html || '')}</code></pre>
        <pre class="vault-note-code" id="vaultViewCss" style="display:none;"><code>${escapeHtml(parts.css || '')}</code></pre>
        <pre class="vault-note-code" id="vaultViewJs" style="display:none;"><code>${escapeHtml(parts.js || '')}</code></pre>
        <div id="vaultRunOutput"></div>`;
    } else {
      bodyHtml = `<pre class="vault-note-code"><code>${escapeHtml(note.content)}</code></pre><div id="vaultRunOutput"></div>`;
    }
  } else if(note.mode === 'image'){
    const safeImg = safeExternalUrl(note.content);
    bodyHtml = `<div class="vault-note-image"><img src="${escapeHtml(safeImg)}" alt="Saved note image"></div>`;
  } else if(note.mode === 'pdf'){
    const safePdf = safeExternalUrl(note.content);
    bodyHtml = `<a class="vault-note-pdf-link" href="${escapeHtml(safePdf)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i> Open PDF <i class="fa-solid fa-arrow-up-right-from-square" style="margin-left:auto"></i></a>`;
  }

  const canExpand = (note.mode === 'text' || (note.mode === 'code' && note.language !== 'web'));
  const expiryLabel = getExpiryLabel(note.createdAt);

  box.innerHTML = `
    <div class="vault-note-view">
      <div class="vault-note-meta">
        <span class="vault-note-badge">${badgeLabel}</span>
                <div class="vault-note-actions">
          ${note.mode === 'code' ? `<button class="vault-run-btn" id="vaultRunBtn"><i class="fa-solid fa-play"></i> Run</button>` : ''}
          ${canExpand ? `<button class="vault-copy-btn" id="vaultExpandBtn"><i class="fa-solid fa-expand"></i> Full Screen</button>` : ''}
          ${canExpand ? `<button class="vault-copy-btn" id="vaultCopyBtn"><i class="fa-solid fa-copy"></i> Copy</button>` : ''}
          <button class="vault-copy-btn vault-delete-btn" id="vaultDeleteBtn"><i class="fa-solid fa-trash"></i> Delete</button>
        </div>
      </div>
      ${bodyHtml}
      ${expiryLabel ? `<div class="vault-expiry-note"><i class="fa-regular fa-clock"></i> ${expiryLabel}</div>` : ''}
    </div>
  `;

  if(canExpand){
    document.getElementById('vaultCopyBtn').addEventListener('click', () => {
      navigator.clipboard.writeText(note.content).then(() => {
        const btn = document.getElementById('vaultCopyBtn');
        const old = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied';
        setTimeout(() => { btn.innerHTML = old; }, 1200);
      });
    });

    document.getElementById('vaultExpandBtn').addEventListener('click', () => {
      window.openVaultFullscreen(note);
    });
  }

   document.getElementById('vaultDeleteBtn').addEventListener('click', () => {
    confirmDeleteVaultNote(code);
  });

  if(note.mode === 'code'){
    const runBtn = document.getElementById('vaultRunBtn');
    if(runBtn){
      runBtn.addEventListener('click', () => runVaultCode(note));
    }
  }
}

function confirmDeleteVaultNote(code){
  const btn = document.getElementById('vaultDeleteBtn');
  if(!btn) return;

  if(btn.dataset.confirming === 'true'){
    deleteVaultNoteNow(code);
    return;
  }

  btn.dataset.confirming = 'true';
  btn.classList.add('confirming');
  const old = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Click again to confirm';

  setTimeout(() => {
    if(btn && btn.dataset && btn.dataset.confirming === 'true'){
      btn.dataset.confirming = 'false';
      btn.classList.remove('confirming');
      btn.innerHTML = old;
    }
  }, 3000);
}

async function deleteVaultNoteNow(code){
  const btn = document.getElementById('vaultDeleteBtn');
  if(btn) btn.disabled = true;
  try {
    await set(ref(vaultDb, 'notes/' + code), null);
    vaultShowMsg('vaultAccessResult', 'ok', 'Note deleted successfully.');
    document.getElementById('vaultAccessCode').value = '';
    currentVaultCode = null;
  } catch(err){
    console.error(err);
    vaultShowMsg('vaultAccessResult', 'err', 'Could not delete the note. Please try again.');
  }
}

window.openVaultFullscreen = function(note){
  const overlay = document.getElementById('vaultFullscreenOverlay');
  const body = document.getElementById('vaultFullscreenBody');
  const label = document.getElementById('vaultFullscreenLabel');

  label.textContent = note.mode === 'code' ? 'CODE SNIPPET' : 'TEXT NOTE';

  if(note.mode === 'code'){
    body.innerHTML = `<pre class="vault-fs-code"><code>${escapeHtml(note.content)}</code></pre>`;
  } else {
    body.innerHTML = `<div class="vault-fs-text">${escapeHtml(note.content)}</div>`;
  }

  const copyBtn = document.getElementById('vaultFullscreenCopyBtn');
  if(copyBtn){
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(note.content).then(() => {
        const oldHtml = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied';
        setTimeout(() => { copyBtn.innerHTML = oldHtml; }, 1200);
      });
    };
  }

  overlay.classList.add('on');
  document.body.style.overflow = 'hidden';
}

window.openVaultEditorFullscreen = function(){
  const overlay = document.getElementById('vaultFullscreenOverlay');
  const body = document.getElementById('vaultFullscreenBody');
  const label = document.getElementById('vaultFullscreenLabel');
  const copyBtn = document.getElementById('vaultFullscreenCopyBtn');

  const textarea = document.getElementById('vaultTextInput');
  const isCode = vaultContentType === 'code';

  label.textContent = isCode ? 'CODE SNIPPET · EDITING' : 'TEXT NOTE · EDITING';

  body.innerHTML = `<textarea id="vaultFsEditTextarea" class="vault-fs-edit-textarea ${isCode ? 'as-code' : ''}" placeholder="${isCode ? 'Paste or write your code here...' : 'Write your note here...'}" spellcheck="false"></textarea>`;

  const fsTextarea = document.getElementById('vaultFsEditTextarea');
  fsTextarea.value = textarea.value;

  fsTextarea.addEventListener('input', () => {
    textarea.value = fsTextarea.value;
  });

  if(copyBtn){
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(fsTextarea.value).then(() => {
        const oldHtml = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied';
        setTimeout(() => { copyBtn.innerHTML = oldHtml; }, 1200);
      });
    };
  }

  overlay.classList.add('on');
  document.body.style.overflow = 'hidden';
  setTimeout(() => fsTextarea.focus(), 60);
}

window.closeVaultFullscreen = function(){
  document.getElementById('vaultFullscreenOverlay').classList.remove('on');
  document.body.style.overflow = '';
}

window.closeVaultFullscreenOutside = function(e){
  if(e.target.id === 'vaultFullscreenOverlay') window.closeVaultFullscreen();
}

document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){
    const fs = document.getElementById('vaultFullscreenOverlay');
    if(fs && fs.classList.contains('on')) window.closeVaultFullscreen();
  }
});

onValue(ref(db, 'notifications'), (snapshot) => {
  const val = snapshot.val() || {};
  notifications = Object.entries(val)
    .map(([id, n]) => ({ id, ...n }))
    .filter(n => n && n.category !== 'SECRETC' && !/^secret/i.test(n.category || '') && !/section c/i.test(n.title || ''))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 30);
  renderNotifications();
});

function getTimeAgo(ts){
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  const days = Math.floor(hrs / 24);
  return days + 'd ago';
}

function renderNotifications(){
  const badge = document.getElementById('notifBadge');
  const list = document.getElementById('notifList');
  if (!list) return;

  const unread = notifications.filter(n => n.timestamp > notifLastSeen).length;
  if (badge) {
    if (unread > 0) {
      badge.textContent = unread > 9 ? '9+' : unread;
      badge.style.display = 'flex';
    } else {
      badge.style.display = 'none';
    }
  }

  if (notifications.length === 0) {
    list.innerHTML = '<div class="notif-empty"><i class="fa-regular fa-bell-slash"></i><span>No notifications yet.</span></div>';
    return;
  }

  list.innerHTML = notifications.map(n => {
    const meta = CATEGORY_META[n.category] || { label: n.category, icon: 'fa-circle-info' };
    const isNew = n.timestamp > notifLastSeen;
    return `
      <div class="notif-row ${isNew ? 'unread' : ''}" data-category="${escapeHtml(n.category)}">
        <div class="notif-icon"><i class="fa-solid ${escapeHtml(meta.icon)}"></i></div>
        <div class="notif-text">
          <div class="notif-title">${escapeHtml(n.title || meta.label)}</div>
          <div class="notif-meta">${escapeHtml(meta.label)} · ${escapeHtml(getTimeAgo(n.timestamp))}</div>
        </div>
        ${isNew ? '<span class="notif-dot"></span>' : ''}
      </div>`;
  }).join('');

  list.querySelectorAll('.notif-row').forEach(row => {
    row.addEventListener('click', () => window.openNotification(row.dataset.category));
  });
}

window.openNotification = function(category){
  closeNotifDropdown();
  if (category === 'TICKER') return;
  const meta = CATEGORY_META[category] || { label: category, icon: 'fa-file' };
  const custom = currentSubjectMeta[category];
  const subLabel = (custom && custom.code) ? custom.code : meta.label;
  window.open_modal(meta.label, subLabel, category, meta.icon);
}

window.toggleNotifDropdown = function(){
  const wrap = document.getElementById('notifWrapper');
  const opening = !wrap.classList.contains('open');
  wrap.classList.toggle('open');

  if (opening) {
    notifLastSeen = Date.now();
    localStorage.setItem('cse57_notif_last_seen', notifLastSeen);
    document.getElementById('notifBadge').style.display = 'none';
  }
}

function closeNotifDropdown(){
  document.getElementById('notifWrapper').classList.remove('open');
}

document.addEventListener('click', function(e){
  const wrap = document.getElementById('notifWrapper');
  if (wrap && wrap.classList.contains('open') && !wrap.contains(e.target)) {
    wrap.classList.remove('open');
  }
});

const PAIZA_LANG = {
  python3: 'python3',
  cpp: 'cpp',
  java: 'java',
  c: 'c',
  javascript: 'javascript'
};

function paizaSleep(ms){ return new Promise(r => setTimeout(r, ms)); }

async function executeCode(content, lang, outBox, runBtn){
  if(!outBox) return;

  if(runBtn){
    runBtn.disabled = true;
    runBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Running...';
  }

  outBox.innerHTML = `
    <div class="vault-run-output">
      <div class="vault-run-output-header"><span><i class="fa-solid fa-terminal"></i> Console</span></div>
      <div class="vault-run-console">Running...</div>
    </div>`;

  const consoleEl = outBox.querySelector('.vault-run-console');

  try {
   
    const createUrl = 'https://api.paiza.io/runners/create?' + new URLSearchParams({
      source_code: content,
      language: PAIZA_LANG[lang] || 'python3',
      api_key: 'guest'
    });
    const createRes = await fetch(createUrl, { method: 'POST' });
    if(!createRes.ok) throw new Error('Execution service error (' + createRes.status + ')');
    const createData = await createRes.json();
    if(!createData.id) throw new Error(createData.error || 'Could not start execution');

   
    let status = 'running';
    let attempts = 0;
    while(status !== 'completed' && attempts < 15){
      await paizaSleep(1000);
      const statusUrl = 'https://api.paiza.io/runners/get_status?' + new URLSearchParams({
        id: createData.id, api_key: 'guest'
      });
      const statusRes = await fetch(statusUrl);
      const statusData = await statusRes.json();
      status = statusData.status;
      attempts++;
    }

    if(status !== 'completed') throw new Error('Execution timed out');

  
    const detailsUrl = 'https://api.paiza.io/runners/get_details?' + new URLSearchParams({
      id: createData.id, api_key: 'guest'
    });
    const detailsRes = await fetch(detailsUrl);
    const details = await detailsRes.json();

    let output = '';
    if(details.build_stderr) output += details.build_stderr + '\n';
    if(details.stdout) output += details.stdout;
    if(details.stderr) output += (output ? '\n' : '') + details.stderr;
    if(!output.trim()) output = '(No output)';

    const isErr = !!(details.stderr || details.build_stderr) || details.build_result === 'failure';
    consoleEl.textContent = output;
    consoleEl.classList.toggle('err-text', isErr);

  } catch(err){
    console.error(err);
    if(consoleEl){
      consoleEl.textContent = 'Failed to run code: ' + err.message;
      consoleEl.classList.add('err-text');
    }
  } finally {
    if(runBtn){
      runBtn.disabled = false;
      runBtn.innerHTML = '<i class="fa-solid fa-play"></i> Run';
    }
  }
}

function buildWebSrcdoc(parts){
  const html = (parts && parts.html) || '';
  const css = String((parts && parts.css) || '').replace(/<\/style/gi, '<\\/style');
  const js = String((parts && parts.js) || '').replace(/<\/script/gi, '<\\/script');
  return `<!DOCTYPE html><html><head><style>${css}</style></head><body>${html}<script>${js}<\/script></body></html>`;
}

function renderWebPreview(parts, outBox){
  if(!outBox) return;
  outBox.innerHTML = `
    <div class="vault-run-output">
      <div class="vault-run-output-header"><span><i class="fa-solid fa-eye"></i> Live Preview</span></div>
      <div class="vault-run-iframe-wrap">
        <iframe sandbox="allow-scripts"></iframe>
      </div>
    </div>`;
  const iframe = outBox.querySelector('iframe');
  iframe.srcdoc = buildWebSrcdoc(parts);
}

function runVaultCode(note){
  const outBox = document.getElementById('vaultRunOutput');
  const runBtn = document.getElementById('vaultRunBtn');

  if(note.language === 'web'){
    let parts;
    try { parts = JSON.parse(note.content); } catch(e){ parts = { html: note.content, css: '', js: '' }; }
    renderWebPreview(parts, outBox);
    return;
  }
  executeCode(note.content, note.language || 'python3', outBox, runBtn);
}

window.runDraftCode = function(){
  const content = document.getElementById('vaultTextInput').value;
  if(!content.trim()) return;
  const lang = document.getElementById('vaultLangSelect').value;
  const outBox = document.getElementById('vaultCreateRunOutput');
  const runBtn = document.getElementById('vaultCreateRunBtn');
  executeCode(content, lang, outBox, runBtn);
}

window.runDraftWebCode = function(){
  const html = document.getElementById('vaultWebHtml').value;
  const css = document.getElementById('vaultWebCss').value;
  const js = document.getElementById('vaultWebJs').value;
  const outBox = document.getElementById('vaultWebRunOutput');
  renderWebPreview({ html, css, js }, outBox);
}

window.switchViewWebPanel = function(btn, panel){
  btn.parentElement.querySelectorAll('.vault-web-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('vaultViewHtml').style.display = panel === 'html' ? 'block' : 'none';
  document.getElementById('vaultViewCss').style.display = panel === 'css' ? 'block' : 'none';
  document.getElementById('vaultViewJs').style.display = panel === 'js' ? 'block' : 'none';
}

import { onDisconnect, push as presencePush, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

function getDeviceInfo() {
  const ua = navigator.userAgent || '';
  let deviceType = 'Desktop';
  if (/mobile/i.test(ua)) deviceType = 'Mobile';
  else if (/tablet|ipad/i.test(ua)) deviceType = 'Tablet';

  let os = 'Unknown OS';
  if (/windows nt 10/i.test(ua)) os = 'Windows 10/11';
  else if (/windows/i.test(ua)) os = 'Windows';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';
  else if (/cros/i.test(ua)) os = 'Chrome OS';

  let browser = 'Unknown Browser';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/samsungbrowser/i.test(ua)) browser = 'Samsung Internet';
  else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';

  const screenRes = `${window.screen?.width || 0}x${window.screen?.height || 0}`;
  return { deviceType, os, browser, screenRes };
}

(function trackPresence(){
  // Ignore bots and web crawlers to protect SEO score and keep visitor logs clean
  if (/bot|googlebot|crawler|spider|robot|crawling/i.test(navigator.userAgent || '')) return;

  const initTracking = () => {
    try {
      let vid = localStorage.getItem('cse57_vid');
      let visitCount = parseInt(localStorage.getItem('cse57_vcount') || '0', 10) + 1;
      let isNew = !vid;
      if (!vid) {
        vid = 'v_' + Math.random().toString(36).slice(2, 9);
        localStorage.setItem('cse57_vid', vid);
      }
      localStorage.setItem('cse57_vcount', visitCount);

      const dev = getDeviceInfo();
      let referrer = 'Direct';
      try {
        if (document.referrer) {
          const u = new URL(document.referrer);
          referrer = u.hostname.replace(/^www\./, '');
        }
      } catch (e) {}

      // 1. Live presence with active device information
      const presenceRef = presencePush(ref(db, 'presence/active'));
      set(presenceRef, {
        vid,
        device: dev.deviceType,
        os: dev.os,
        browser: dev.browser,
        screen: dev.screenRes,
        connectedAt: serverTimestamp()
      });
      onDisconnect(presenceRef).remove();

      // 2. Increment total visits counter
      runTransaction(ref(db, 'stats/totalVisits'), (current) => (current || 0) + 1);

      // 3. Log visitor entry to presence/history
      const logRef = presencePush(ref(db, 'presence/history'));
      set(logRef, {
        vid,
        device: dev.deviceType,
        os: dev.os,
        browser: dev.browser,
        screen: dev.screenRes,
        isNew,
        visitCount,
        referrer,
        timestamp: Date.now()
      });
    } catch (err) {
      console.warn('Presence tracking:', err);
    }
  };

  // Run immediately on page load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTracking);
  } else {
    initTracking();
  }
})();

// Offline fallback for startup auto-open card (when PWA opens without internet)
if (!navigator.onLine) {
  const runOfflineAutoOpen = () => {
    setTimeout(() => {
      if (hasAutoOpenedOnLoad) return;
      try {
        const cachedCard = localStorage.getItem(AUTO_OPEN_CACHE_KEY);
        if (cachedCard) {
          hasAutoOpenedOnLoad = true;
          openCardById(cachedCard);
        }
      } catch (e) {}
    }, 0);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runOfflineAutoOpen, { once: true });
  } else {
    runOfflineAutoOpen();
  }
}