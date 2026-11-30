// testcore.js — shared helpers for tests (creation, lookups, formatting).
import * as store from '../store.js';
import { go } from '../nav.js';
import { confirmDialog, toast, html, plural, shuffle } from '../ui.js';
import * as data from '../data.js';
import { SCHEMES } from '../grade.js';

export const fmtScore = (n) => (n < 0 ? '−' : '') + (Number.isInteger(n) ? String(Math.abs(n)) : Math.abs(Number(n)).toFixed(1));

/** Latest finished result of each series id. */
export function resultsBySeries() {
  const m = new Map();
  for (const t of store.tests()) if (t.cfg && t.cfg.series) m.set(t.cfg.series, t);
  return m;
}
export function attemptsOf(id) { return store.tests().filter((t) => t.cfg && t.cfg.series === id); }

/** Builds the in-progress test from pool rows and opens the runner. */
export async function createActiveTest(ex, rows, { title, minutes, cfg = {} }) {
  if (store.getActiveTest()) {
    const ok = await confirmDialog('Replace the test in progress?', 'You have an unfinished test. Starting a new one discards it.', 'Start new test', true);
    if (!ok) return false;
    store.clearActiveTest();
  }
  if (!rows.length) { toast('No questions match these settings.'); return false; }
  const refs = rows.filter((r) => ex.subjects[r[1]] && ex.subjects[r[1]].chapters[r[2]]).map((r) => {
    const s = ex.subjects[r[1]];
    const c = s.chapters[r[2]];
    return { e: ex.id, s: s.id, c: c.id, n: r[5], id: r[0], t: r[4], sn: s.name, cn: c.name };
  });
  if (!refs.length) { toast('This test could not be prepared. Close and reopen the app, then try again.'); return false; }
  const now = Date.now();
  const t = {
    id: now.toString(36),
    title,
    cfg: Object.assign({ exam: ex.id, n: refs.length, minutes }, cfg),
    scheme: SCHEMES[ex.id],
    qs: refs,
    ans: {}, marked: {}, visited: { 0: 1 }, times: {},
    cur: 0,
    startedAt: now,
    endsAt: now + minutes * 60000,
  };
  store.saveActiveTest(t);
  await store.flush();
  // the instructions/builder screen is replaced, so Back from the test (after its confirm) lands on the list
  go('test', /^#\/(instructions|custom-test)/.test(location.hash));
  return true;
}

/**
 * "Practice these": a short timed drill from the student's weak chapters. Uses only questions with verified keys
 * (the test pool), unattempted ones first. chapters: ['subjId/chapId', ...] for one exam.
 */
export async function startWeakDrill(ex, chapters, { n = 15 } = {}) {
  const rows = await data.pool(ex.id);
  const want = new Set(chapters);
  const inCh = rows.filter((r) => {
    const s = ex.subjects[r[1]];
    const c = s && s.chapters[r[2]];
    return c && want.has(s.id + '/' + c.id);
  });
  if (!inCh.length) { toast('These chapters have no questions with verified answers for a timed drill.'); return false; }
  const fresh = shuffle(inCh.filter((r) => !store.getAttempt(store.gid(ex.id, r[0]))));
  const seen = shuffle(inCh.filter((r) => store.getAttempt(store.gid(ex.id, r[0]))));
  const pick = fresh.concat(seen).slice(0, n);
  const minutes = Math.max(5, Math.ceil(pick.length * 1.2));
  const names = chapters.map((k) => { const [s, c] = k.split('/'); const S = ex.subjects.find((x) => x.id === s); const C = S && S.chapters.find((x) => x.id === c); return C ? C.name : null; }).filter(Boolean);
  const ok = await confirmDialog('Start a weak-chapter drill?', html`<p>${plural(pick.length, 'question')} from ${names.join(', ')} · ${minutes} min · ${ex.name} marking.</p><p class="muted small">Questions you have not tried come first. The drill is saved with your tests.</p>`, 'Start drill', false, { key: 'weak-drill' });
  if (!ok) return false;
  return createActiveTest(ex, pick, { title: `Weak chapters drill · ${ex.name}`, minutes, cfg: { preset: 'weak', chapters } });
}
