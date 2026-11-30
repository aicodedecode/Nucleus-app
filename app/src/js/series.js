// series.js — the fixed test series shown on the Tests page.
// Every test is built from the exam's test pool (questions with a verified key) with a seeded shuffle,
// so "Full mock 3" holds the same questions every time it is opened (until the question data changes).
// Mocks are disjoint: no question repeats across the full mocks of one exam.
import * as data from './data.js';
import { SCHEMES, maxMarks } from './grade.js';

// Pool row: [id, subjIdx, chapIdx, year, type, chunk, marks]
export const PATTERNS = {
  neet: {
    mock: { n: 180, minutes: 200, quotas: { physics: { total: 45 }, chemistry: { total: 45 }, biology: { total: 90 } } },
    subject: { n: 45, minutes: 50 },
    rate: 200 / 180,
  },
  'jee-main': {
    mock: {
      n: 75, minutes: 180,
      quotas: {
        physics: { total: 25, types: { mcq: 20, int: 5 } },
        chemistry: { total: 25, types: { mcq: 20, int: 5 } },
        mathematics: { total: 25, types: { mcq: 20, int: 5 } },
      },
    },
    subject: { n: 25, minutes: 60 },
    rate: 180 / 75,
  },
  'jee-adv': {
    mock: {
      n: 54, minutes: 180,
      quotas: {
        physics: { total: 18, types: { mcq: 6, mcqm: 6, int: 6 } },
        chemistry: { total: 18, types: { mcq: 6, mcqm: 6, int: 6 } },
        mathematics: { total: 18, types: { mcq: 6, mcqm: 6, int: 6 } },
      },
    },
    subject: { n: 18, minutes: 60 },
    rate: 180 / 54,
  },
  cbse12: { mock: { n: 30, minutes: 40, quotas: null }, subject: { n: 25, minutes: 30 }, rate: 40 / 30 },
  cbse10: { mock: { n: 30, minutes: 40, quotas: null }, subject: { n: 20, minutes: 25 }, rate: 40 / 30 },
};
const MAX_MOCKS = 30;
const MAX_SUBJECT_TESTS = 12;
const CHAPTER_TEST_N = 20;

// ---------- seeded random
function hash(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
}
export function seeded(str) {
  let a = hash(str)();
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function sshuffle(arr, seed) {
  const rnd = seeded(seed);
  const a = arr.slice().sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)); // stable base order
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const T_ORDER = { mcq: 0, mcqm: 1, int: 2 };
function paperOrder(rows) { return rows.slice().sort((a, b) => a[1] - b[1] || (T_ORDER[a[4]] ?? 3) - (T_ORDER[b[4]] ?? 3)); }
function roundMin(m) { return Math.max(5, Math.round(m / 5) * 5); }
function chunkEven(rows, size) {
  if (!rows.length) return [];
  const k = Math.ceil(rows.length / size);
  const per = Math.ceil(rows.length / k);
  const out = [];
  for (let i = 0; i < k; i++) out.push(rows.slice(i * per, (i + 1) * per));
  return out.filter((x) => x.length);
}

function maxScore(rows, scheme) {
  return rows.reduce((a, r) => a + maxMarks({ t: r[4] }, scheme), 0);
}
function spec(ex, kind, id, title, rows, minutes, extra = {}) {
  const scheme = SCHEMES[ex.id];
  const subj = [];
  for (const r of rows) {
    const s = ex.subjects[r[1]];
    if (!s) continue;
    let e = subj.find((x) => x.id === s.id);
    if (!e) subj.push((e = { id: s.id, name: s.name, n: 0, marks: 0 }));
    e.n++;
    e.marks += maxMarks({ t: r[4] }, scheme);
  }
  return Object.assign({ id, kind, exam: ex.id, title, rows, n: rows.length, minutes, max: maxScore(rows, scheme), sections: subj }, extra);
}

