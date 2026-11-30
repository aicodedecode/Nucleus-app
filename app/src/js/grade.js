// grade.js — pure functions: correctness and marking schemes. No DOM, no storage.

export const GRADABLE = new Set(['mcq', 'mcqm', 'int']);
export const isGradable = (q) => !!q && GRADABLE.has(q.t) && !!q.k;

export function normalizeAnswer(t, a) {
  if (a == null) return null;
  if (t === 'mcqm') return [...new Set(String(a).toUpperCase().replace(/[^A-D]/g, ''))].sort().join('') || null;
  if (t === 'mcq') return /^[A-D]$/.test(String(a)) ? String(a) : null;
  if (t === 'int') {
    const s = String(a).trim();
    return s === '' || s === '-' || s === '.' ? null : s;
  }
  return a;
}

function numEq(a, k) {
  const x = Number(a), y = Number(k);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  return Math.abs(x - y) < 1e-9;
}

/** 'c' correct, 'w' wrong, 'p' partially correct (mcqm), null unanswered/ungradable. */
export function verdict(q, ans) {
  const a = normalizeAnswer(q.t, ans);
  if (a == null || !isGradable(q)) return null;
  if (q.t === 'mcq') return a === q.k ? 'c' : 'w';
  if (q.t === 'int') return numEq(a, q.k) ? 'c' : 'w';
  if (q.t === 'mcqm') {
    if (a === q.k) return 'c';
    for (const ch of a) if (!q.k.includes(ch)) return 'w';
    return 'p';
  }
  return null;
}

/**
 * Marking scheme: {c: +marks, w: -marks (negative number or 0), intW: marks for wrong numerical,
 *                  mcqmW: wrong multi-correct, partial: bool (JEE Advanced style +1 per correct option)}
 */
export const SCHEMES = {
  neet: { c: 4, w: -1, intW: 0, mcqmW: -2, partial: true, label: '+4 / −1' },
  'jee-main': { c: 4, w: -1, intW: 0, mcqmW: -2, partial: true, label: '+4 / −1, numerical no negative' },
  'jee-adv': { c: 3, w: -1, intW: 0, mcqmC: 4, mcqmW: -2, partial: true, label: '+3 / −1, multi-correct +4 / −2 with partial, numerical +4 / 0', intC: 4 },
  cbse12: { c: 1, w: 0, intW: 0, mcqmW: 0, partial: false, label: '+1 / 0' },
  cbse10: { c: 1, w: 0, intW: 0, mcqmW: 0, partial: false, label: '+1 / 0' },
};

export function maxMarks(q, s) {
  if (q.t === 'mcqm') return s.mcqmC ?? s.c;
  if (q.t === 'int') return s.intC ?? s.c;
  return s.c;
}

export function marksFor(q, ans, s) {
  const v = verdict(q, ans);
  if (v == null) return 0;
  const full = maxMarks(q, s);
  if (v === 'c') return full;
  if (q.t === 'int') return s.intW ?? 0;
  if (q.t === 'mcqm') {
    if (v === 'p') return s.partial ? normalizeAnswer('mcqm', ans).length : 0;
    return s.mcqmW ?? s.w;
  }
  return s.w;
}
