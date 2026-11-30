import * as data from '../data.js';
import * as store from '../store.js';
import { go } from '../nav.js';
import { html, raw, icon, esc, $, $$, num, pct, fmtDur, fmtSecShort, fmtDateTime, plural, toast, dialog, confirmDialog, shuffle, fitMath, onSwipe, TYPE_LABEL } from '../ui.js';
import { topbar, examPicker, currentExam, loading } from './common.js';
import { PRESETS, presetById, presetsFor } from './presets.js';
import { SCHEMES, verdict, marksFor, maxMarks, normalizeAnswer, isGradable } from '../grade.js';
import { questionHTML, bindQuestion, metaLine } from '../qview.js';

// =====================================================================================
// Builder + history
// =====================================================================================
export async function testsView(view, _args, ctx) {
  view.innerHTML = html`<div class="page">${topbar('Tests')}${loading()}</div>`.s;
  const ix = await data.index();
  if (!ctx.isCurrent()) return;

  const qExam = ctx.query.get('exam');
  const qPreset = ctx.query.get('preset');
  let examId = (qExam && ix.exams.some((e) => e.id === qExam) && qExam) || currentExam(ix) || 'neet';
  const B = { exam: null, preset: null, subjects: new Set(), chapters: new Set(), n: 20, minutes: 25, y0: null, y1: null, fresh: true };
  let pool = null;

  async function setExam(id, presetId) {
    examId = id;
    const ex = ix.exams.find((e) => e.id === id);
    B.exam = ex;
    pool = null;
    pool = await data.pool(id);
    const ps = presetsFor(id);
    const p = (presetId && ps.find((x) => x.id === presetId)) || ps.find((x) => x.exam === id) || presetById('chapter-quiz');
    applyPreset(p);
  }
  function applyPreset(p) {
    B.preset = p;
    const ex = B.exam;
    B.subjects = new Set(ex.subjects.filter((s) => s.k > 0).map((s) => s.id));
    B.chapters = new Set();
    if (!p.pickChapters) for (const s of ex.subjects) for (const c of s.chapters) if (c.k > 0) B.chapters.add(s.id + '/' + c.id);
    B.n = p.n;
    B.minutes = p.minutes;
    B.y0 = ex.years ? ex.years[0] : null;
    B.y1 = ex.years ? ex.years[1] : null;
  }

  function matching() {
    if (!pool) return [];
    const ex = B.exam;
    return pool.filter((r) => {
      const s = ex.subjects[r[1]];
      if (!s || !B.subjects.has(s.id)) return false;
      const c = s.chapters[r[2]];
      if (!c || !B.chapters.has(s.id + '/' + c.id)) return false;
      if (B.y0 && r[3] && (r[3] < B.y0 || r[3] > B.y1)) return false;
      if (B.y0 && !r[3] && (B.y0 !== ex.years[0] || B.y1 !== ex.years[1])) return false;
      return true;
    });
  }

  function summaryState() {
    const avail = matching().length;
    const chosen = [...B.chapters].filter((k) => B.subjects.has(k.split('/')[0]));
    return { avail, chosen, canStart: avail > 0 && chosen.length > 0 && B.n >= 1 && B.minutes >= 1 };
  }
  function summaryText({ avail }) {
    return html`<p><b>${num(avail)}</b> questions match.${avail && avail < B.n ? html` The test will have ${num(avail)}.` : ''}</p>
      <p class="muted small">Marking: ${SCHEMES[B.exam.id].label}</p>`;
  }
  function summaryHTML() {
    const st = summaryState();
    return html`<div class="summary" data-sumtext>${summaryText(st)}</div>
      <button type="button" class="btn primary block" data-start ${st.canStart ? '' : 'disabled'}>${icon('play')}<span>Start test</span></button>
      <p class="muted small center" data-sumhint ${st.chosen.length ? 'hidden' : ''}>Pick at least one chapter to start.</p>`;
  }
  // Updates text and the button state in place. The button itself is never replaced, so a click that
  // blurs a number field (firing its change event) still lands on the same button.
  function updateSummary() {
    const el = $('[data-summary]', view);
    if (!el) return;
    const st = summaryState();
    $('[data-sumtext]', el).innerHTML = summaryText(st).s;
    $('[data-start]', el).disabled = !st.canStart;
    $('[data-sumhint]', el).hidden = st.chosen.length > 0;
  }

  function render() {
    const ex = B.exam;
    const active = store.getActiveTest();
    const years = [];
    if (ex.years) for (let y = ex.years[1]; y >= ex.years[0]; y--) years.push(y);
    const history = store.tests().slice().reverse();
    const ps = presetsFor(ex.id);
    const chosenChapters = [...B.chapters].filter((k) => B.subjects.has(k.split('/')[0]));

    view.innerHTML = html`<div class="page">
      ${topbar('Tests')}
      ${active ? html`<a class="card cta warn-edge" href="#/test">
        <span class="cta-ic">${icon('clock')}</span>
        <span class="cta-t"><b>Test in progress</b><small>${active.title} · ${fmtDur(Math.max(0, (active.endsAt - Date.now()) / 1000))} left</small></span>
        ${icon('right')}</a>` : ''}

      <section class="card form" aria-labelledby="h-new">
        <h2 id="h-new" class="h-card">New test</h2>
        <div class="field"><span class="lbl">Exam</span>${examPicker(ix, ex.id)}</div>
        ${ex.k === 0 ? html`<p class="note">${icon('info')}<span>${ex.name} has no questions with verified answer keys yet, so tests are not available. You can still practise every question in PYQs.</span></p>` : ''}
        ${ex.k > 0 && ex.k < 100 ? html`<p class="note">${icon('info')}<span>Only ${num(ex.k)} ${ex.name} questions have verified answer keys in the source, so tests here are short. The rest are written-answer questions you can practise in PYQs.</span></p>` : ''}

        <div class="field"><span class="lbl" id="l-type">Type</span>
          <div class="presets" role="radiogroup" aria-labelledby="l-type">
            ${ps.map((p) => html`<button type="button" role="radio" aria-checked="${p.id === B.preset.id}" class="preset ${p.id === B.preset.id ? 'on' : ''}" data-preset="${p.id}">
              <b>${p.name}</b><small>${p.desc(ex)}</small></button>`)}
          </div>
        </div>

        <div class="field"><span class="lbl" id="l-sub">Subjects</span>
          <div class="chips" role="group" aria-labelledby="l-sub">
            ${ex.subjects.map((s) => html`<button type="button" class="chip ${B.subjects.has(s.id) ? 'on' : ''}" aria-pressed="${B.subjects.has(s.id)}" data-subj="${s.id}" ${s.k ? '' : 'disabled'}>${s.name}</button>`)}
          </div>
        </div>

        <div class="field"><span class="lbl">Chapters</span>
          <button type="button" class="select-btn" data-pick-ch>
            <span>${chosenChapters.length === 0 ? 'Choose chapters' : chosenChapters.length === totalChapters() ? `All chapters (${chosenChapters.length})` : plural(chosenChapters.length, 'chapter') + ' selected'}</span>${icon('down')}
          </button>
        </div>

        <div class="grid2">
          <label class="field"><span class="lbl">Questions</span>
            <input class="input" type="number" inputmode="numeric" min="1" max="200" value="${B.n}" data-n></label>
          <label class="field"><span class="lbl">Time (minutes)</span>
            <input class="input" type="number" inputmode="numeric" min="1" max="300" value="${B.minutes}" data-min></label>
        </div>
        ${years.length ? html`<div class="grid2">
          <label class="field"><span class="lbl">From year</span>
            <select class="input" data-y0>${years.slice().reverse().map((y) => html`<option value="${y}" ${y === B.y0 ? 'selected' : ''}>${y}</option>`)}</select></label>
          <label class="field"><span class="lbl">To year</span>
            <select class="input" data-y1>${years.map((y) => html`<option value="${y}" ${y === B.y1 ? 'selected' : ''}>${y}</option>`)}</select></label>
        </div>` : ''}
        <label class="check"><input type="checkbox" data-fresh ${B.fresh ? 'checked' : ''}><span>Prefer questions I have not attempted</span></label>

        <div data-summary>${summaryHTML()}</div>
      </section>

      <section class="block" aria-labelledby="h-hist">
        <h2 id="h-hist" class="h-sec">Past tests</h2>
        ${history.length ? html`<div class="list card">${history.map((t) => html`<a class="row-link" href="#/result/${t.id}">
            <span class="rl-t"><b>${t.title}</b><small>${fmtDateTime(t.submittedAt)} · ${plural(t.qs.length, 'question')} · accuracy ${t.attempted ? pct(t.correct, t.attempted) : 0}%</small></span>
            <span class="score-pill">${t.score}<small>/${t.max}</small></span>
            ${icon('right')}</a>`)}</div>`
          : html`<div class="empty sm"><p>No tests yet. Your results and trends will appear here.</p></div>`}
      </section>
    </div>`.s;

    $$('[data-exam]', view).forEach((b) => (b.onclick = async () => { await setExam(b.dataset.exam); render(); }));
    $$('[data-preset]', view).forEach((b) => (b.onclick = () => {
      applyPreset(presetById(b.dataset.preset));
      render();
      if (B.preset.pickChapters) openChapterPicker();
    }));
    $$('[data-subj]', view).forEach((b) => (b.onclick = () => {
      const id = b.dataset.subj;
      if (B.subjects.has(id)) B.subjects.delete(id);
      else B.subjects.add(id);
      render();
    }));
    $('[data-pick-ch]', view).onclick = openChapterPicker;
    const nIn = $('[data-n]', view), mIn = $('[data-min]', view);
    nIn.oninput = () => { const v = parseInt(nIn.value, 10); if (v >= 1) { B.n = Math.min(200, v); updateSummary(); } };
    nIn.onchange = () => { B.n = clampInt(nIn.value, 1, 200, B.n); nIn.value = B.n; updateSummary(); };
    mIn.oninput = () => { const v = parseInt(mIn.value, 10); if (v >= 1) { B.minutes = Math.min(300, v); updateSummary(); } };
    mIn.onchange = () => { B.minutes = clampInt(mIn.value, 1, 300, B.minutes); mIn.value = B.minutes; updateSummary(); };
    const y0 = $('[data-y0]', view), y1 = $('[data-y1]', view);
    if (y0) y0.onchange = () => { B.y0 = +y0.value; if (B.y1 < B.y0) { B.y1 = B.y0; y1.value = B.y1; } updateSummary(); };
    if (y1) y1.onchange = () => { B.y1 = +y1.value; if (B.y0 > B.y1) { B.y0 = B.y1; y0.value = B.y0; } updateSummary(); };
    $('[data-fresh]', view).onchange = (e) => { B.fresh = e.target.checked; };
    $('[data-start]', view).onclick = start;
  }

  function totalChapters() {
    let n = 0;
    for (const s of B.exam.subjects) if (B.subjects.has(s.id)) n += s.chapters.filter((c) => c.k > 0).length;
    return n;
  }

  async function openChapterPicker() {
    const ex = B.exam;
    const subs = ex.subjects.filter((s) => B.subjects.has(s.id));
    const body = html`<div class="chpick">
      ${subs.map((s) => html`<fieldset>
        <legend><label class="check"><input type="checkbox" data-all="${s.id}"><span><b>${s.name}</b></span></label></legend>
        ${s.chapters.filter((c) => c.k > 0).map((c) => html`<label class="check"><input type="checkbox" data-ch="${s.id}/${c.id}" ${B.chapters.has(s.id + '/' + c.id) ? 'checked' : ''}><span>${c.name}<small class="muted"> · ${num(c.k)}</small></span></label>`)}
      </fieldset>`)}
      ${subs.length ? '' : html`<p class="muted">Select a subject first.</p>`}
    </div>`;
    const dlgP = dialog({ title: 'Choose chapters', body, wide: true, sheet: true, actions: [{ label: 'Clear', value: 'clear' }, { label: 'Done', value: 'done', kind: 'primary' }] });
    const d = document.querySelector('dialog.dlg:last-of-type');
    const syncAll = () => {
      for (const all of $$('[data-all]', d)) {
        const boxes = $$(`[data-ch^="${all.dataset.all}/"]`, d);
        const n = boxes.filter((b) => b.checked).length;
        all.checked = n === boxes.length && n > 0;
        all.indeterminate = n > 0 && n < boxes.length;
      }
    };
    syncAll();
    d.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.all) for (const b of $$(`[data-ch^="${t.dataset.all}/"]`, d)) b.checked = t.checked;
      syncAll();
    });
    const pick = () => $$('[data-ch]', d).filter((b) => b.checked).map((b) => b.dataset.ch);
    d.querySelector('form').addEventListener('submit', () => { d._picked = pick(); });
    const v = await dlgP;
    if (v === 'clear') {
      for (const s of subs) for (const c of s.chapters) B.chapters.delete(s.id + '/' + c.id);
    } else if (v === 'done' && d._picked) {
      for (const s of subs) for (const c of s.chapters) B.chapters.delete(s.id + '/' + c.id);
      for (const k of d._picked) B.chapters.add(k);
    }
    render();
  }

  async function start() {
    if (store.getActiveTest()) {
      const ok = await confirmDialog('Replace the test in progress?', 'You have an unfinished test. Starting a new one discards it.', 'Start new test', true);
      if (!ok) return;
      store.clearActiveTest();
    }
    const ex = B.exam;
    const rows = matching();
    const picked = selectQuestions(rows, ex, B);
    if (!picked.length) { toast('No questions match these settings.'); return; }
    const refs = picked.map((r) => {
      const s = ex.subjects[r[1]];
      const c = s.chapters[r[2]];
      return { e: ex.id, s: s.id, c: c.id, n: r[5], id: r[0], t: r[4], sn: s.name, cn: c.name };
    });
    // order by subject like a real paper
    const sOrder = ex.subjects.map((s) => s.id);
    refs.sort((a, b) => sOrder.indexOf(a.s) - sOrder.indexOf(b.s));
    const now = Date.now();
    const p = B.preset;
    const isFullPreset = p.quotas && refs.length === p.n;
    const title = isFullPreset ? p.name : p.id === 'chapter-quiz' && chosenNames().length === 1 ? `Quiz: ${chosenNames()[0]}` : `${ex.name} ${p.id === 'chapter-quiz' ? 'chapter quiz' : 'practice test'}`;
    const t = {
      id: now.toString(36),
      title,
      cfg: { exam: ex.id, preset: p.id, n: refs.length, minutes: B.minutes, years: [B.y0, B.y1] },
      scheme: SCHEMES[ex.id],
      qs: refs,
      ans: {}, marked: {}, visited: { 0: 1 }, times: {},
      cur: 0,
      startedAt: now,
      endsAt: now + B.minutes * 60000,
    };
    store.saveActiveTest(t);
    await store.flush();
    go('test');
  }
  function chosenNames() {
    const out = [];
    for (const s of B.exam.subjects) for (const c of s.chapters) if (B.chapters.has(s.id + '/' + c.id) && B.subjects.has(s.id)) out.push(c.name);
    return out;
  }

  await setExam(examId, qPreset);
  if (!ctx.isCurrent()) return;
  render();
  if (qPreset && B.preset.pickChapters) openChapterPicker();
}

