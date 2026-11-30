// stats.js — derived numbers from stored progress (pure reads).
import * as store from './store.js';

function blank() { return { solved: 0, graded: 0, correct: 0, wrong: 0 }; }
function add(t, a) {
  t.solved++;
  const f = a.f || a.r;
  if (f === 'c' || f === 'w' || f === 'p') {
    t.graded++;
    if (f === 'c') t.correct++;
    else t.wrong++;
  }
}

/** examId null = all exams. Accuracy uses first-try results of auto-graded questions. */
export function practiceStats(examId = null) {
  const all = store.allAttempts();
  const out = { total: blank(), bySubject: {}, byChapter: {}, byExam: {} };
  for (const g in all) {
    const a = all[g];
    if (examId && a.e !== examId) continue;
    add(out.total, a);
    (out.byExam[a.e] ||= blank());
    add(out.byExam[a.e], a);
    const sk = a.e + '/' + a.s;
    (out.bySubject[sk] ||= blank());
    add(out.bySubject[sk], a);
    const ck = a.e + '/' + a.s + '/' + a.c;
    (out.byChapter[ck] ||= blank());
    add(out.byChapter[ck], a);
  }
  return out;
}

export const acc = (t) => (t && t.graded ? Math.round((t.correct / t.graded) * 100) : null);

/** Chapters with lowest accuracy, needing at least `min` graded attempts. */
export function weakChapters(st, min = 5, limit = 5) {
  return Object.entries(st.byChapter)
    .filter(([, t]) => t.graded >= min)
    .map(([k, t]) => ({ k, t, a: t.correct / t.graded }))
    .sort((x, y) => x.a - y.a || y.t.graded - x.t.graded)
    .slice(0, limit);
}

export function testSummary(examId = null) {
  return store.tests().filter((t) => !examId || t.cfg.exam === examId);
}
