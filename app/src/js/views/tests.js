// Tests: the test-series listing, the instructions screen and test creation.
import * as data from '../data.js';
import * as store from '../store.js';
import { go } from '../nav.js';
import { html, icon, $, $$, num, pct, fmtDur, fmtDate, plural, toast } from '../ui.js';
import { topbar, examPicker, currentExam, loading } from './common.js';
import { SCHEMES } from '../grade.js';
import { seriesFor, findSpec, KIND_NAME } from '../series.js';
import { resultsBySeries, attemptsOf, createActiveTest, fmtScore } from './testcore.js';

export { customTestView } from './custom.js';
export { runnerView } from './runner.js';
export { resultView, reviewView } from './result.js';

const TABS = [
  ['mocks', 'Full mocks'],
  ['subjects', 'Subject tests'],
  ['chapters', 'Chapter tests'],
  ['years', 'Previous years'],
];

export function testCard(t, done, { compact = false } = {}) {
  const sections = t.sections.length > 1 ? t.sections.map((s) => `${s.name} ${s.n}`).join(' · ') : '';
  const href = `#/instructions?id=${encodeURIComponent(t.id)}`;
  return html`<article class="tcard ${done ? 'done' : ''}">
    <div class="tc-main">
      <span class="tc-kind">${KIND_NAME[t.kind]}${t.kind === 'chapter' ? html` · ${t.sections[0] ? t.sections[0].name : ''}` : ''}</span>
      <h3 class="tc-t">${t.title}</h3>
      <p class="tc-meta"><span>${icon('doc')}${num(t.n)} Qs</span><span>${icon('clock')}${t.minutes} min</span><span>${icon('award')}${num(t.max)} marks</span></p>
      ${sections && !compact ? html`<p class="tc-sec">${sections}</p>` : ''}
    </div>
    <div class="tc-act">
      ${done ? html`<a class="tc-score" href="#/result/${done.id}" aria-label="Last result ${fmtScore(done.score)} of ${done.max}">
          <b>${fmtScore(done.score)}<small>/${done.max}</small></b><span>${pct(done.correct, Math.max(1, done.attempted))}% acc · ${fmtDate(done.submittedAt)}</span></a>` : html`<span class="tc-new">Not attempted</span>`}
      <a class="btn ${done ? 'ghost' : 'primary'} sm" href="${href}" data-test="${t.id}">${done ? 'Reattempt' : 'Start'}</a>
    </div>
  </article>`;
}