function clampInt(v, lo, hi, dflt) {
  const n = parseInt(v, 10);
  if (!Number.isFinite(n)) return dflt;
  return Math.max(lo, Math.min(hi, n));
}

/** Pick questions: unattempted first (optional), random, honouring preset quotas when the full preset is used. */
export function selectQuestions(rows, ex, B) {
  const attempts = store.allAttempts();
  const rank = (r) => (B.fresh && attempts[ex.id + ':' + r[0]] ? 1 : 0);
  const order = (arr) => {
    const sh = shuffle(arr);
    return B.fresh ? sh.sort((a, b) => rank(a) - rank(b)) : sh;
  };
  const p = B.preset;
  const allSubjects = ex.subjects.filter((s) => s.k > 0).every((s) => B.subjects.has(s.id));
  const useQuotas = p.quotas && allSubjects && B.n === p.n;
  if (!useQuotas) return order(rows).slice(0, B.n);
  const picked = [];
  const used = new Set();
  for (const [sid, q] of Object.entries(p.quotas)) {
    const si = ex.subjects.findIndex((s) => s.id === sid);
    const subjRows = order(rows.filter((r) => r[1] === si));
    let need = q.total;
    if (q.types) {
      for (const [t, cnt] of Object.entries(q.types)) {
        const got = subjRows.filter((r) => r[4] === t && !used.has(r[0])).slice(0, cnt);
        got.forEach((r) => { used.add(r[0]); picked.push(r); });
        need -= got.length;
      }
    }
    // fill any remainder (or a whole subject without type quotas) from the subject
    const rest = subjRows.filter((r) => !used.has(r[0])).slice(0, need);
    rest.forEach((r) => { used.add(r[0]); picked.push(r); });
  }
  // keep type groups together inside each subject: single-correct, multi-correct, numerical
  const tOrder = { mcq: 0, mcqm: 1, int: 2 };
  picked.sort((a, b) => a[1] - b[1] || tOrder[a[4]] - tOrder[b[4]]);
  return picked;
}

