// dashboard.js — performance analytics.
import * as data from '../data.js';
import * as store from '../store.js';
import { html, icon, $, $$, num, pct, plural, fmtDate, fmtSecShort, countUp } from '../ui.js';
import { topbar, currentExam, loading, statTile } from './common.js';
import { practiceStats, acc } from '../stats.js';
import { donut, lineChart, hbars, vbars, heatmap, chartW, ring } from '../charts.js';
import { fmtScore, startWeakDrill } from './testcore.js';
import { weakChapters } from '../stats.js';

export function downloadJSON() {
  const blob = new Blob([store.exportData()], { type: 'application/json' });
  save(blob, `nucleus-progress-${store.today()}.json`);
}
export function downloadCSV(ix) {
  const st = practiceStats(null);
  const rows = [['Exam', 'Subject', 'Chapter', 'Questions in chapter', 'Attempted', 'Auto-checked', 'Correct (first try)', 'Accuracy %']];
  for (const E of ix.exams) for (const S of E.subjects) for (const C of S.chapters) {
    const t = st.byChapter[`${E.id}/${S.id}/${C.id}`];
    if (!t) continue;
    rows.push([E.name, S.name, C.name, C.n, t.solved, t.graded, t.correct, acc(t) ?? '']);
  }
  const csv = rows.map((r) => r.map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\n');
  save(new Blob(['\ufeff' + csv], { type: 'text/csv' }), `nucleus-chapter-report-${store.today()}.csv`);
}
function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

function bestStreak(days) {
  const keys = Object.keys(days).filter((k) => days[k] > 0).sort();
  let best = 0, run = 0, prev = null;
  for (const k of keys) {
    const d = new Date(k + 'T12:00:00');
    if (prev && Math.round((d - prev) / 86400000) === 1) run++;
    else run = 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

const BUCKETS = [[0, 30, '<30s'], [30, 60, '30–60s'], [60, 120, '1–2m'], [120, 180, '2–3m'], [180, 300, '3–5m'], [300, Infinity, '5m+']];

export async function dashboardView(view, _a, ctx) {
  view.innerHTML = html`<div class="page dash">${topbar('Analytics')}${loading('Loading analytics', 'tiles')}</div>`.s;
  const ix = await data.index();
  if (!ctx.isCurrent()) return;
  let scope = ctx.query.get('exam') || currentExam(ix) || 'all';

  const render = () => {
    const exId = scope === 'all' ? null : scope;
    const ex = exId && ix.exams.find((e) => e.id === exId);
    const st = practiceStats(exId);
    const tests = store.tests().filter((t) => !exId || t.cfg.exam === exId);
    const a = acc(st.total);
    const all = Object.values(store.allAttempts()).filter((x) => !exId || x.e === exId);
    const cnt = { c: 0, w: 0, p: 0, g: 0, m: 0, u: 0 };
    for (const x of all) { const r = x.r; if (cnt[r] != null) cnt[r]++; else cnt.u++; }
    const durs = all.map((x) => x.d).filter((d) => d != null && d > 0);
    const avgD = durs.length ? durs.reduce((s, d) => s + d, 0) / durs.length : null;
    const weeks = innerWidth >= 960 ? 34 : innerWidth >= 600 ? 26 : 18;
    const hm = heatmap(store.days(), store.today, { weeks });
    const best = bestStreak(store.days());

    const nameOf = (k) => {
      const [e, s, c] = k.split('/');
      const E = ix.exams.find((x) => x.id === e);
      const S = E && E.subjects.find((x) => x.id === s);
      const C = S && c && S.chapters.find((x) => x.id === c);
      return { E, S, C };
    };

    // subjects in scope
    const subjRows = [];
    for (const E of ix.exams) {
      if (exId && E.id !== exId) continue;
      for (const S of E.subjects) {
        const t = st.bySubject[E.id + '/' + S.id];
        if (!t && exId == null) continue;
        subjRows.push({ label: exId ? S.name : `${S.name} · ${E.name}`, v: acc(t), sub: t && t.graded ? `${num(t.correct)} of ${num(t.graded)} correct · ${num(t.solved)} of ${num(S.n)} attempted` : 'No auto-checked answers yet', cls: acc(t) == null ? '' : acc(t) >= 75 ? 'ok' : acc(t) >= 50 ? 'part' : 'bad', href: `#/pyq/${E.id}?s=${S.id}` });
      }
    }

    // chapter strength matrix
    const chapters = Object.entries(st.byChapter).filter(([, t]) => t.graded >= 5).map(([k, t]) => ({ k, t, a: acc(t), ...nameOf(k) })).filter((x) => x.C);
    const strong = chapters.filter((c) => c.a >= 75).sort((x, y) => y.a - x.a);
    const avg = chapters.filter((c) => c.a >= 50 && c.a < 75).sort((x, y) => y.a - x.a);
    const weak = chapters.filter((c) => c.a < 50).sort((x, y) => x.a - y.a);
    const chip = (c) => html`<a class="sm-chip" href="#/pyq/${c.E.id}/${c.S.id}/${c.C.id}"><span>${c.C.name}</span><b>${c.a}%</b></a>`;

    // time distribution
    const hist = BUCKETS.map(([lo, hi, label]) => ({ label, v: durs.filter((d) => d >= lo && d < hi).length, cls: 'pri' }));

    const trendTests = tests.slice(-20);
    const goal = store.getPref('goal') || 20;
    const todayN = store.todayCount();
    const streakN = store.streak();
    const isNew = all.length === 0 && tests.length === 0;
    // weak chapters: only within one exam, so a drill can be built from them
    const drillEx = ex || null;
    const weakList = drillEx ? weakChapters(st, 5, 4).map(({ k, t }) => ({ k, t, a: acc(t), ...nameOf(k) })).filter((x) => x.C) : weak.slice(0, 4);
    view.innerHTML = html`<div class="page dash">
      ${topbar('Analytics', { sub: ex ? ex.full : 'All exams', actions: html`<button type="button" class="btn ghost sm" data-export>${icon('download')}<span>Export</span></button>`.s })}
      <div class="seg pills scroll-x" role="radiogroup" aria-label="Show performance for">
        <button type="button" role="radio" class="pill ${scope === 'all' ? 'on' : ''}" aria-checked="${String(scope === 'all')}" data-scope="all">All exams</button>
        ${ix.exams.map((e) => html`<button type="button" role="radio" class="pill ${scope === e.id ? 'on' : ''}" aria-checked="${String(scope === e.id)}" data-scope="${e.id}">${e.name}</button>`)}
      </div>

      <section class="card today mt" aria-labelledby="h-today">
        ${ring(todayN / goal, { size: 88, thick: 9, big: num(todayN), small: `of ${goal}`, label: `${todayN} of ${goal} questions today`, cls: todayN >= goal ? 'done' : '' })}
        <div class="today-t">
          <h2 id="h-today" class="h-card">Today</h2>
          <p>${todayN >= goal ? 'Daily goal reached.' : `${plural(Math.max(0, goal - todayN), 'question')} to reach your daily goal.`}</p>
        </div>
        <div class="today-s">
          <span class="ts-ic">${icon('streak')}</span>
          <span><b data-cu>${num(streakN)}</b><small>day streak</small></span>
          <span class="muted small">Best ${plural(best, 'day')}</span>
        </div>
      </section>

      ${isNew ? html`<section class="card first-run mt" aria-labelledby="h-first">
        <span class="fr-ic">${icon('chart')}</span>
        <h2 id="h-first">Your analytics start with your first answer</h2>
        <p>Every number here comes from questions you answer and tests you take on this device. Nothing is filled in for you.</p>
        <ol class="fr-steps">
          <li><b>Answer 5 or more questions in one chapter.</b> Accuracy, time per question and chapter strength appear.</li>
          <li><b>Take a timed test.</b> Your score trend and recent results appear.</li>
        </ol>
        <div class="row gap wrap"><a class="btn primary" href="#/pyq">${icon('book')}<span>Start with PYQs</span></a><a class="btn ghost" href="#/tests?tab=chapters">Browse tests</a></div>
      </section>` : ''}

      <section class="tiles six mt" aria-label="Summary">
        ${statTile('Questions solved', num(st.total.solved), ex ? `of ${num(ex.n)} in ${ex.name}` : 'across all exams')}
        ${statTile('Accuracy', a == null ? '—' : a + '%', st.total.graded ? `${num(st.total.correct)} of ${num(st.total.graded)} first tries` : 'Answer a few questions')}
        ${statTile('Current streak', html`${num(store.streak())}<small> ${store.streak() === 1 ? 'day' : 'days'}</small>`, `best ${plural(best, 'day')}`)}
        ${statTile('Tests taken', num(tests.length), tests.length ? `avg ${Math.round(tests.reduce((s, t) => s + (t.max ? Math.max(0, t.score) / t.max : 0), 0) / tests.length * 100)}% score` : 'None yet')}
        ${statTile('Avg time / question', avgD == null ? '—' : fmtSecShort(avgD), durs.length ? `over ${plural(durs.length, 'timed answer')}` : 'Timed from your next answers')}
        ${statTile('Bookmarked', num(Object.values(store.bookmarks()).filter((b) => !exId || b.e === exId).length), html`<a href="#/bookmarks">Open bookmarks</a>`)}
      </section>

      ${isNew ? '' : html`
      ${weakList.length ? html`<section class="card pad mt weak-card" aria-labelledby="h-wk">
        <div class="h-row"><h2 id="h-wk" class="h-card">Weakest chapters</h2>${drillEx ? html`<button type="button" class="btn primary sm" data-drill>${icon('zap')}<span>Practise these</span></button>` : html`<span class="muted small">Pick one exam to practise these</span>`}</div>
        <ul class="wk-list">${weakList.map((c) => html`<li><a href="#/pyq/${c.E.id}/${c.S.id}/${c.C.id}"><span class="wk-t"><b>${c.C.name}</b><small>${c.S.name}${drillEx ? '' : ' · ' + c.E.name} · ${num(c.t.correct)} of ${num(c.t.graded)} correct</small></span><span class="acc-pill ${c.a < 50 ? 'bad' : c.a < 75 ? 'part' : 'ok'}">${c.a}%</span></a></li>`)}</ul>
      </section>` : ''}
      <div class="dgrid">
        <section class="card pad" aria-labelledby="h-dn">
          <h2 id="h-dn" class="h-card">Attempted questions</h2>
          ${all.length ? html`<div class="donut-row">
            ${donut([
              { v: cnt.c + cnt.g, cls: 'ok', label: 'Correct' },
              { v: cnt.p, cls: 'part', label: 'Partially correct' },
              { v: cnt.w + cnt.m, cls: 'bad', label: 'Incorrect' },
            ], { center: { big: num(all.length), small: 'attempted' }, label: 'Attempted questions by result' })}
            <ul class="legend stack-l">
              <li><span class="pk ok"></span>Correct<b>${num(cnt.c + cnt.g)}</b></li>
              ${cnt.p ? html`<li><span class="pk part"></span>Partially correct<b>${num(cnt.p)}</b></li>` : ''}
              <li><span class="pk bad"></span>Incorrect<b>${num(cnt.w + cnt.m)}</b></li>
              ${cnt.g + cnt.m ? html`<li class="muted small">Includes ${plural(cnt.g + cnt.m, 'self-marked written answer')}</li>` : ''}
            </ul></div>` : html`<div class="empty sm"><p>No answers yet. Start with a chapter in PYQs.</p><a class="btn ghost" href="#/pyq">Practise PYQs</a></div>`}
        </section>
        <section class="card pad" aria-labelledby="h-tr">
          <h2 id="h-tr" class="h-card">Test score trend</h2>
          ${trendTests.length ? html`${lineChart([
              { pts: trendTests.map((t) => (t.max ? Math.max(0, (t.score / t.max) * 100) : 0)), cls: 's1', label: 'Score', area: true },
              { pts: trendTests.map((t) => (t.attempted ? (t.correct / t.attempted) * 100 : 0)), cls: 's2', label: 'Accuracy' },
            ], { W: chartW(true), xLabels: trendTests.map((t, i) => String(tests.length - trendTests.length + i + 1)), tipPrefix: 'Test ', label: `Score and accuracy across your last ${trendTests.length} tests` })}
            <ul class="legend inline"><li><span class="pk ln1"></span>Score %</li><li><span class="pk ln2"></span>Accuracy %</li><li class="muted">Test number, oldest first</li></ul>`
          : html`<div class="empty sm"><p>Take a test to see your score trend.</p><a class="btn ghost" href="#/tests">Browse tests</a></div>`}
        </section>
      </div>

      <section class="card pad mt" aria-labelledby="h-hm">
        <div class="h-row"><h2 id="h-hm" class="h-card">Questions per day</h2><span class="muted small">${num(hm.total)} in ${weeks} weeks · ${plural(hm.active, 'active day')}</span></div>
        ${hm.svg}
        <div class="hm-legend" aria-hidden="true"><span class="muted small">Less</span>${[0, 1, 2, 3, 4].map((l) => html`<span class="hm-k l${l}"></span>`)}<span class="muted small">More</span></div>
      </section>

      <div class="dgrid">
        <section class="card pad" aria-labelledby="h-sa">
          <h2 id="h-sa" class="h-card">Accuracy by subject</h2>
          ${hbars(subjRows, { empty: 'Answer questions to see subject accuracy.' })}
        </section>
        <section class="card pad" aria-labelledby="h-td">
          <h2 id="h-td" class="h-card">Time per question</h2>
          ${durs.length ? html`${vbars(hist, { W: chartW(true), H: 190, label: 'How long you take per question', unit: ' answers' })}<p class="muted small">Number of answers by time taken. Includes practice and tests.</p>`
            : html`<div class="empty sm"><p>Timing starts with your next answers.</p></div>`}
        </section>
      </div>

      <section class="card pad mt" aria-labelledby="h-sm">
        <h2 id="h-sm" class="h-card">Chapter strength</h2>
        ${chapters.length ? html`<div class="smatrix">
          <div class="sm-col ok"><h3>Strong <span>${strong.length}</span></h3><small>75% or more</small><div class="sm-list">${strong.length ? strong.map(chip) : html`<p class="muted small">None yet</p>`}</div></div>
          <div class="sm-col part"><h3>Average <span>${avg.length}</span></h3><small>50–74%</small><div class="sm-list">${avg.length ? avg.map(chip) : html`<p class="muted small">None yet</p>`}</div></div>
          <div class="sm-col bad"><h3>Weak <span>${weak.length}</span></h3><small>below 50%</small><div class="sm-list">${weak.length ? weak.map(chip) : html`<p class="muted small">None</p>`}</div></div>
        </div>` : html`<p class="muted small">A chapter is rated once you have at least 5 auto-checked answers in it.</p>`}
      </section>

      `}
      <section class="block" id="recent" aria-labelledby="h-rt"><h2 class="h-sec" id="h-rt">Recent tests</h2>
        ${tests.length ? html`<div class="card list">${tests.slice().reverse().slice(0, 8).map((t) => html`<a class="row-link" href="#/result/${t.id}">
          <span class="rl-t"><b>${t.title}</b><small>${fmtDate(t.submittedAt)} · ${plural(t.qs.length, 'question')} · ${t.attempted ? pct(t.correct, t.attempted) : 0}% accuracy</small></span>
          <span class="score-pill">${fmtScore(t.score)}<small>/${t.max}</small></span>${icon('right')}</a>`)}</div>`
        : html`<div class="card"><div class="empty sm"><p>No tests yet.</p><a class="btn ghost" href="#/tests">Browse tests</a></div></div>`}
      </section>
    </div>`.s;
    $$('[data-scope]', view).forEach((b) => (b.onclick = () => { scope = b.dataset.scope; render(); countUp(view); }));
    const drill = $('[data-drill]', view);
    if (drill) drill.onclick = async () => {
      drill.disabled = true;
      try { await startWeakDrill(drillEx, weakList.map((w) => w.k.split('/').slice(1).join('/'))); }
      finally { if (drill.isConnected) drill.disabled = false; }
    };
    $('[data-export]', view).onclick = () => downloadJSON();
  };
  render();
}
