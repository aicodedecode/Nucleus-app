// kinds.js — question "kind" helpers. The data build may add per-question `kind`, `isMcq`, `testable`, `flags`
// and per-chapter counts by kind. Everything here falls back to the older `t` type field when they are absent.
import { isGradable } from './grade.js';

export const KIND_LABEL = {
  mcq: 'Single correct',
  mcqm: 'Multiple correct',
  numerical: 'Numerical',
  'assertion-reason': 'Assertion–Reason',
  match: 'Match the following',
  'true-false': 'True / False',
  'fill-blank': 'Fill in the blank',
  'subjective-short': 'Short answer',
  'subjective-long': 'Long answer',
  subjective: 'Subjective',
  'case-based': 'Case based',
};
// order used for chips
export const KIND_ORDER = ['mcq', 'mcqm', 'assertion-reason', 'match', 'numerical', 'true-false', 'fill-blank', 'case-based', 'subjective-short', 'subjective-long', 'subjective'];
// older type field -> kind
const FROM_T = { mcq: 'mcq', mcqm: 'mcqm', int: 'numerical', subj: 'subjective', fib: 'fill-blank', tf: 'true-false' };
// alternative spellings a data build might use
const ALIAS = { integer: 'numerical', int: 'numerical', tf: 'true-false', fill: 'fill-blank', fib: 'fill-blank', case: 'case-based', subj: 'subjective', ar: 'assertion-reason' };
const OPTION_KINDS = new Set(['mcq', 'mcqm', 'assertion-reason', 'match']);

export function kindOf(q) {
  if (!q) return 'subjective';
  if (q.kind && typeof q.kind === 'string') return ALIAS[q.kind] || q.kind;
  return FROM_T[q.t] || q.t || 'subjective';
}
export const kindLabel = (k) => KIND_LABEL[k] || String(k || '').replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** True for questions answered by picking options. */
export function isMcqQ(q) {
  if (!q) return false;
  if (typeof q.isMcq === 'boolean') return q.isMcq;
  return (q.t === 'mcq' || q.t === 'mcqm') && Array.isArray(q.o) && q.o.length > 0;
}
/** Can be auto-checked (practice) / used in timed tests. */
export function isTestable(q) {
  if (!q) return false;
  if (typeof q.testable === 'boolean') return q.testable && isGradable(q);
  return isGradable(q);
}
export function flagsOf(q) {
  const f = q && q.flags;
  if (Array.isArray(f)) return f.map(String);
  if (f && typeof f === 'object') return Object.keys(f).filter((k) => f[k]);
  if (typeof f === 'string' && f) return f.split(/[,\s]+/).filter(Boolean);
  return [];
}

/** Per-chapter counts by kind: new index fields when present, else derived from the `t` counts. */
export function chapterKinds(c) {
  const src = c && (c.kinds || c.byKind || c.kindCounts || c.kc);
  if (src && typeof src === 'object' && !Array.isArray(src)) {
    const out = {};
    for (const [k, n] of Object.entries(src)) { const kk = ALIAS[k] || k; out[kk] = (out[kk] || 0) + n; }
    return out;
  }
  const out = {};
  for (const [t, n] of Object.entries((c && c.t) || {})) {
    const k = FROM_T[t] || t;
    out[k] = (out[k] || 0) + n;
  }
  return out;
}
export function chapterMcqCount(c) {
  for (const key of ['mcq', 'mcq_n', 'nMcq', 'mcqCount']) if (typeof c[key] === 'number') return c[key];
  const k = chapterKinds(c);
  let n = 0;
  for (const [kind, v] of Object.entries(k)) if (OPTION_KINDS.has(kind)) n += v;
  return n;
}