// =====================================================================================
// Runner
// =====================================================================================
export async function runnerView(view, _args, ctx) {
  let t = store.getActiveTest();
  if (!t) { go('tests', true); return; }
  document.body.classList.add('focus');
  let tick = null;
  let lastTick = Date.now();
  let saveCounter = 0;
  let submitted = false;
  view.innerHTML = html`<div class="page">${loading('Preparing your test')}<p class="muted small center" data-prog></p></div>`.s;
  const qs = await data.questionsByRef(t.qs, (d, n) => {
    const el = $('[data-prog]', view);
    if (el) el.textContent = `${d} of ${n} files`;
  });
  if (!ctx.isCurrent()) return;
  // attach keys to refs (needed for grading even offline later)
  qs.forEach((q, i) => { if (q) { t.qs[i].k = q.k; t.qs[i].t = q.t; if (q.m) t.qs[i].m = q.m; } });
  if (qs.some((q) => !q)) {
    const missing = qs.filter((q) => !q).length;
    toast(`${missing} question${missing > 1 ? 's' : ''} could not be loaded and will be skipped.`);
  }

  if (Date.now() >= t.endsAt) {
    await submit(true, true);
    return;
  }

  const total = t.qs.length;
  const subjects = [];
  t.qs.forEach((r, i) => { if (!subjects.some((s) => s.id === r.s)) subjects.push({ id: r.s, name: r.sn, first: i }); });
  view.innerHTML = html`<div class="runner">
    <header class="run-top">
      <div class="run-title"><b>${t.title}</b><small>${plural(total, 'question')}</small></div>
      <div class="timer" role="timer" aria-live="off" data-timer>--:--</div>
      <button type="button" class="btn ghost sm only-m" data-palette aria-label="Question palette">${icon('grid')}</button>
      <button type="button" class="btn primary sm" data-submit>Submit</button>
    </header>
    ${subjects.length > 1 ? html`<nav class="run-subj scroll-x" aria-label="Sections">${subjects.map((s) => html`<button type="button" class="tabchip" data-jump="${s.first}" data-sid="${s.id}">${s.name}</button>`)}</nav>` : ''}
    <div class="run-body">
      <article class="run-q" data-q aria-live="polite"></article>
      <aside class="run-pal only-d" aria-label="Question palette" data-pal-d></aside>
    </div>
    <footer class="run-foot">
      <button type="button" class="btn ghost" data-mark>${icon('flag')}<span>Mark for review</span></button>
      <button type="button" class="btn ghost" data-clear>Clear</button>
      <span class="sp"></span>
      <button type="button" class="btn ghost" data-prev aria-label="Previous question">${icon('left')}<span class="only-d">Previous</span></button>
      <button type="button" class="btn primary" data-next><span>Save &amp; next</span>${icon('right')}</button>
    </footer>
  </div>`.s;

  const qEl = $('[data-q]', view);
  const curQ = () => qs[t.cur];

  function persist(force = false) {
    if (submitted) return;
    store.saveActiveTest(t);
    if (force) store.flush();
  }

  function stateOf(i) {
    const answered = t.ans[i] != null && t.ans[i] !== '';
    const marked = !!t.marked[i];
    if (answered && marked) return 'am';
    if (marked) return 'm';
    if (answered) return 'a';
    if (t.visited[i]) return 'v';
    return 'u';
  }

  function paletteHTML() {
    const counts = { a: 0, m: 0, am: 0, v: 0, u: 0 };
    for (let i = 0; i < total; i++) counts[stateOf(i)]++;
    const groups = subjects.length > 1 ? subjects : [{ id: null, name: null }];
    return html`<div class="pal">
      <ul class="legend">
        <li><span class="pk a"></span>Answered <b>${counts.a}</b></li>
        <li><span class="pk v"></span>Not answered <b>${counts.v}</b></li>
        <li><span class="pk u"></span>Not visited <b>${counts.u}</b></li>
        <li><span class="pk m"></span>Marked <b>${counts.m}</b></li>
        <li><span class="pk am"></span>Answered &amp; marked <b>${counts.am}</b></li>
      </ul>
      ${groups.map((g) => html`${g.name ? html`<h3 class="pal-h">${g.name}</h3>` : ''}
        <div class="pal-grid">${t.qs.map((r, i) => (g.id && r.s !== g.id ? '' : html`<button type="button" class="pq ${stateOf(i)} ${i === t.cur ? 'cur' : ''}" data-go="${i}" aria-label="Question ${i + 1}, ${({ a: 'answered', v: 'not answered', u: 'not visited', m: 'marked for review', am: 'answered and marked' })[stateOf(i)]}" ${i === t.cur ? 'aria-current="true"' : ''}>${i + 1}</button>`))}</div>`)}
    </div>`;
  }

  function renderPalette() {
    const d = $('[data-pal-d]', view);
    if (d) d.innerHTML = paletteHTML().s;
    for (const b of $$('[data-sid]', view)) {
      const s = subjects.find((x) => x.id === b.dataset.sid);
      const on = t.qs[t.cur] && t.qs[t.cur].s === s.id;
      b.classList.toggle('on', on);
    }
  }

  function renderQ() {
    const q = curQ();
    const r = t.qs[t.cur];
    t.visited[t.cur] = 1;
    const sc = t.scheme;
    const mk = q ? `${q.t === 'mcqm' ? '+' + (sc.mcqmC ?? sc.c) + ' / ' + (sc.mcqmW ?? sc.w) : q.t === 'int' ? '+' + (sc.intC ?? sc.c) + ' / ' + (sc.intW ?? 0) : '+' + sc.c + ' / ' + sc.w}`.replace('/ -', '/ −') : '';
    qEl.innerHTML = q ? html`<div class="run-qh">
        <h2>Question ${t.cur + 1}<span class="muted"> of ${total}</span></h2>
        <span class="tag">${r.sn}</span>
      </div>
      <div class="qmeta"><span>${TYPE_LABEL[q.t]}</span><span class="dot" aria-hidden="true"></span><span>Marks ${mk}</span>${q.yl ? html`<span class="dot" aria-hidden="true"></span><span>${q.yl}</span>` : ''}</div>
      ${raw(questionHTML(q, { mode: 'test', answer: t.ans[t.cur] }))}`.s
      : html`<div class="empty"><p>This question could not be loaded. Move to the next one.</p></div>`.s;
    const mb = $('[data-mark]', view);
    mb.classList.toggle('on', !!t.marked[t.cur]);
    mb.setAttribute('aria-pressed', String(!!t.marked[t.cur]));
    $('[data-prev]', view).disabled = t.cur === 0;
    $('[data-next] span', view).textContent = t.cur === total - 1 ? 'Save' : 'Save & next';
    renderPalette();
    fitMath(qEl);
    persist();
  }

  function goTo(i) {
    if (i < 0 || i >= total) return;
    t.cur = i;
    renderQ();
    qEl.scrollIntoView({ block: 'start' });
    window.scrollTo(0, 0);
  }

  bindQuestion(qEl, curQ, {
    select(letter) {
      t.ans[t.cur] = t.ans[t.cur] === letter ? null : letter;
      if (t.ans[t.cur] == null) delete t.ans[t.cur];
      renderQ();
    },
    toggle(letter) {
      const cur = t.ans[t.cur] || '';
      const next = cur.includes(letter) ? cur.replace(letter, '') : cur + letter;
      const n = normalizeAnswer('mcqm', next);
      if (n) t.ans[t.cur] = n; else delete t.ans[t.cur];
      renderQ();
    },
    intInput(v) {
      if (v && v !== '-' && v !== '.') t.ans[t.cur] = v; else delete t.ans[t.cur];
      renderPalette();
      persist();
    },
  });

  $('[data-next]', view).onclick = () => { if (t.cur < total - 1) goTo(t.cur + 1); else { renderPalette(); toast('Answer saved. Submit when you are ready.'); } };
  $('[data-prev]', view).onclick = () => goTo(t.cur - 1);
  $('[data-mark]', view).onclick = () => {
    if (t.marked[t.cur]) delete t.marked[t.cur];
    else t.marked[t.cur] = 1;
    if (t.marked[t.cur] && t.cur < total - 1) goTo(t.cur + 1);
    else renderQ();
  };
  $('[data-clear]', view).onclick = () => { delete t.ans[t.cur]; renderQ(); };
  $('[data-submit]', view).onclick = () => confirmSubmit();
  view.addEventListener('click', (e) => {
    const j = e.target.closest('[data-jump]');
    if (j) goTo(+j.dataset.jump);
    const g = e.target.closest('[data-go]');
    if (g && view.contains(g)) goTo(+g.dataset.go);
  });
  const palBtn = $('[data-palette]', view);
  if (palBtn) palBtn.onclick = async () => {
    const p = dialog({ title: 'Questions', body: paletteHTML(), sheet: true, actions: [{ label: 'Close', value: 'close' }] });
    const d = document.querySelector('dialog.dlg:last-of-type');
    d.addEventListener('click', (e) => {
      const g = e.target.closest('[data-go]');
      if (g) { d.close('go'); goTo(+g.dataset.go); }
    });
    await p;
  };
  onSwipe(qEl, { left: () => goTo(t.cur + 1), right: () => goTo(t.cur - 1) });

  const onKey = (e) => {
    if (e.target.closest('input, textarea, select, dialog')) return;
    if (e.key === 'ArrowRight') goTo(t.cur + 1);
    else if (e.key === 'ArrowLeft') goTo(t.cur - 1);
  };
  addEventListener('keydown', onKey);

  async function confirmSubmit() {
    let ans = 0, marked = 0;
    for (let i = 0; i < total; i++) {
      if (t.ans[i] != null && t.ans[i] !== '') ans++;
      if (t.marked[i]) marked++;
    }
    const ok = await confirmDialog('Submit test?', html`<ul class="kv">
      <li><span>Answered</span><b>${ans}</b></li>
      <li><span>Not answered</span><b>${total - ans}</b></li>
      <li><span>Marked for review</span><b>${marked}</b></li>
      <li><span>Time left</span><b>${fmtDur((t.endsAt - Date.now()) / 1000)}</b></li>
    </ul><p class="muted small">You cannot change answers after submitting.</p>`, 'Submit', false);
    if (ok) submit(false);
  }

  function updateTimer() {
    const now = Date.now();
    const left = (t.endsAt - now) / 1000;
    const el = $('[data-timer]', view);
    if (el) {
      el.textContent = fmtDur(left);
      el.classList.toggle('low', left <= 300);
      el.setAttribute('aria-label', `Time left ${fmtDur(left)}`);
    }
    if (document.visibilityState === 'visible') {
      const dt = Math.min(5, (now - lastTick) / 1000);
      t.times[t.cur] = (t.times[t.cur] || 0) + dt;
    }
    lastTick = now;
    if (++saveCounter % 5 === 0) persist(true);
    if (left <= 0) submit(true);
  }

  async function submit(auto, onLoad = false) {
    if (submitted) return;
    submitted = true;
    clearInterval(tick);
    const res = finalize(t, qs, auto);
    // answered questions also count as practice attempts
    res.qs.forEach((r, i) => {
      const a = res.ans[i];
      if (a == null || a === '' || !isGradable(r)) return;
      const v = verdict(r, a);
      store.recordAttempt(store.gid(r.e, r.id), { e: r.e, s: r.s, c: r.c, t: r.t }, v === 'c' ? 'c' : v === 'p' ? 'p' : 'w', a);
    });
    store.addTestResult(res);
    store.clearActiveTest();
    await store.flush();
    if (auto) toast(onLoad ? 'Time ran out while you were away. Your test was submitted.' : 'Time is up. Your test was submitted.');
    go('result/' + res.id, true);
  }

  goTo(Math.min(t.cur || 0, total - 1));
  updateTimer();
  tick = setInterval(updateTimer, 1000);
  const onVis = () => { lastTick = Date.now(); if (document.visibilityState === 'hidden') persist(true); else updateTimer(); };
  document.addEventListener('visibilitychange', onVis);
  ctx.setCleanup(() => {
    clearInterval(tick);
    removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    if (!submitted) persist(true);
  });
}

