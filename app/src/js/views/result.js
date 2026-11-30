// result.js — test result analysis and solution review.
import * as data from '../data.js';
import * as store from '../store.js';
import { go } from '../nav.js';
import { html, raw, icon, $, $$, num, pct, fmtDur, fmtSecShort, fmtDateTime, plural, confirmDialog, onSwipe } from '../ui.js';
import { topbar, loading, notFound } from './common.js';
import { marksFor } from '../grade.js';
import { questionHTML, metaLine } from '../qview.js';
import { donut, hbars, vbars } from '../charts.js';
import { fmtScore, attemptsOf } from './testcore.js';

const VLABEL = { c: 'Correct', w: 'Incorrect', p: 'Partially correct', u: 'Not answered' };

/** Where this score sits among the student's own other tests of the same exam. */
function ownPercentile(t) {
  const others = store.tests().filter((x) => x.id !== t.id && x.cfg && x.cfg.exam === t.cfg.exam && x.max);
  if (!others.length) return null;
  const me = t.max ? t.score / t.max : 0;
  const below = others.filter((x) => x.score / x.max < me).length;
  const equal = others.filter((x) => x.score / x.max === me).length;
  return { p: Math.round(((below + equal / 2) / others.length) * 100), n: others.length };
}

export async function resultView(view, [id], ctx) {
  const t = store.getTest(id);
  if (!t) {
    notFound(view, { title: 'Result not found', body: 'This test result is not saved on this device. It may have been deleted, or the link came from another phone or browser.', back: '#/tests' });
    return;
  }
  const ix = await data.index().catch(() => null);
  if (!ctx.isCurrent()) return;
  const ex = ix && ix.exams.find((e) => e.id === t.cfg.exam);
  const total = t.qs.length;
  const accuracy = t.attempted ? pct(t.correct, t.attempted) : 0;
  const times = t.qs.map((_, i) => t.times[i] || 0);
  const opened = Object.keys(t.times).length;
  const spent = times.reduce((a, b) => a + b, 0);
  const avg = opened ? spent / opened : 0;
  const subjects = Object.entries(t.bySubject);
  const perc = ownPercentile(t);
  const prevAttempts = t.cfg.series ? attemptsOf(t.cfg.series).filter((x) => x.submittedAt < t.submittedAt) : [];
  const prev = prevAttempts[prevAttempts.length - 1];
  const tByV = { c: 0, w: 0, p: 0, u: 0 };
  t.qs.forEach((_, i) => { tByV[t.verdicts[i] || 'u'] += times[i]; });
  const scoreFrac = t.max ? Math.max(0, t.score / t.max) : 0;
  const scorePct = scoreFrac > 0 && scoreFrac < 0.01 ? '<1' : String(Math.round(scoreFrac * 100));

  // chapters with mistakes in this test
  const chMiss = new Map();
  t.qs.forEach((r, i) => {
    const v = t.verdicts[i];
    if (v !== 'w' && v !== 'p') return;
    const k = `${r.e}/${r.s}/${r.c}`;
    const e = chMiss.get(k) || { r, n: 0 };
    e.n++;
    chMiss.set(k, e);
  });
  const misses = [...chMiss.values()].sort((a, b) => b.n - a.n).slice(0, 6);

  view.innerHTML = html`<div class="page result">
    ${topbar('Result', { back: '#/tests', sub: t.title })}
    <section class="card score-card">
      <div class="score-main">
        <span class="lbl">Your score</span>
        <span class="score-big">${fmtScore(t.score)}<small> / ${t.max}</small></span>
        <span class="muted small">${fmtDateTime(t.submittedAt)}${t.auto ? ' · auto-submitted when time ran out' : ''}</span>
        ${prev ? html`<span class="delta ${t.score >= prev.score ? 'up' : 'down'}">${t.score >= prev.score ? '+' : '−'}${fmtScore(Math.abs(t.score - prev.score))} vs your last attempt (${fmtScore(prev.score)})</span>` : ''}
      </div>
      <div class="score-ring">${donut([{ v: Math.max(0, t.score), cls: 'pri', label: 'Score' }, { v: Math.max(0, t.max - Math.max(0, t.score)), cls: 'rest', label: 'Remaining' }], { size: 116, thick: 12, center: { big: scorePct + '%', small: 'of max' }, label: 'Score percentage' })}</div>
    </section>

    <section class="rank-band" aria-label="Summary">
      <div class="rb"><span class="rb-ic">${icon('trend')}</span><span class="rb-t"><b>${perc ? perc.p + '%' : '—'}</b><small>${perc ? `percentile vs your ${perc.n} other ${ex ? ex.name : ''} test${perc.n === 1 ? '' : 's'}` : 'percentile appears after your next test'}</small></span></div>
      <div class="rb"><span class="rb-ic">${icon('target')}</span><span class="rb-t"><b data-cu>${accuracy}%</b><small>accuracy (${t.correct} of ${t.attempted} attempted)</small></span></div>
      <div class="rb"><span class="rb-ic">${icon('checkCircle')}</span><span class="rb-t"><b>${t.attempted}/${total}</b><small>attempted</small></span></div>
      <div class="rb"><span class="rb-ic">${icon('clock')}</span><span class="rb-t"><b>${fmtDur(t.timeTaken)}</b><small>of ${t.cfg.minutes} min used</small></span></div>
    </section>

    <div class="rgrid">
      <section class="card pad">
        <h2 class="h-card">Answer breakdown</h2>
        <div class="donut-row">
          ${donut([
            { v: t.correct, cls: 'ok', label: 'Correct' },
            { v: t.partial, cls: 'part', label: 'Partially correct' },
            { v: t.wrong, cls: 'bad', label: 'Incorrect' },
            { v: t.skipped, cls: 'u', label: 'Not answered' },
          ], { center: { big: String(total), small: 'questions' }, label: 'Answer breakdown' })}
          <ul class="legend stack-l">
            <li><span class="pk ok"></span>Correct<b>${t.correct}</b></li>
            ${t.partial ? html`<li><span class="pk part"></span>Partially correct<b>${t.partial}</b></li>` : ''}
            <li><span class="pk bad"></span>Incorrect<b>${t.wrong}</b></li>
            <li><span class="pk u"></span>Not answered<b>${t.skipped}</b></li>
          </ul>
        </div>
      </section>
      <section class="card pad">
        <h2 class="h-card">Time analysis</h2>
        <ul class="kv">
          <li><span>On correct answers</span><b>${fmtSecShort(tByV.c)}</b></li>
          <li><span>On incorrect answers</span><b>${fmtSecShort(tByV.w + tByV.p)}</b></li>
          <li><span>On questions left unanswered</span><b>${fmtSecShort(tByV.u)}</b></li>
          <li><span>Average per question opened</span><b>${fmtSecShort(avg)}</b></li>
        </ul>
        <div class="stackbar" aria-hidden="true">${spent ? ['c', 'p', 'w', 'u'].map((k) => (tByV[k] ? html`<span class="sb-${k}" style="width:${((tByV[k] / spent) * 100).toFixed(1)}%"></span>` : '')) : ''}</div>
      </section>
    </div>

    ${subjects.length ? html`<section class="block"><h2 class="h-sec">Section-wise performance</h2>
      <div class="card tbl-wrap"><table class="tbl">
        <thead><tr><th scope="col">Section</th><th scope="col" class="r">Score</th><th scope="col" class="r">Correct</th><th scope="col" class="r">Wrong</th><th scope="col" class="r">Skipped</th><th scope="col" class="r">Accuracy</th><th scope="col" class="r">Time</th></tr></thead>
        <tbody>${subjects.map(([, b]) => html`<tr><th scope="row">${b.name}</th><td class="r"><b>${fmtScore(b.score)}</b>/${b.max}</td><td class="r">${b.correct}</td><td class="r">${b.wrong}</td><td class="r">${b.n - b.attempted}</td><td class="r">${b.attempted ? pct(b.correct, b.attempted) + '%' : '—'}</td><td class="r">${fmtSecShort(b.time)}</td></tr>`)}</tbody>
      </table></div>
      ${subjects.length > 1 ? html`<div class="card pad mt">${hbars(subjects.map(([, b]) => ({ label: b.name, v: b.max ? (Math.max(0, b.score) / b.max) * 100 : 0, sub: `${fmtScore(b.score)} of ${b.max} marks`, cls: 'pri' })))}</div>` : ''}
    </section>` : ''}

    <section class="block"><h2 class="h-sec">Time per question</h2>
      <div class="card chart-card">${vbars(times.map((s, i) => ({ v: Math.round(s), label: `Q${i + 1}`, cls: ({ c: 'ok', w: 'bad', p: 'part', u: 'u' })[t.verdicts[i] || 'u'], title: `Q${i + 1} · ${VLABEL[t.verdicts[i] || 'u']}` })), { label: 'Seconds spent on each question', unit: ' s' })}
        <ul class="legend inline"><li><span class="pk ok"></span>Correct</li><li><span class="pk bad"></span>Incorrect</li><li><span class="pk part"></span>Partial</li><li><span class="pk u"></span>Not answered</li><li class="muted">Bar height: seconds</li></ul>
      </div>
    </section>

    ${misses.length ? html`<section class="block"><h2 class="h-sec">Chapters to revise</h2>
      <div class="card list">${misses.map(({ r, n }) => html`<a class="row-link" href="#/pyq/${r.e}/${r.s}/${r.c}">
        <span class="rl-t"><b>${r.cn}</b><small>${r.sn} · ${plural(n, 'mistake')} in this test</small></span>
        <span class="btn ghost sm">Practise</span></a>`)}</div></section>` : ''}

    <section class="block"><h2 class="h-sec">Solutions</h2>
      <div class="chips scroll-x" role="radiogroup" aria-label="Show">
        ${[['all', 'All', total], ['c', 'Correct', t.correct], ['w', 'Incorrect', t.wrong + t.partial], ['u', 'Not answered', t.skipped], ['m', 'Marked', Object.keys(t.marked || {}).length]].map(([v, l, n], k) => html`<button type="button" role="radio" class="chip ${k === 0 ? 'on' : ''}" aria-checked="${String(k === 0)}" data-rf="${v}">${l}<small>${n}</small></button>`)}
      </div>
      <div class="card"><div class="pal-grid review">${t.qs.map((r, i) => html`<a class="pq r-${t.verdicts[i] || 'u'}" data-v="${t.verdicts[i] || 'u'}" data-m="${t.marked[i] ? 1 : 0}" href="#/review/${t.id}/${i}" aria-label="Question ${i + 1}: ${VLABEL[t.verdicts[i] || 'u'].toLowerCase()}">${i + 1}</a>`)}</div></div>
      <div class="row gap wrap mt">
        <a class="btn primary" href="#/review/${t.id}/0">${icon('eye')}<span>View solutions</span></a>
        ${t.cfg.series ? html`<a class="btn ghost" href="#/instructions?id=${encodeURIComponent(t.cfg.series)}">${icon('rotate')}<span>Reattempt</span></a>` : ''}
        <a class="btn ghost" href="#/tests">More tests</a>
        <button type="button" class="btn ghost danger-t" data-del>${icon('trash')}<span>Delete result</span></button>
      </div>
    </section>
  </div>`.s;

  $$('[data-rf]', view).forEach((b) => (b.onclick = () => {
    const f = b.dataset.rf;
    $$('[data-rf]', view).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
    for (const a of $$('.pal-grid.review .pq', view)) {
      const v = a.dataset.v;
      const show = f === 'all' || (f === 'm' ? a.dataset.m === '1' : f === 'w' ? v === 'w' || v === 'p' : v === f);
      a.hidden = !show;
    }
  }));
  $('[data-del]', view).onclick = async () => {
    if (await confirmDialog('Delete this result?', 'It will be removed from your history and trends.', 'Delete', true)) {
      store.deleteTest(t.id);
      go('tests', true);
    }
  };
}

