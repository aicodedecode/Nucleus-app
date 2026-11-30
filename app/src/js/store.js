// store.js — the ONLY module that knows where student progress lives.
// Phase 1: on-device (IndexedDB, falling back to localStorage).
// Phase 2: swap the backend functions (load/persist) for calls to the PHP API;
// every other module talks to the exported functions below and never touches storage directly.

const DB_NAME = 'nucleus-pyq';
const DB_STORE = 'kv';
const KEY = 'progress';
const LS_KEY = 'nucleus-pyq-progress';
const SCHEMA = 3;

let state = null;
let saveTimer = null;
let dirty = false;
// Keeps several open tabs/windows consistent: a tab that saves tells the others to reload.
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('nucleus-pyq') : null;
const listeners = new Set();

function blank() {
  return {
    v: SCHEMA,
    attempts: {},   // gid -> {e,s,c,t,r,a,n,ts}   r: 'c' correct | 'w' wrong | 'g' self-marked got it | 'm' self-marked missed
    bookmarks: {},  // gid -> {e,s,c,ts}
    tests: [],      // finished tests (newest last)
    active: null,   // in-progress test
    days: {},       // 'YYYY-MM-DD' -> number of questions answered that day
    last: null,     // {e,s,c,i,ts} last practised position
    profile: null,  // {name, cls, batch, roll, phone, city, createdAt, updatedAt}; target exam lives in prefs.exam
    reports: {},    // gid -> {e,s,c,reason,note,ts}  issues a student reported on a question
    prefs: { exam: null, theme: 'system', goal: 20, haptics: true },
  };
}

// ---------- backend: IndexedDB with localStorage fallback
function idb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in self)) return reject(new Error('no idb'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
let dbp = null;
function getDb() {
  if (!dbp) dbp = idb().catch(() => null);
  return dbp;
}
async function backendLoad() {
  const db = await getDb();
  if (db) {
    try {
      const v = await new Promise((res, rej) => {
        const r = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(KEY);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      if (v) return v;
    } catch (e) { /* fall through */ }
  }
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}
async function backendSave(data) {
  const db = await getDb();
  if (db) {
    try {
      await new Promise((res, rej) => {
        const tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put(data, KEY);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error);
      });
      return;
    } catch (e) { /* fall back */ }
  }
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('progress could not be saved', e);
  }
}

// ---------- lifecycle
export async function init() {
  const loaded = await backendLoad();
  const fromV = loaded && typeof loaded === 'object' ? loaded.v : null;
  state = migrate(loaded);
  // an older schema (or progress found only in the localStorage fallback) is written back once in the new shape
  if (loaded && fromV !== SCHEMA) { dirty = true; flush(); }
  // theme preference mirrored to localStorage for a flash-free first paint
  try { localStorage.setItem('nucleus-theme', state.prefs.theme || 'system'); } catch (e) {}
  if (channel) {
    channel.onmessage = async (e) => {
      if (!e.data || e.data.type !== 'saved' || dirty) return;
      const fresh = await backendLoad();
      if (fresh && !dirty) {
        state = migrate(fresh);
        listeners.forEach((fn) => { try { fn('external'); } catch (err) { console.error(err); } });
      }
    };
  }
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  return state;
}

function migrate(s) {
  const b = blank();
  if (!s || typeof s !== 'object') return b;
  for (const k of Object.keys(b)) if (s[k] === undefined || s[k] === null && b[k] !== null) s[k] = b[k];
  // schema 1/2 -> 3: only additions (prefs.haptics). Repair shapes that an old build or a hand-edited backup may carry.
  if (typeof s.attempts !== 'object' || Array.isArray(s.attempts)) s.attempts = {};
  if (typeof s.bookmarks !== 'object' || Array.isArray(s.bookmarks)) s.bookmarks = {};
  if (!Array.isArray(s.tests)) s.tests = [];
  if (typeof s.days !== 'object' || Array.isArray(s.days)) s.days = {};
  if (typeof s.reports !== 'object' || Array.isArray(s.reports)) s.reports = {};
  s.tests = s.tests.filter((t) => t && t.id && t.cfg && Array.isArray(t.qs));
  for (const t of s.tests) for (const k of ['ans', 'marked', 'times', 'verdicts', 'bySubject']) if (!t[k] || typeof t[k] !== 'object') t[k] = {};
  if (s.active && (!Array.isArray(s.active.qs) || !s.active.endsAt)) s.active = null;
  s.prefs = Object.assign(b.prefs, s.prefs || {});
  s.v = SCHEMA;
  return s;
}

function changed(kind) {
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 250);
  listeners.forEach((fn) => { try { fn(kind); } catch (e) { console.error(e); } });
}
export async function flush() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!state || !dirty) return;
  dirty = false;
  await backendSave(state);
  if (channel) channel.postMessage({ type: 'saved', at: Date.now() });
}
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// ---------- helpers
export const gid = (exam, id) => exam + ':' + id;
export function today(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}
function bumpDay(n = 1) {
  const k = today();
  state.days[k] = (state.days[k] || 0) + n;
}