/** Score a test. Returns the stored result object. */
export function finalize(t, qs, auto) {
  const s = t.scheme;
  let score = 0, max = 0, correct = 0, wrong = 0, partial = 0, attempted = 0;
  const bySubject = {};
  const verdicts = {};
  t.qs.forEach((r, i) => {
    const q = qs[i] || r;
    const a = t.ans[i];
    const bs = (bySubject[r.s] ||= { name: r.sn, n: 0, attempted: 0, correct: 0, wrong: 0, partial: 0, score: 0, max: 0, time: 0 });
    const qq = { t: q.t || r.t, k: q.k ?? r.k };
    const full = isGradable(qq) ? maxMarks(qq, s) : 0;
    max += full;
    bs.max += full;
    bs.n++;
    bs.time += t.times[i] || 0;
    if (a == null || a === '') { verdicts[i] = 'u'; return; }
    attempted++;
    bs.attempted++;
    const v = verdict(qq, a);
    const m = marksFor(qq, a, s);
    score += m;
    bs.score += m;
    verdicts[i] = v || 'u';
    if (v === 'c') { correct++; bs.correct++; }
    else if (v === 'p') { partial++; bs.partial++; }
    else if (v === 'w') { wrong++; bs.wrong++; }
  });
  const now = Date.now();
  const timeTaken = Math.min((now - t.startedAt) / 1000, t.cfg.minutes * 60);
  return {
    id: t.id, title: t.title, cfg: t.cfg, scheme: s,
    qs: t.qs.map((r) => ({ e: r.e, s: r.s, c: r.c, n: r.n, id: r.id, t: r.t, k: r.k, sn: r.sn, cn: r.cn })),
    ans: t.ans, marked: t.marked, times: Object.fromEntries(Object.entries(t.times).map(([k, v]) => [k, Math.round(v)])),
    verdicts, score, max, correct, wrong, partial, attempted, skipped: t.qs.length - attempted,
    bySubject, startedAt: t.startedAt, submittedAt: now, timeTaken: Math.round(timeTaken), auto: !!auto,
  };
}