/** All series for one exam. */
export function buildSeries(ex, pool) {
  const P = PATTERNS[ex.id] || PATTERNS.cbse12;
  const out = { mocks: [], subjects: [], chapters: [], years: [] };
  if (!pool || !pool.length) return out;

  // ---- full mocks
  const M = P.mock;
  if (M.quotas) {
    const lists = [];
    let count = Infinity;
    for (const [sid, q] of Object.entries(M.quotas)) {
      const si = ex.subjects.findIndex((s) => s.id === sid);
      const sRows = pool.filter((r) => r[1] === si);
      if (q.types) {
        for (const [t, cnt] of Object.entries(q.types)) {
          const l = sshuffle(sRows.filter((r) => r[4] === t), `${ex.id}|mock|${sid}|${t}`);
          lists.push({ l, cnt });
          count = Math.min(count, Math.floor(l.length / cnt));
        }
      } else {
        const l = sshuffle(sRows, `${ex.id}|mock|${sid}`);
        lists.push({ l, cnt: q.total });
        count = Math.min(count, Math.floor(l.length / q.total));
      }
    }
    count = Math.min(MAX_MOCKS, count === Infinity ? 0 : count);
    for (let k = 0; k < count; k++) {
      const rows = paperOrder(lists.flatMap(({ l, cnt }) => l.slice(k * cnt, (k + 1) * cnt)));
      out.mocks.push(spec(ex, 'mock', `mock:${ex.id}:${k + 1}`, `${ex.name} Full Mock ${k + 1}`, rows, M.minutes, { num: k + 1 }));
    }
  } else {
    const l = sshuffle(pool, `${ex.id}|mock`);
    const sets = chunkEven(l, M.n).slice(0, MAX_MOCKS);
    sets.forEach((rows, k) => {
      const minutes = rows.length === M.n ? M.minutes : roundMin(rows.length * P.rate);
      out.mocks.push(spec(ex, 'mock', `mock:${ex.id}:${k + 1}`, `${ex.name} Objective Set ${k + 1}`, paperOrder(rows), minutes, { num: k + 1 }));
    });
  }

  // ---- subject tests
  ex.subjects.forEach((s, si) => {
    const sRows = sshuffle(pool.filter((r) => r[1] === si), `${ex.id}|subj|${s.id}`);
    if (sRows.length < 10) return;
    const S = P.subject;
    const sets = chunkEven(sRows, S.n).slice(0, MAX_SUBJECT_TESTS);
    out.subjects.push({
      id: s.id, name: s.name,
      tests: sets.map((rows, k) => spec(ex, 'subject', `subj:${ex.id}:${s.id}:${k + 1}`, `${s.name} Test ${k + 1}`, paperOrder(rows),
        rows.length === S.n ? S.minutes : roundMin(rows.length * P.rate), { num: k + 1, subject: s.id })),
    });
  });

  // ---- chapter tests (one per chapter with at least 10 keyed questions)
  ex.subjects.forEach((s, si) => {
    const tests = [];
    s.chapters.forEach((c, ci) => {
      const cRows = pool.filter((r) => r[1] === si && r[2] === ci);
      if (cRows.length < 10) return;
      const rows = paperOrder(sshuffle(cRows, `${ex.id}|ch|${s.id}|${c.id}`).slice(0, CHAPTER_TEST_N));
      tests.push(spec(ex, 'chapter', `chap:${ex.id}:${s.id}:${c.id}`, c.name, rows, roundMin(rows.length * P.rate), { subject: s.id, chapter: c.id, avail: cRows.length }));
    });
    if (tests.length) out.chapters.push({ id: s.id, name: s.name, tests });
  });

  // ---- previous-year sets (questions of one year in the bank, split into paper-sized sets)
  const byYear = new Map();
  for (const r of pool) if (r[3]) { if (!byYear.has(r[3])) byYear.set(r[3], []); byYear.get(r[3]).push(r); }
  const years = [...byYear.keys()].sort((a, b) => b - a);
  for (const y of years) {
    const rows = byYear.get(y);
    if (rows.length < 10) continue;
    const ordered = paperOrder(sshuffle(rows, `${ex.id}|year|${y}`));
    const sets = chunkEven(ordered, M.n);
    out.years.push({
      year: y, total: rows.length,
      tests: sets.map((r, k) => spec(ex, 'year', `year:${ex.id}:${y}:${k + 1}`, sets.length > 1 ? `${ex.name} ${y} · Set ${k + 1}` : `${ex.name} ${y}`,
        paperOrder(r), r.length === M.n ? M.minutes : roundMin(r.length * P.rate), { num: k + 1, year: y, of: sets.length })),
    });
  }
  return out;
}

const cache = new Map();
export async function seriesFor(ex) {
  if (!cache.has(ex.id)) {
    const p = data.pool(ex.id).then((pool) => buildSeries(ex, pool)).catch((e) => { cache.delete(ex.id); throw e; });
    cache.set(ex.id, p);
  }
  return cache.get(ex.id);
}

export function allTests(S) {
  return [...S.mocks, ...S.subjects.flatMap((s) => s.tests), ...S.chapters.flatMap((s) => s.tests), ...S.years.flatMap((y) => y.tests)];
}
export async function findSpec(ix, id) {
  const examId = String(id || '').split(':')[1];
  const ex = ix.exams.find((e) => e.id === examId);
  if (!ex) return null;
  const S = await seriesFor(ex);
  return allTests(S).find((t) => t.id === id) || null;
}

export const KIND_NAME = { mock: 'Full mock', subject: 'Subject test', chapter: 'Chapter test', year: 'Previous year', custom: 'Custom test' };