// ---------- practice attempts
export function getAttempt(g) { return state.attempts[g] || null; }
export function allAttempts() { return state.attempts; }

/** result: 'c' | 'w' | 'p' | 'g' | 'm'. meta: {e,s,c,t,d?}. answer: the student's answer. */
export function recordAttempt(g, meta, result, answer) {
  const prev = state.attempts[g];
  state.attempts[g] = {
    e: meta.e, s: meta.s, c: meta.c, t: meta.t,
    d: prev && prev.d != null ? prev.d : meta.d != null ? Math.round(meta.d) : null, // seconds spent before answering (first try)
    r: result, a: answer ?? null,
    n: (prev ? prev.n : 0) + 1,
    f: prev ? prev.f : result, // first-try result, used for accuracy
    ts: Date.now(),
  };
  bumpDay(1);
  changed('attempt');
}
export function clearAttempt(g) {
  if (state.attempts[g]) { delete state.attempts[g]; changed('attempt'); }
}

// ---------- bookmarks
export function isBookmarked(g) { return !!state.bookmarks[g]; }
export function toggleBookmark(g, meta) {
  if (state.bookmarks[g]) delete state.bookmarks[g];
  else state.bookmarks[g] = { e: meta.e, s: meta.s, c: meta.c, ts: Date.now() };
  changed('bookmark');
  return !!state.bookmarks[g];
}
export function bookmarks() { return state.bookmarks; }

// ---------- position / prefs
export function setLast(pos) { state.last = Object.assign({ ts: Date.now() }, pos); changed('last'); }
export function getLast() { return state.last; }
export function getPref(k) { return state.prefs[k]; }
export function setPref(k, v) {
  state.prefs[k] = v;
  if (k === 'theme') { try { localStorage.setItem('nucleus-theme', v); } catch (e) {} }
  changed('prefs');
}

// ---------- student profile (on device in phase 1; phase 2 maps this to the logged-in account)
export function getProfile() { return state.profile; }
export function hasProfile() { return !!(state.profile && state.profile.name); }
export function saveProfile(p) {
  const now = Date.now();
  state.profile = Object.assign({}, state.profile || { createdAt: now }, p, { updatedAt: now });
  changed('profile');
  return state.profile;
}

// ---------- reported issues
export function addReport(g, r) {
  state.reports[g] = Object.assign({ ts: Date.now() }, r);
  changed('report');
}
export function getReport(g) { return state.reports[g] || null; }
export function reports() { return state.reports; }
export function removeReport(g) { if (state.reports[g]) { delete state.reports[g]; changed('report'); } }

// ---------- tests
export function getActiveTest() { return state.active; }
export function saveActiveTest(t) { state.active = t; changed('active'); }
export function clearActiveTest() { state.active = null; changed('active'); }
export function addTestResult(t) {
  state.tests.push(t);
  changed('tests');
}
export function tests() { return state.tests; }
export function getTest(id) { return state.tests.find((t) => t.id === id) || null; }
export function deleteTest(id) {
  state.tests = state.tests.filter((t) => t.id !== id);
  changed('tests');
}

// ---------- activity / streak
export function days() { return state.days; }
export function streak() {
  let n = 0;
  const d = new Date();
  if (!state.days[today(d)]) d.setDate(d.getDate() - 1); // today not yet practised: streak still alive from yesterday
  while (state.days[today(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function todayCount() { return state.days[today()] || 0; }

// ---------- import / export / reset
export function exportData() {
  return JSON.stringify({ app: 'nucleus-pyq', exported: new Date().toISOString(), data: state });
}
export function importData(text) {
  const obj = JSON.parse(text);
  const data = obj && obj.app === 'nucleus-pyq' ? obj.data : obj;
  if (!data || typeof data !== 'object' || typeof data.attempts !== 'object' || !Array.isArray(data.tests)) {
    throw new Error('This file is not a Nucleus progress export.');
  }
  const keepProfile = state && state.profile;
  state = migrate(data);
  if (!state.profile && keepProfile) state.profile = keepProfile;
  changed('import');
  return flush();
}
export function reset() {
  const { theme, exam, goal } = state.prefs;
  const profile = state.profile;
  state = blank();
  Object.assign(state.prefs, { theme, exam, goal });
  state.profile = profile;
  changed('reset');
  return flush();
}