// =====================================================================================
// Result
// =====================================================================================
export async function resultView(view, [id], ctx) {
  const t = store.getTest(id);
  if (!t) {
    view.innerHTML = html`<div class="page">${topbar('Result', { back: '#/tests' })}<div class="empty"><p>This test result was not found.</p><a class="btn primary" href="#/tests">Go to tests</a></div></div>`.s;
    return;
  }
  const total = t.qs.length;
  const accuracy = t.attempted ? pct(t.correct, t.attempted) : 0;
  const times = t.qs.map((_, i) => t.times[i] || 0);
  const spent = times.reduce((a, b) => a + b, 0);
  const avg = t.attempted ? spent / Math.max(1, Object.keys(t.times).length) : 0;
  const subjects = Object.entries(t.bySubject);

  view.innerHTML = html`<div class="page">
    ${topbar('Result', { back: '#/tests', sub: t.title })}
    <section class="card score-card">
      <div class="score-main">
        <span class="lbl">Score</span>
        <span class="score-big">${fmtScore(t.score)}<small> / ${t.max}</small></span>
        <span class="muted small">${fmtDateTime(t.submittedAt)}${t.auto ? ' · auto-submitted when time ran out' : ''}</span>
      </div>
      <div class="ring" aria-hidden="true">${ring(t.max ? Math.max(0, t.score) / t.max : 0)}</div>
    </section>
    <section class="tiles">
      <div class="tile"><span class="tile-l">Correct</span><span class="tile-v ok">${t.correct}</span>${t.partial ? html`<span class="tile-s">${t.partial} partially correct</span>` : ''}</div>
      <div class="tile"><span class="tile-l">Incorrect</span><span class="tile-v bad">${t.wrong}</span></div>
      <div class="tile"><span class="tile-l">Not answered</span><span class="tile-v">${t.skipped}</span></div>
      <div class="tile"><span class="tile-l">Accuracy</span><span class="tile-v">${accuracy}%</span><span class="tile-s">of attempted</span></div>
      <div class="tile"><span class="tile-l">Time taken</span><span class="tile-v">${fmtDur(t.timeTaken)}</span><span class="tile-s">of ${t.cfg.minutes} min</span></div>
      <div class="tile"><span class="tile-l">Avg per question</span><span class="tile-v">${fmtSecShort(avg)}</span><span class="tile-s">questions you opened</span></div>
    </section>

    ${subjects.length ? html`<section class="block"><h2 class="h-sec">By subject</h2>
      <div class="card tbl-wrap"><table class="tbl">
        <thead><tr><th scope="col">Subject</th><th scope="col" class="r">Score</th><th scope="col" class="r">Right</th><th scope="col" class="r">Wrong</th><th scope="col" class="r">Skip</th><th scope="col" class="r">Time</th></tr></thead>
        <tbody>${subjects.map(([, b]) => html`<tr><th scope="row">${b.name}</th><td class="r"><b>${fmtScore(b.score)}</b>/${b.max}</td><td class="r">${b.correct}</td><td class="r">${b.wrong}</td><td class="r">${b.n - b.attempted}</td><td class="r">${fmtSecShort(b.time)}</td></tr>`)}</tbody>
      </table></div></section>` : ''}

    <section class="block"><h2 class="h-sec">Time per question</h2>
      <div class="card chart-card">${timeChart(t, times)}
        <ul class="legend inline"><li><span class="pk ok"></span>Correct</li><li><span class="pk bad"></span>Incorrect</li><li><span class="pk part"></span>Partial</li><li><span class="pk u"></span>Not answered</li></ul>
      </div>
    </section>

    <section class="block"><h2 class="h-sec">Review questions</h2>
      <div class="card"><div class="pal-grid review">${t.qs.map((r, i) => html`<a class="pq r-${t.verdicts[i] || 'u'}" href="#/review/${t.id}/${i}" aria-label="Question ${i + 1}: ${({ c: 'correct', w: 'incorrect', p: 'partially correct', u: 'not answered' })[t.verdicts[i] || 'u']}">${i + 1}</a>`)}</div></div>
      <div class="row gap wrap mt">
        <a class="btn primary" href="#/review/${t.id}/0">Review from question 1</a>
        <a class="btn ghost" href="#/tests">New test</a>
        <button type="button" class="btn ghost danger-t" data-del>${icon('trash')}<span>Delete result</span></button>
      </div>
    </section>
  </div>`.s;
  $('[data-del]', view).onclick = async () => {
    if (await confirmDialog('Delete this result?', 'It will be removed from your history and trends.', 'Delete', true)) {
      store.deleteTest(t.id);
      go('tests', true);
    }
  };
}

