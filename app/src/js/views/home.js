// home.js — the student's home: greeting, target exam, daily goal, continue, recommended tests, weak chapters.
import * as data from '../data.js';
import * as store from '../store.js';
import { go } from '../nav.js';
import { html, raw, icon, $, $$, num, pct, fmtDur, fmtDate, plural, initials, countUp } from '../ui.js';
import { currentExam, loading, EXAM_ORDER } from './common.js';
import { practiceStats, acc, weakChapters } from '../stats.js';
import { ring, hbars } from '../charts.js';
import { seriesFor } from '../series.js';
import { testCard } from './tests.js';
import { resultsBySeries, startWeakDrill, fmtScore } from './testcore.js';

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export async function homeView(view, _args, ctx) {
  if (!store.hasProfile()) { go('welcome', true); return; }
  view.innerHTML = html`<div class="page home">${loading('Loading your home', 'home')}</div>`.s;
  const ix = await data.index();
  if (!ctx.isCurrent()) return;

  const render = () => {
    const p = store.getProfile();
    const exId = currentExam(ix) || ix.exams[0].id;
    const ex = ix.exams.find((e) => e.id === exId);
    const st = practiceStats(exId);
    const last = store.getLast();
    const active = store.getActiveTest();
    const streak = store.streak();
    const todayN = store.todayCount();
    const goal = store.getPref('goal') || 20;
    const exams = EXAM_ORDER.map((id) => ix.exams.find((e) => e.id === id)).filter(Boolean);
    let lastCh = null;
    if (last) {
      const e = ix.exams.find((x) => x.id === last.e);
      const s = e && e.subjects.find((x) => x.id === last.s);
      const c = s && s.chapters.find((x) => x.id === last.c);
      if (c) lastCh = { e, s, c };
    }
    const a = acc(st.total);
    const tests = store.tests().filter((t) => t.cfg.exam === exId);
    const weak = weakChapters(st, 5, 4);
    const first = (p.name || '').split(' ')[0];
    const left = Math.max(0, goal - todayN);
    const allAttempts = Object.keys(store.allAttempts()).length;
    const allTests = store.tests().length;
    const startHref = lastCh ? `#/pyq/${lastCh.e.id}/${lastCh.s.id}/${lastCh.c.id}/${last.i || 0}${last.id ? '?id=' + last.id : ''}` : `#/pyq/${exId}`;
    // first-run checklist: every tick comes from stored progress
    const steps = [
      [allAttempts > 0, 'Answer your first question', 'Open any chapter in PYQs and pick an option.', startHref, 'Open PYQs'],
      [todayN >= goal || Object.values(store.days()).some((n) => n >= goal), `Reach a daily goal of ${goal}`, 'The ring above fills as you answer.', startHref, 'Practise'],
      [allTests > 0, 'Take your first timed test', 'A chapter test is a short start.', `#/tests?exam=${exId}&tab=chapters`, 'Browse tests'],
    ];
    const showSteps = steps.some((x) => !x[0]) && allAttempts < 60;
    const nextStep = steps.find((x) => !x[0]);
    const recent = store.tests().slice(-3).reverse();

    view.innerHTML = html`<div class="page home">
      <header class="hello">
        <div class="hello-t">
          <p class="hello-d">${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>${greeting()}, ${first}</h1>
          <p class="hello-s">${[p.cls, p.batch].filter(Boolean).join(' · ')}</p>
        </div>
        <a class="avatar lg" href="#/profile" aria-label="Your profile">${initials(p.name)}</a>
      </header>

      <section class="target" aria-labelledby="h-target">
        <h2 id="h-target" class="sr-only">Target exam</h2>
        <div class="seg pills scroll-x" role="radiogroup" aria-label="Target exam">
          ${exams.map((e) => html`<button type="button" role="radio" class="pill ${e.id === exId ? 'on' : ''}" aria-checked="${String(e.id === exId)}" data-exam="${e.id}">${e.name}</button>`)}
        </div>
      </section>

      ${active ? html`<a class="card cta warn-edge" href="#/test">
          <span class="cta-ic">${icon('clock')}</span>
          <span class="cta-t"><b>Resume test</b><small>${active.title} · ${fmtDur(Math.max(0, (active.endsAt - Date.now()) / 1000))} left</small></span>
          <span class="btn primary sm">Resume</span>
        </a>` : ''}

      <div class="home-top">
        <section class="card goal-card" aria-labelledby="h-goal">
          ${ring(todayN / goal, { size: 104, thick: 10, big: `${num(todayN)}`, small: `of ${goal}`, label: `${todayN} of ${goal} questions today`, cls: todayN >= goal ? 'done' : '' })}
          <div class="gc-t">
            <h2 id="h-goal">Daily goal</h2>
            <p>${todayN >= goal ? 'Goal reached. Well done.' : todayN ? `${plural(left, 'question')} to go today.` : `Answer ${goal} questions today.`}</p>
            <p class="streak">${icon('streak')}<span><b>${plural(streak, 'day')}</b> streak</span></p>
            <a class="btn primary sm" href="${startHref}">${todayN >= goal ? 'Keep going' : 'Practise now'}</a>
          </div>
        </section>
        <section class="qstats" aria-label="Quick stats">
          <a class="qs" href="#/dash?exam=${exId}"><span class="qs-ic">${icon('checkCircle')}</span><b data-cu>${num(st.total.solved)}</b><small>solved in ${ex.name}</small></a>
          <a class="qs" href="#/dash?exam=${exId}"><span class="qs-ic">${icon('target')}</span><b data-cu>${a == null ? '—' : a + '%'}</b><small>accuracy</small></a>
          <a class="qs" href="#/tests?exam=${exId}"><span class="qs-ic">${icon('timer')}</span><b data-cu>${num(tests.length)}</b><small>${tests.length === 1 ? 'test' : 'tests'} taken</small></a>
          <a class="qs" href="#/bookmarks"><span class="qs-ic">${icon('bookmark')}</span><b>${num(Object.values(store.bookmarks()).filter((b) => b.e === exId).length)}</b><small>bookmarked</small></a>
        </section>
      </div>

      ${showSteps ? html`<section class="card start-card" aria-labelledby="h-start">
          <div class="h-row"><h2 id="h-start" class="h-card">Getting started</h2><span class="muted small">${steps.filter((x) => x[0]).length} of ${steps.length} done</span></div>
          <ol class="steps-l">${steps.map(([done, t, sub, href, cta]) => html`<li class="${done ? 'done' : ''} ${nextStep && nextStep[1] === t ? 'next' : ''}">
            <span class="sl-dot" aria-hidden="true">${done ? icon('check') : ''}</span>
            <span class="sl-t"><b>${t}</b>${done ? html`<span class="sr-only"> (done)</span>` : html`<small>${sub}</small>`}</span>
            ${!done && nextStep && nextStep[1] === t ? html`<a class="btn primary sm" href="${href}">${cta}</a>` : ''}
          </li>`)}</ol>
        </section>` : ''}

      ${lastCh ? html`<a class="card cta" href="#/pyq/${lastCh.e.id}/${lastCh.s.id}/${lastCh.c.id}/${last.i || 0}${last.id ? '?id=' + last.id : ''}">
          <span class="cta-ic">${icon('play')}</span>
          <span class="cta-t"><b>Continue practice</b><small>${lastCh.c.name} · ${lastCh.s.name} · ${lastCh.e.name} · Q${(last.i || 0) + 1}</small></span>
          ${icon('right')}
        </a>` : html`<a class="card cta" href="#/pyq/${exId}">
          <span class="cta-ic">${icon('book')}</span>
          <span class="cta-t"><b>Start with chapter-wise PYQs</b><small>${num(ex.n)} ${ex.name} questions · ${ex.subjects.map((s) => s.name).join(', ')}</small></span>
          ${icon('right')}
        </a>`}

      <section class="block" aria-labelledby="h-rec">
        <div class="h-row"><h2 id="h-rec" class="h-sec">Recommended tests</h2><a class="link-s" href="#/tests?exam=${exId}">All tests${icon('right')}</a></div>
        <div class="rec" data-rec>${loading('Finding tests')}</div>
      </section>

      ${recent.length ? html`<section class="block" aria-labelledby="h-recent">
        <div class="h-row"><h2 id="h-recent" class="h-sec">Recent tests</h2><a class="link-s" href="#/dash?exam=all">All results${icon('right')}</a></div>
        <div class="card list">${recent.map((t) => html`<a class="row-link" href="#/result/${t.id}">
          <span class="rl-t"><b>${t.title}</b><small>${fmtDate(t.submittedAt)} · ${t.attempted ? pct(t.correct, t.attempted) : 0}% accuracy</small></span>
          <span class="score-pill">${fmtScore(t.score)}<small>/${t.max}</small></span>${icon('right')}</a>`)}</div>
      </section>` : ''}

      <div class="home-cols">
        <section class="block" aria-labelledby="h-weak">
          <div class="h-row"><h2 id="h-weak" class="h-sec">Chapters to work on</h2><a class="link-s" href="#/dash?exam=${exId}">Analytics${icon('right')}</a></div>
          ${weak.length ? html`<div class="card list weak-list">${weak.map(({ k, t }) => {
            const [e, s, c] = k.split('/');
            const S = ex.subjects.find((x) => x.id === s);
            const C = S && S.chapters.find((x) => x.id === c);
            if (!C) return '';
            const v = acc(t);
            return html`<a class="row-link" href="#/pyq/${e}/${s}/${c}">
              <span class="rl-t"><b>${C.name}</b><small>${S.name} · ${num(t.correct)} of ${num(t.graded)} correct</small></span>
              <span class="acc-pill ${v < 50 ? 'bad' : v < 75 ? 'part' : 'ok'}">${v}%</span>${icon('right')}</a>`;
          })}
            <div class="list-foot"><button type="button" class="btn primary sm" data-drill>${icon('zap')}<span>Practise these</span></button><span class="muted small">A short timed drill from these chapters</span></div>
          </div>` : html`<div class="card"><div class="empty sm">${icon('target')}<p>Answer at least 5 questions in a chapter and the ones that need work will show here.</p></div></div>`}
        </section>
        <section class="block" aria-labelledby="h-subj">
          <h2 id="h-subj" class="h-sec">Subjects</h2>
          <div class="card pad">${hbars(ex.subjects.map((S) => {
            const t = st.bySubject[ex.id + '/' + S.id];
            const done = t ? t.solved : 0;
            return { label: S.name, v: S.n ? (done / S.n) * 100 : 0, sub: `${num(done)} of ${num(S.n)} attempted${acc(t) != null ? ` · ${acc(t)}% accuracy` : ''}`, cls: 'pri', href: `#/pyq/${ex.id}?s=${S.id}` };
          }))}</div>
        </section>
      </div>
    </div>`.s;

    for (const b of $$('[data-exam]', view)) b.onclick = () => { store.setPref('exam', b.dataset.exam); render(); countUp(view); };
    const drill = $('[data-drill]', view);
    if (drill) drill.onclick = async () => {
      drill.disabled = true;
      try { await startWeakDrill(ex, weak.map((w) => w.k.split('/').slice(1).join('/'))); }
      finally { if (drill.isConnected) drill.disabled = false; }
    };

    // recommended tests: next unattempted mock, a test on the weakest (or last) chapter, latest year set
    const recEl = $('[data-rec]', view);
    seriesFor(ex).then((S) => {
      if (!ctx.isCurrent() || !recEl.isConnected) return;
      const done = resultsBySeries();
      const picks = [];
      const mock = S.mocks.find((m) => !done.has(m.id)) || S.mocks[0];
      if (mock) picks.push(mock);
      const chapIds = [...weak.map((w) => w.k.split('/').slice(1).join('/')), lastCh && lastCh.e.id === ex.id ? `${lastCh.s.id}/${lastCh.c.id}` : null].filter(Boolean);
      const allCh = S.chapters.flatMap((g) => g.tests);
      let ch = null;
      for (const k of chapIds) { ch = allCh.find((t) => `${t.subject}/${t.chapter}` === k && !done.has(t.id)); if (ch) break; }
      if (!ch) ch = allCh.find((t) => !done.has(t.id));
      if (ch) picks.push(ch);
      const yr = S.years.flatMap((y) => y.tests).find((t) => !done.has(t.id));
      if (yr) picks.push(yr);
      recEl.innerHTML = picks.length ? html`<div class="rec-row scroll-x">${picks.map((t) => testCard(t, done.get(t.id), { compact: true }))}</div>`.s
        : html`<div class="card"><div class="empty sm"><p>No timed tests are available for ${ex.name} yet. Practise in PYQs instead.</p></div></div>`.s;
    }).catch(() => {
      if (recEl.isConnected) recEl.innerHTML = html`<div class="card"><div class="empty sm"><p>Tests load when you are online.</p></div></div>`.s;
    });
  };
  render();
}
