// testcore.js — shared helpers for tests (creation, lookups, formatting).
import * as store from '../store.js';
import { go } from '../nav.js';
import { confirmDialog, toast } from '../ui.js';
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
  const refs = rows.map((r) => {
    const s = ex.subjects[r[1]];
    const c = s.chapters[r[2]];
    return { e: ex.id, s: s.id, c: c.id, n: r[5], id: r[0], t: r[4], sn: s.name, cn: c.name };
  });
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
  go('test');
  return true;
}