function fmtScore(n) { return Number.isInteger(n) ? String(n) : n.toFixed(1); }

function ring(frac) {
  const r = 34, c = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, frac));
  return raw(`<svg viewBox="0 0 80 80" width="88" height="88"><circle cx="40" cy="40" r="${r}" class="ring-bg"/><circle cx="40" cy="40" r="${r}" class="ring-fg" stroke-dasharray="${(c * f).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 40 40)"/><text x="40" y="45" text-anchor="middle" class="ring-t">${Math.round(f * 100)}%</text></svg>`);
}

function timeChart(t, times) {
  const n = times.length;
  const W = Math.max(320, n * 8), H = 120, pad = 22;
  const maxT = Math.max(60, ...times);
  const bw = (W - pad) / n;
  const nice = maxT <= 120 ? 60 : maxT <= 300 ? 120 : maxT <= 600 ? 300 : 600;
  let bars = '';
  times.forEach((s, i) => {
    const h = s ? Math.max(2, ((H - 18) * s) / maxT) : 0;
    const v = t.verdicts[i] || 'u';
    const cls = v === 'c' ? 'ok' : v === 'w' ? 'bad' : v === 'p' ? 'part' : 'u';
    bars += `<rect class="${cls}" x="${(pad + i * bw + bw * 0.15).toFixed(1)}" y="${(H - 14 - h).toFixed(1)}" width="${Math.max(1, bw * 0.7).toFixed(1)}" height="${h.toFixed(1)}"><title>Q${i + 1}: ${fmtSecShort(s)}</title></rect>`;
  });
  let grid = '';
  for (let v = nice; v <= maxT; v += nice) {
    const y = H - 14 - ((H - 18) * v) / maxT;
    grid += `<line x1="${pad}" x2="${W}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="gl"/><text x="0" y="${(y + 3).toFixed(1)}" class="ax">${v / 60}m</text>`;
  }
  const lbls = [0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i)
    .map((i, k, arr) => `<text x="${(pad + i * bw + bw / 2).toFixed(1)}" y="${H - 2}" text-anchor="${k === 0 && arr.length > 1 ? 'start' : k === arr.length - 1 && arr.length > 1 ? 'end' : 'middle'}" class="ax">Q${i + 1}</text>`).join('');
  return raw(`<div class="scroll-x"><svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Seconds spent on each question">${grid}<line x1="${pad}" x2="${W}" y1="${H - 14}" y2="${H - 14}" class="axl"/>${bars}${lbls}</svg></div>`);
}