export async function testsView(view, _args, ctx) {
  if (ctx.query.get('preset')) { go('custom-test?' + ctx.query.toString(), true); return; }
  view.innerHTML = html`<div class="page">${topbar('Test series')}${loading()}</div>`.s;
  const ix = await data.index();
  if (!ctx.isCurrent()) return;
  let examId = ctx.query.get('exam') || currentExam(ix) || ix.exams[0].id;
  if (!ix.exams.some((e) => e.id === examId)) examId = ix.exams[0].id;
  let tab = ctx.query.get('tab') || sessionStorage.getItem('tests-tab') || 'mocks';
  let showAll = false;
  let chSubj = null;

  const render = async () => {
    const ex = ix.exams.find((e) => e.id === examId);
    view.innerHTML = html`<div class="page">${topbar('Test series')}${examPicker(ix, examId)}${loading('Preparing tests')}</div>`.s;
    let S;
    try { S = await seriesFor(ex); } catch (e) { if (ctx.isCurrent()) throw e; return; }
    if (!ctx.isCurrent()) return;
    sessionStorage.setItem('tests-tab', tab);
    const done = resultsBySeries();
    const active = store.getActiveTest();
    const counts = { mocks: S.mocks.length, subjects: S.subjects.reduce((a, s) => a + s.tests.length, 0), chapters: S.chapters.reduce((a, s) => a + s.tests.length, 0), years: S.years.reduce((a, y) => a + y.tests.length, 0) };
    const total = counts.mocks + counts.subjects + counts.chapters + counts.years;
    const attempted = [...done.keys()].filter((k) => k.split(':')[1] === ex.id).length;
    if (!counts[tab]) tab = TABS.find(([k]) => counts[k])?.[0] || 'mocks';
    if (!chSubj || !S.chapters.some((s) => s.id === chSubj)) chSubj = S.chapters[0] ? S.chapters[0].id : null;

    let body = '';
    if (tab === 'mocks') {
      const list = showAll ? S.mocks : S.mocks.slice(0, 6);
      body = html`<p class="sec-note">${S.mocks[0] && S.mocks[0].sections.length > 1 ? html`Each mock follows the ${ex.name} pattern (${S.mocks[0].sections.map((s) => `${s.name} ${s.n}`).join(', ')}). No question repeats across mocks.` : html`Sets of objective questions with verified answers. No question repeats across sets.`}</p>
        <div class="tgrid">${list.map((t) => testCard(t, done.get(t.id)))}</div>
        ${S.mocks.length > list.length ? html`<button type="button" class="btn ghost block mt" data-more>Show all ${S.mocks.length} mocks</button>` : ''}`;
    } else if (tab === 'subjects') {
      body = html`${S.subjects.map((s) => html`<section class="tgroup"><h2 class="h-sec">${s.name} <span class="muted">· ${plural(s.tests.length, 'test')}</span></h2>
        <div class="tgrid">${s.tests.map((t) => testCard(t, done.get(t.id), { compact: true }))}</div></section>`)}`;
    } else if (tab === 'chapters') {
      const grp = S.chapters.find((s) => s.id === chSubj);
      body = html`${S.chapters.length > 1 ? html`<div class="seg tabs scroll-x" role="tablist" aria-label="Subject">${S.chapters.map((s) => html`<button type="button" role="tab" class="tab ${s.id === chSubj ? 'on' : ''}" aria-selected="${String(s.id === chSubj)}" data-chs="${s.id}">${s.name}<small>${s.tests.length}</small></button>`)}</div>` : ''}
        <p class="sec-note">Up to 20 questions from one chapter. Chapters with fewer than 10 verified questions are left out.</p>
        <div class="tgrid">${grp ? grp.tests.map((t) => testCard(t, done.get(t.id), { compact: true })) : ''}</div>`;
    } else if (tab === 'years') {
      body = html`<p class="sec-note">Questions from one year's papers that are in the bank, in paper-sized sets. Where a year had several shifts or papers, they are mixed.</p>
        <div class="ylist">${S.years.map((y) => html`<section class="card yrow">
          <div class="yr-h"><b>${y.year}</b><span class="muted small">${plural(y.total, 'question')} with verified answers</span></div>
          <div class="yr-sets">${y.tests.map((t) => {
            const d = done.get(t.id);
            return html`<a class="yset ${d ? 'done' : ''}" href="#/instructions?id=${encodeURIComponent(t.id)}" data-test="${t.id}">
              <b>${y.tests.length > 1 ? `Set ${t.num}` : 'Full set'}</b><small>${t.n} Qs · ${t.minutes} min</small>
              ${d ? html`<span class="yset-s">${icon('checkCircle')}${fmtScore(d.score)}/${d.max}</span>` : ''}</a>`;
          })}</div></section>`)}</div>`;
    }

    view.innerHTML = html`<div class="page tests-page">
      ${topbar('Test series', { actions: html`<a class="btn ghost sm" href="#/custom-test?exam=${ex.id}">${icon('sliders')}<span>Create test</span></a>`.s })}
      ${examPicker(ix, examId)}
      ${active ? html`<a class="card cta warn-edge mt" href="#/test">
        <span class="cta-ic">${icon('clock')}</span>
        <span class="cta-t"><b>Test in progress</b><small>${active.title} · ${fmtDur(Math.max(0, (active.endsAt - Date.now()) / 1000))} left</small></span>
        <span class="btn primary sm">Resume</span></a>` : ''}
      ${ex.k < 100 ? html`<p class="note">${icon('info')}<span>Only ${num(ex.k)} ${ex.name} questions have verified answer keys in the source, so ${ex.name} tests are short. Every question is still in PYQs.</span></p>` : ''}
      <div class="ts-sum">
        <div><b>${num(total)}</b><span>tests</span></div>
        <div><b>${num(attempted)}</b><span>attempted</span></div>
        <div><b>${num(ex.k)}</b><span>verified questions</span></div>
        <div><b>${SCHEMES[ex.id].label.split(',')[0]}</b><span>marking</span></div>
      </div>
      <div class="seg pills scroll-x" role="tablist" aria-label="Test type">
        ${TABS.filter(([k]) => counts[k]).map(([k, l]) => html`<button type="button" role="tab" class="pill ${tab === k ? 'on' : ''}" aria-selected="${String(tab === k)}" data-tab-t="${k}">${l}<small>${counts[k]}</small></button>`)}
      </div>
      <div class="tbody">${body}</div>
      <a class="card cta mt" href="#/custom-test?exam=${ex.id}">
        <span class="cta-ic">${icon('sliders')}</span>
        <span class="cta-t"><b>Create your own test</b><small>Pick chapters, years, length and time</small></span>${icon('right')}</a>
    </div>`.s;

    $$('[data-exam]', view).forEach((b) => (b.onclick = () => { examId = b.dataset.exam; store.setPref('exam', examId); showAll = false; chSubj = null; render(); }));
    $$('[data-tab-t]', view).forEach((b) => (b.onclick = () => { tab = b.dataset.tabT; render(); }));
    $$('[data-chs]', view).forEach((b) => (b.onclick = () => { chSubj = b.dataset.chs; render(); }));
    const more = $('[data-more]', view);
    if (more) more.onclick = () => { showAll = true; render(); };
  };
  await render();
}

