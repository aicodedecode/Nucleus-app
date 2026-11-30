// runner.js — the exam-style test runner (timer, sections, palette, mark for review, auto-submit, resume).
import * as data from '../data.js';
import * as store from '../store.js';
import { go } from '../nav.js';
import { html, raw, icon, $, $$, fmtDur, plural, toast, dialog, confirmDialog, fitMath, onSwipe, initials, slideIn, haptic, shortcutsDialog, SHORTCUTS } from '../ui.js';
import { loading } from './common.js';
import { verdict, marksFor, maxMarks, normalizeAnswer, isGradable } from '../grade.js';
import { questionHTML, bindQuestion } from '../qview.js';
import { kindOf, kindLabel } from '../kinds.js';

// =====================================================================================
// Runner
// =====================================================================================
export async function runnerView(view, _args, ctx) {
  let t = store.getActiveTest();
  if (!t) {
    view.innerHTML = html`<div class="page"><div class="empty">${icon('timer')}<h1>No test in progress</h1><p>Pick a test to start one. Finished tests are under Analytics and on each test card.</p><div class="row gap wrap center-row"><a class="btn primary" href="#/tests">Go to tests</a><a class="btn ghost" href="#/">Home</a></div></div></div>`.s;
    return;
  }
  document.body.classList.add('focus');
  let tick = null;
  let lastTick = Date.now();
  let saveCounter = 0;
  let submitted = false;
  view.innerHTML = html`<div class="page">${loading('Preparing your test', 'question')}<p class="muted small center" data-prog></p></div>`.s;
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
  const prof = store.getProfile();
  view.innerHTML = html`<div class="runner">
    <header class="run-top">
      <button type="button" class="iconbtn" data-exit aria-label="Leave test">${icon('x')}</button>
      <img class="run-logo only-d" src="icons/mark-96.png" alt="" width="32" height="32">
      <div class="run-title"><b>${t.title}</b><small>${plural(total, 'question')} · ${t.cfg.minutes} min</small></div>
      <div class="timer" role="timer" aria-live="off"><span class="timer-l">Time left</span><span data-timer>--:--</span></div>
      <button type="button" class="iconbtn only-m" data-palette aria-label="Question palette">${icon('grid')}</button>
      <button type="button" class="btn primary sm" data-submit>Submit</button>
    </header>
    ${subjects.length > 1 ? html`<nav class="run-subj scroll-x" aria-label="Sections">${subjects.map((s) => html`<button type="button" class="tabchip" data-jump="${s.first}" data-sid="${s.id}">${s.name}<small data-sc="${s.id}"></small></button>`)}</nav>` : ''}
    <div class="run-body">
      <article class="run-q card" data-q aria-live="polite"></article>
      <aside class="run-pal only-d" aria-label="Question palette">
        <div class="rp-user"><span class="avatar sm" aria-hidden="true">${initials(prof && prof.name)}</span><span><b>${prof && prof.name ? prof.name : 'Student'}</b><small>${prof && prof.roll ? 'Roll ' + prof.roll : 'Nucleus Classes'}</small></span></div>
        <div data-pal-d></div>
        <p class="rp-keys"><button type="button" class="linkbtn" data-keys>${icon('keyboard')}<span>Keyboard shortcuts</span><kbd>?</kbd></button></p>
      </aside>
    </div>
    <footer class="run-foot">
      <div class="rf-in">
        <button type="button" class="btn ghost" data-mark aria-label="Mark for review and go to next">${icon('flag')}<span>Mark for review<span class="only-d"> &amp; next</span></span></button>
        <button type="button" class="btn ghost" data-clear aria-label="Clear response">${icon('eraser')}<span>Clear<span class="only-d"> response</span></span></button>
        <span class="sp"></span>
        <button type="button" class="btn ghost" data-prev aria-label="Previous question">${icon('left')}<span class="only-d">Previous</span></button>
        <button type="button" class="btn primary" data-next><span>Save &amp; next</span>${icon('right')}</button>
      </div>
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
        <div class="pal-grid">${t.qs.map((r, i) => (g.id && r.s !== g.id ? '' : html`<button type="button" class="pq ${stateOf(i)} ${i === t.cur ? 'cur' : ''}" data-go="${i}" aria-label="Question ${i + 1}, ${({ a: 'answered', v: 'not answered', u: 'not visited', m: 'marked for review', am: 'answered and marked' })[stateOf(i)]}" ${i === t.cur ? raw('aria-current="true"') : ''}>${i + 1}</button>`))}</div>`)}
    </div>`;
  }

  function renderPalette() {
    const d = $('[data-pal-d]', view);
    if (d) d.innerHTML = paletteHTML().s;
    for (const b of $$('[data-sid]', view)) {
      const s = subjects.find((x) => x.id === b.dataset.sid);
      const on = t.qs[t.cur] && t.qs[t.cur].s === s.id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-current', on ? 'true' : 'false');
      let n = 0, a = 0;
      t.qs.forEach((r, i) => { if (r.s === s.id) { n++; if (t.ans[i] != null && t.ans[i] !== '') a++; } });
      const sc = $('[data-sc]', b);
      if (sc) sc.textContent = `${a}/${n}`;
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
        <span class="mk-pill" title="Marks for correct / wrong">${mk}</span>
      </div>
      <div class="qmeta"><span class="chip-s">${r.sn}</span><span class="chip-s ghost">${kindLabel(kindOf(q))}</span>${q.yl ? html`<span class="qsrc">${q.yl}</span>` : ''}</div>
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
    const dir = i > t.cur ? 'next' : i < t.cur ? 'prev' : null;
    t.cur = i;
    renderQ();
    if (dir) slideIn(qEl, dir);
    qEl.scrollIntoView({ block: 'start' });
    window.scrollTo(0, 0);
  }

  bindQuestion(qEl, curQ, {
    select(letter) {
      haptic('tap');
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
  $('[data-clear]', view).onclick = () => {
    const i = t.cur, prev = t.ans[i];
    if (prev == null || prev === '') return;
    delete t.ans[i];
    renderQ();
    toast(`Answer cleared for Q${i + 1}`, { action: { label: 'Undo', fn: () => { if (submitted) return; t.ans[i] = prev; if (t.cur === i) renderQ(); else { renderPalette(); persist(); } } } });
  };
  $('[data-submit]', view).onclick = () => confirmSubmit();
  const kb = $('[data-keys]', view);
  if (kb) kb.onclick = () => shortcutsDialog(SHORTCUTS.runner);
  $('[data-exit]', view).onclick = () => { leaveDialog().then((ok) => { if (ok) { leaving = true; ctx.setGuard(null); go('tests'); } }); };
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
    if (submitted || e.target.closest('input, textarea, select, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    if (k === 'ArrowRight') goTo(t.cur + 1);
    else if (k === 'ArrowLeft') goTo(t.cur - 1);
    else if (k === 'M') $('[data-mark]', view).click();
    else if (/^[A-D1-4]$/.test(k)) {
      const L = /[1-4]/.test(k) ? 'ABCD'[+k - 1] : k;
      const btn = $(`[data-opt="${L}"]`, qEl);
      if (btn) { e.preventDefault(); btn.click(); }
    }
  };
  addEventListener('keydown', onKey);
  document.body.dataset.keys = 'runner';
  // Leaving the runner (browser back, a link) asks first. The timer keeps running either way.
  let leaving = false;
  function leaveDialog() {
    return confirmDialog('Leave this test?', html`<p>Your answers are saved and the timer keeps running. You can resume from Home or Tests before time runs out.</p>`, 'Leave test', false, { cancelLabel: 'Stay in test', key: 'leave-test' });
  }
  ctx.setGuard(async () => (submitted || leaving ? true : leaveDialog()));

  async function confirmSubmit() {
    if (submitted) return;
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
    </ul><p class="muted small">You cannot change answers after submitting.</p>`, 'Submit', false, { key: 'submit-test' });
    if (ok) submit(false);
  }

  function updateTimer() {
    const now = Date.now();
    const left = (t.endsAt - now) / 1000;
    const el = $('[data-timer]', view);
    if (el) {
      el.textContent = fmtDur(left);
      el.parentElement.classList.toggle('low', left <= 300);
      el.parentElement.classList.toggle('crit', left <= 60);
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
      store.recordAttempt(store.gid(r.e, r.id), { e: r.e, s: r.s, c: r.c, t: r.t, d: res.times[i] || null }, v === 'c' ? 'c' : v === 'p' ? 'p' : 'w', a);
    });
    store.addTestResult(res);
    store.clearActiveTest();
    await store.flush();
    ctx.setGuard(null);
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
    delete document.body.dataset.keys;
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