// ---------------------------------------------------------------------------------- review
export async function reviewView(view, [id, idx], ctx) {
  const t = store.getTest(id);
  if (!t) { notFound(view, { title: 'Solution not found', body: 'This test result is not saved on this device, so its solutions cannot be shown.', back: '#/tests' }); return; }
  const i = Math.max(0, Math.min(t.qs.length - 1, +idx || 0));
  view.innerHTML = html`<div class="page qpage">${topbar('Solutions', { back: '#/result/' + id })}${loading('Loading solution', 'question')}</div>`.s;
  const [q] = await data.questionsByRef([t.qs[i]]);
  if (!ctx.isCurrent()) return;
  const r = t.qs[i];
  const a = t.ans[i];
  const time = t.times[i] || 0;
  const v = t.verdicts[i] || 'u';
  const total = t.qs.length;
  const m = q ? marksFor(q, a, t.scheme) : 0;
  const link = (k, cls, inner) => (k < 0 || k >= total
    ? html`<span class="btn ${cls} disabled" aria-disabled="true">${inner}</span>`
    : html`<a class="btn ${cls}" href="#/review/${id}/${k}" data-replace>${inner}</a>`);
  view.innerHTML = html`<div class="page qpage">
    ${topbar(`Question ${i + 1} of ${total}`, { back: '#/result/' + id, crumbs: [['Result', '#/result/' + id], [r.sn, null]], sub: r.cn })}
    <div class="qprog" aria-hidden="true"><span style="width:${(((i + 1) / total) * 100).toFixed(1)}%"></span></div>
    <article class="card qcard" data-q>
      ${q ? html`${metaLine(q)}
        <div class="review-meta">
          <span class="badge ${v === 'c' ? 'ok' : v === 'w' ? 'bad' : v === 'p' ? 'part' : ''}">${VLABEL[v]}</span>
          <span>Marks ${m > 0 ? '+' + fmtScore(m) : fmtScore(m).replace('-', '−')}</span>
          <span>Time ${fmtSecShort(time)}</span>
          ${t.marked[i] ? html`<span>Marked for review</span>` : ''}
        </div>
        ${raw(questionHTML(q, { mode: 'review', answer: a }))}` : html`<p>This question could not be loaded.</p>`}
    </article>
    <nav class="qnav" aria-label="Question navigation">
      ${link(i - 1, 'ghost', html`${icon('left')}<span>Previous</span>`)}
      <a class="btn ghost" href="#/result/${id}" data-back="#/result/${id}" aria-label="All questions">${icon('grid')}<span class="only-d">All questions</span></a>
      ${link(i + 1, 'primary', html`<span>Next</span>${icon('right')}`)}
    </nav>
  </div>`.s;
  onSwipe($('[data-q]', view), {
    left: () => { if (i < total - 1) go(`review/${id}/${i + 1}`, true); },
    right: () => { if (i > 0) go(`review/${id}/${i - 1}`, true); },
  });
}