// ---------------------------------------------------------------------------------- instructions
export async function instructionsView(view, _a, ctx) {
  const id = ctx.query.get('id');
  view.innerHTML = html`<div class="page">${topbar('Instructions', { back: '#/tests' })}${loading()}</div>`.s;
  const ix = await data.index();
  const t = await findSpec(ix, id);
  if (!ctx.isCurrent()) return;
  if (!t) {
    view.innerHTML = html`<div class="page">${topbar('Instructions', { back: '#/tests' })}<div class="empty">${icon('info')}<h2>Test not found</h2><p>The question bank may have been updated. Pick a test from the list.</p><a class="btn primary" href="#/tests">Go to tests</a></div></div>`.s;
    return;
  }
  const ex = ix.exams.find((e) => e.id === t.exam);
  const sc = SCHEMES[ex.id];
  const types = new Set(t.rows.map((r) => r[4]));
  const prev = attemptsOf(t.id);
  const markRows = [];
  if (types.has('mcq')) markRows.push(['Single correct', `+${sc.c}`, sc.w ? `−${Math.abs(sc.w)}` : '0']);
  if (types.has('mcqm')) markRows.push(['Multiple correct', `+${sc.mcqmC ?? sc.c}`, sc.mcqmW ? `−${Math.abs(sc.mcqmW)}${sc.partial ? ' (partial +1 per correct option)' : ''}` : '0']);
  if (types.has('int')) markRows.push(['Numerical', `+${sc.intC ?? sc.c}`, sc.intW ? `−${Math.abs(sc.intW)}` : '0']);

  view.innerHTML = html`<div class="page instr">
    ${topbar(t.title, { back: '#/tests', sub: `${ex.full} · ${KIND_NAME[t.kind]}` })}
    <section class="card instr-head">
      <div class="ih-stat"><span>Questions</span><b>${t.n}</b></div>
      <div class="ih-stat"><span>Duration</span><b>${t.minutes} min</b></div>
      <div class="ih-stat"><span>Max marks</span><b>${num(t.max)}</b></div>
      <div class="ih-stat"><span>Sections</span><b>${t.sections.length}</b></div>
    </section>
    ${prev.length ? html`<p class="note">${icon('info')}<span>You have taken this test ${plural(prev.length, 'time')}. Last score ${fmtScore(prev[prev.length - 1].score)} / ${prev[prev.length - 1].max}. A reattempt has the same questions.</span></p>` : ''}
    <div class="instr-grid">
      <section class="card pad">
        <h2 class="h-card">Sections</h2>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th scope="col">Section</th><th scope="col" class="r">Questions</th><th scope="col" class="r">Marks</th></tr></thead>
          <tbody>${t.sections.map((s) => html`<tr><th scope="row">${s.name}</th><td class="r">${s.n}</td><td class="r">${s.marks}</td></tr>`)}</tbody>
        </table></div>
        <h2 class="h-card mt">Marking scheme</h2>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th scope="col">Type</th><th scope="col" class="r">Correct</th><th scope="col" class="r">Wrong</th></tr></thead>
          <tbody>${markRows.map(([a, b, c]) => html`<tr><th scope="row">${a}</th><td class="r ok-t">${b}</td><td class="r">${c}</td></tr>`)}</tbody>
        </table></div>
        <p class="muted small mt">Unanswered questions get 0.</p>
      </section>
      <section class="card pad">
        <h2 class="h-card">Before you begin</h2>
        <ol class="rules">
          <li>The timer starts when you press <b>Start test</b> and keeps running if you leave the app. The test is submitted automatically at 0:00.</li>
          <li>Your answers are saved on this device as you go. If the app closes, open it again to resume.</li>
          <li>Use the section tabs to move between subjects and the question palette to jump to any question.</li>
          <li><b>Mark for review</b> flags a question to revisit. A marked question that has an answer is still scored.</li>
          <li><b>Clear response</b> removes your answer. You can change answers any time before submitting.</li>
        </ol>
        <h3 class="pal-h">Palette colours</h3>
        <ul class="legend grid">
          <li><span class="pq-key a"></span>Answered</li>
          <li><span class="pq-key v"></span>Not answered</li>
          <li><span class="pq-key u"></span>Not visited</li>
          <li><span class="pq-key m"></span>Marked for review</li>
          <li><span class="pq-key am"></span>Answered and marked</li>
        </ul>
      </section>
    </div>
    <div class="instr-go card">
      <label class="check"><input type="checkbox" data-agree><span>I have read the instructions and I am ready to begin.</span></label>
      <button type="button" class="btn primary lg" data-begin>${icon('play')}<span>Start test</span></button>
    </div>
  </div>`.s;
  const agree = $('[data-agree]', view), begin = $('[data-begin]', view);
  const box = agree.closest('.check');
  agree.onchange = () => { box.classList.remove('need'); };
  begin.onclick = async () => {
    if (!agree.checked) {
      box.classList.add('need');
      agree.focus();
      toast('Tick the box to confirm you have read the instructions.');
      return;
    }
    begin.disabled = true;
    try {
      const ok = await createActiveTest(ex, t.rows, { title: t.title, minutes: t.minutes, cfg: { preset: t.kind, series: t.id } });
      if (!ok) begin.disabled = false;
    } catch (e) {
      console.error(e);
      begin.disabled = false;
      toast('This test could not start. Close and reopen the app, then try again.');
    }
  };
}

