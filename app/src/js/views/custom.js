import * as data from '../data.js';
import * as store from '../store.js';
import { go } from '../nav.js';
import { html, icon, $, $$, num, pct, fmtDur, fmtDateTime, plural, dialog, shuffle } from '../ui.js';
import { topbar, examPicker, currentExam, loading } from './common.js';
import { presetById, presetsFor } from './presets.js';
import { SCHEMES } from '../grade.js';
import { createActiveTest, fmtScore } from './testcore.js';

// Custom test builder + full test history.
export async function customTestView(view, _args, ctx) {
  view.innerHTML = html`<div class="page">${topbar('Create a test', { back: '#/tests' })}${loading()}</div>`.s;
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
      ${topbar('Create a test', { back: '#/tests', sub: 'Choose chapters, years, length and time' })}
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
            ${ps.map((p) => html`<button type="button" role="radio" aria-checked="${String(p.id === B.preset.id)}" class="preset ${p.id === B.preset.id ? 'on' : ''}" data-preset="${p.id}">
              <b>${p.name}</b><small>${p.desc(ex)}</small></button>`)}
          </div>
        </div>

        <div class="field"><span class="lbl" id="l-sub">Subjects</span>
          <div class="chips" role="group" aria-labelledby="l-sub">
            ${ex.subjects.map((s) => html`<button type="button" class="chip ${B.subjects.has(s.id) ? 'on' : ''}" aria-pressed="${String(B.subjects.has(s.id))}" data-subj="${s.id}" ${s.k ? '' : 'disabled'}>${s.name}</button>`)}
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
            <span class="score-pill">${fmtScore(t.score)}<small>/${t.max}</small></span>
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
    const ex = B.exam;
    const picked = selectQuestions(matching(), ex, B);
    const sOrder = ex.subjects.map((s) => s.id);
    picked.sort((a, b) => sOrder.indexOf(ex.subjects[a[1]].id) - sOrder.indexOf(ex.subjects[b[1]].id));
    const p = B.preset;
    const isFullPreset = p.quotas && picked.length === p.n;
    const title = isFullPreset ? p.name : p.id === 'chapter-quiz' && chosenNames().length === 1 ? `Quiz: ${chosenNames()[0]}` : `${ex.name} ${p.id === 'chapter-quiz' ? 'chapter quiz' : 'practice test'}`;
    await createActiveTest(ex, picked, { title, minutes: B.minutes, cfg: { preset: p.id, years: [B.y0, B.y1] } });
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

