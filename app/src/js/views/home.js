import * as data from '../data.js';
import * as store from '../store.js';
import { html, icon, $, $$, num, fmtDur, plural } from '../ui.js';
import { examPicker, currentExam, loading, statTile } from './common.js';
import { practiceStats, acc } from '../stats.js';
import { PRESETS } from './presets.js';

export async function homeView(view, _args, ctx) {
  view.innerHTML = html`<div class="page">${loading()}</div>`.s;
  const ix = await data.index();
  if (!ctx.isCurrent()) return;
  const render = () => {
    const exId = currentExam(ix);
    const ex = ix.exams.find((e) => e.id === exId);
    const st = practiceStats(exId);
    const last = store.getLast();
    const active = store.getActiveTest();
    const streak = store.streak();
    const todayN = store.todayCount();
    let lastCh = null;
    if (last) {
      const e = ix.exams.find((x) => x.id === last.e);
      const s = e && e.subjects.find((x) => x.id === last.s);
      const c = s && s.chapters.find((x) => x.id === last.c);
      if (c) lastCh = { e, s, c };
    }
    const presets = ex ? PRESETS.filter((p) => (p.exam === ex.id || p.exam === '*') && !p.hidden) : [];
    const a = acc(st.total);

    view.innerHTML = html`<div class="page home">
      <header class="home-head">
        <a class="brand-m" href="#/" aria-label="Nucleus Classes home">
          <img src="icons/mark-96.png" alt="" width="36" height="36">
          <span><b>Nucleus Classes</b><small>PYQ Practice</small></span>
        </a>
        <a class="iconbtn only-m" href="#/settings" aria-label="Settings">${icon('gear')}</a>
      </header>

      <section class="block" aria-labelledby="h-exam">
        <h1 id="h-exam" class="h-sec">Your exam</h1>
        ${examPicker(ix, exId)}
        ${ex ? html`<p class="muted small">${num(ex.n)} questions from previous years · ${num(ex.k)} with verified answer keys</p>`
             : html`<p class="muted small">Choose the exam you are preparing for. You can switch any time.</p>`}
      </section>

      ${active ? html`<a class="card cta warn-edge" href="#/test">
          <span class="cta-ic">${icon('clock')}</span>
          <span class="cta-t"><b>Resume test</b><small>${active.title} · ${fmtDur(Math.max(0, (active.endsAt - Date.now()) / 1000))} left</small></span>
          ${icon('right')}
        </a>` : ''}

      <section class="tiles" aria-label="Today">
        ${statTile('Streak', html`${num(streak)}<small> ${streak === 1 ? 'day' : 'days'}</small>`, streak ? 'Keep it going' : 'Practise today to start one')}
        ${statTile('Today', num(todayN), plural(todayN, 'question') + ' answered')}
        ${statTile('Solved', num(st.total.solved), ex ? `in ${ex.name}` : 'all exams')}
        ${statTile('Accuracy', a == null ? '—' : a + '%', st.total.graded ? `${num(st.total.correct)} of ${num(st.total.graded)} first tries` : 'No graded answers yet')}
      </section>

      ${lastCh ? html`<a class="card cta" href="#/pyq/${lastCh.e.id}/${lastCh.s.id}/${lastCh.c.id}/${last.i || 0}${last.id ? '?id=' + last.id : ''}">
          <span class="cta-ic">${icon('book')}</span>
          <span class="cta-t"><b>Continue where you left off</b><small>${lastCh.c.name} · ${lastCh.s.name} · ${lastCh.e.name} · Q${(last.i || 0) + 1}</small></span>
          ${icon('right')}
        </a>` : ''}

      ${ex ? html`<section class="block" aria-labelledby="h-start">
        <h2 id="h-start" class="h-sec">Start practising</h2>
        <div class="list card">
          <a class="row-link" href="#/pyq/${ex.id}">
            <span class="rl-ic">${icon('book')}</span>
            <span class="rl-t"><b>Browse ${ex.name} PYQs by chapter</b><small>${ex.subjects.map((s) => s.name).join(', ')}</small></span>
            ${icon('right')}
          </a>
          ${presets.map((p) => html`<a class="row-link" href="#/tests?preset=${p.id}&exam=${ex.id}">
            <span class="rl-ic">${icon(p.icon || 'timer')}</span>
            <span class="rl-t"><b>${p.name}</b><small>${p.desc(ex)}</small></span>
            ${icon('right')}
          </a>`)}
          <a class="row-link" href="#/bookmarks">
            <span class="rl-ic">${icon('bookmark')}</span>
            <span class="rl-t"><b>Bookmarked questions</b><small>${plural(Object.keys(store.bookmarks()).length, 'question')} saved</small></span>
            ${icon('right')}
          </a>
        </div>
      </section>` : ''}
    </div>`.s;

    for (const b of $$('[data-exam]', view)) {
      b.onclick = () => { store.setPref('exam', b.dataset.exam); render(); };
    }
  };
  render();
}