// =====================================================================================
// Review
// =====================================================================================
export async function reviewView(view, [id, idx], ctx) {
  const t = store.getTest(id);
  if (!t) { go('tests', true); return; }
  const i = Math.max(0, Math.min(t.qs.length - 1, +idx || 0));
  view.innerHTML = html`<div class="page">${topbar('Review', { back: '#/result/' + id })}${loading()}</div>`.s;
  const [q] = await data.questionsByRef([t.qs[i]]);
  if (!ctx.isCurrent()) return;
  const r = t.qs[i];
  const a = t.ans[i];
  const time = t.times[i] || 0;
  const v = t.verdicts[i] || 'u';
  const total = t.qs.length;
  const m = q ? marksFor(q, a, t.scheme) : 0;
  view.innerHTML = html`<div class="page qpage">
    ${topbar(`Question ${i + 1} of ${total}`, { back: '#/result/' + id, sub: `${r.sn} · ${r.cn}` })}
    <article class="card qcard" data-q>
      ${q ? html`${metaLine(q)}
        <div class="review-meta">
          <span class="badge ${v === 'c' ? 'ok' : v === 'w' ? 'bad' : v === 'p' ? 'part' : ''}">${({ c: 'Correct', w: 'Incorrect', p: 'Partially correct', u: 'Not answered' })[v]}</span>
          <span>Marks ${m > 0 ? '+' + fmtScore(m) : fmtScore(m).replace('-', '−')}</span>
          <span>Time ${fmtSecShort(time)}</span>
          ${t.marked[i] ? html`<span>Marked for review</span>` : ''}
        </div>
        ${raw(questionHTML(q, { mode: 'review', answer: a }))}` : html`<p>This question could not be loaded.</p>`}
    </article>
    <nav class="qnav" aria-label="Question navigation">
      <a class="btn ghost ${i === 0 ? 'disabled' : ''}" ${i === 0 ? 'aria-disabled="true"' : html`href="#/review/${id}/${i - 1}"`}>${icon('left')}<span>Previous</span></a>
      <a class="btn ghost" href="#/result/${id}">${icon('grid')}<span class="only-d">All questions</span></a>
      <a class="btn primary ${i === total - 1 ? 'disabled' : ''}" ${i === total - 1 ? 'aria-disabled="true"' : html`href="#/review/${id}/${i + 1}"`}><span>Next</span>${icon('right')}</a>
    </nav>
  </div>`.s;
  onSwipe($('[data-q]', view), {
    left: () => { if (i < total - 1) go(`review/${id}/${i + 1}`, true); },
    right: () => { if (i > 0) go(`review/${id}/${i - 1}`, true); },
  });
}
