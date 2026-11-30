import * as data from '../data.js';
import * as store from '../store.js';
import { html, raw, icon, $$, num, pct, plural, fmtDate, esc } from '../ui.js';
import { topbar, currentExam, loading, statTile, progressBar } from './common.js';
import { practiceStats, acc, weakChapters } from '../stats.js';

export async function dashboardView(view, _a, ctx) {
  view.innerHTML = html`<div class="page">${topbar('Progress')}${loading()}</div>`.s;
  const ix = await data.index();
  if (!ctx.isCurrent()) return;
  let scope = ctx.query.get('exam') || currentExam(ix) || 'all';

  const render = () => {
    const desk = innerWidth >= 960;
    const pad = desk ? 80 : 32;
    const chartW = Math.max(280, Math.min(view.clientWidth || innerWidth, 760) - pad - 34);
    const exId = scope === 'all' ? null : scope;
    const ex = exId && ix.exams.find((e) => e.id === exId);
    const st = practiceStats(exId);
    const tests = store.tests().filter((t) => !exId || t.cfg.exam === exId);
    const a = acc(st.total);
    const weak = weakChapters(st, 5, 6);
    const bms = Object.values(store.bookmarks()).filter((b) => !exId || b.e === exId).length;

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
        subjRows.push({ E, S, t: t || { solved: 0, graded: 0, correct: 0 } });
      }
    }

    view.innerHTML = html`<div class="page">
      ${topbar('Progress', { actions: html`<a class="iconbtn" href="#/settings" aria-label="Settings">${icon('gear')}</a>`.s })}
      <div class="seg wrapx" role="radiogroup" aria-label="Show progress for">
        <button type="button" role="radio" class="seg-b ${scope === 'all' ? 'on' : ''}" aria-checked="${scope === 'all'}" data-scope="all">All exams</button>
        ${ix.exams.map((e) => html`<button type="button" role="radio" class="seg-b ${scope === e.id ? 'on' : ''}" aria-checked="${scope === e.id}" data-scope="${e.id}">${e.name}</button>`)}
      </div>

      <section class="tiles mt" aria-label="Summary">
        ${statTile('Questions solved', num(st.total.solved), ex ? `of ${num(ex.n)} in ${ex.name}` : 'across all exams')}
        ${statTile('Accuracy', a == null ? '—' : a + '%', st.total.graded ? `${num(st.total.correct)} of ${num(st.total.graded)} first tries` : 'Answer a few questions to see this')}
        ${statTile('Streak', html`${num(store.streak())}<small> days</small>`, `${num(store.todayCount())} answered today`)}
        ${statTile('Tests taken', num(tests.length), tests.length ? `best ${Math.max(...tests.map((t) => (t.max ? Math.round((t.score / t.max) * 100) : 0)))}%` : 'None yet')}
      </section>

      <section class="block"><h2 class="h-sec">Last 14 days</h2>
        <div class="card chart-card">${activityChart(store.days(), chartW)}</div>
      </section>

      <section class="block"><h2 class="h-sec">Test scores</h2>
        <div class="card chart-card">${tests.length >= 1 ? trendChart(tests, chartW) : html`<div class="empty sm"><p>Take a test to see your score trend.</p><a class="btn ghost" href="#/tests">Start a test</a></div>`}</div>
      </section>

      <section class="block"><h2 class="h-sec">By subject</h2>
        ${subjRows.length ? html`<div class="card list">${subjRows.map(({ E, S, t }) => html`<a class="row-link" href="#/pyq/${E.id}?s=${S.id}">
          <span class="rl-t"><b>${S.name}${exId ? '' : html` <span class="muted">· ${E.name}</span>`}</b>
            <small>${num(t.solved)} of ${num(S.n)} solved${acc(t) != null ? html` · ${acc(t)}% accuracy` : ''}</small>
            ${progressBar(t.solved, S.n, S.name + ' solved')}</span>
          ${icon('right')}</a>`)}</div>`
        : html`<div class="card"><div class="empty sm"><p>Nothing solved yet. Your subject breakdown appears after your first answers.</p></div></div>`}
      </section>

      <section class="block"><h2 class="h-sec">Chapters to work on</h2>
        ${weak.length ? html`<div class="card list">${weak.map(({ k, t }) => {
          const { E, S, C } = nameOf(k);
          if (!C) return '';
          return html`<a class="row-link" href="#/pyq/${E.id}/${S.id}/${C.id}">
            <span class="rl-t"><b>${C.name}</b><small>${S.name} · ${E.name} · ${num(t.correct)} of ${num(t.graded)} correct</small></span>
            <span class="acc-pill ${acc(t) < 50 ? 'bad' : acc(t) < 75 ? 'part' : 'ok'}">${acc(t)}%</span>${icon('right')}</a>`;
        })}</div>`
        : html`<div class="card"><div class="empty sm"><p>Chapters with low accuracy show up here once you have answered at least 5 auto-checked questions in a chapter.</p></div></div>`}
      </section>

      <section class="block"><h2 class="h-sec">Recent tests</h2>
        ${tests.length ? html`<div class="card list">${tests.slice().reverse().slice(0, 8).map((t) => html`<a class="row-link" href="#/result/${t.id}">
          <span class="rl-t"><b>${t.title}</b><small>${fmtDate(t.submittedAt)} · ${plural(t.qs.length, 'question')} · ${t.attempted ? pct(t.correct, t.attempted) : 0}% accuracy</small></span>
          <span class="score-pill">${t.score}<small>/${t.max}</small></span>${icon('right')}</a>`)}</div>`
        : html`<div class="card"><div class="empty sm"><p>No tests yet.</p></div></div>`}
      </section>

      <section class="block">
        <a class="card cta" href="#/bookmarks"><span class="cta-ic">${icon('bookmark')}</span>
          <span class="cta-t"><b>Bookmarks</b><small>${plural(bms, 'saved question')}</small></span>${icon('right')}</a>
      </section>
    </div>`.s;
    $$('[data-scope]', view).forEach((b) => (b.onclick = () => { scope = b.dataset.scope; render(); }));
  };
  render();
}

function activityChart(days, W = 340) {
  const n = 14, H = 120, pad = 4, base = H - 18;
  const vals = [];
  const d = new Date();
  d.setDate(d.getDate() - (n - 1));
  for (let i = 0; i < n; i++) {
    vals.push({ k: store.today(d), v: days[store.today(d)] || 0, label: d.toLocaleDateString('en-IN', { day: 'numeric' }), wd: d.toLocaleDateString('en-IN', { weekday: 'short' }) });
    d.setDate(d.getDate() + 1);
  }
  const max = Math.max(5, ...vals.map((x) => x.v));
  const bw = (W - pad * 2) / n;
  let s = '';
  vals.forEach((x, i) => {
    const h = x.v ? Math.max(3, ((base - 8) * x.v) / max) : 0;
    const xpos = pad + i * bw;
    s += `<rect class="${i === n - 1 ? 'today' : 'act'}" x="${(xpos + bw * 0.18).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5"><title>${x.k}: ${x.v} answered</title></rect>`;
    if (!x.v) s += `<rect class="zero" x="${(xpos + bw * 0.18).toFixed(1)}" y="${base - 2}" width="${(bw * 0.64).toFixed(1)}" height="2"/>`;
    s += `<text x="${(xpos + bw / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" class="ax">${x.label}</text>`;
  });
  const total = vals.reduce((a, b) => a + b.v, 0);
  return raw(`<svg class="chart fluid" viewBox="0 0 ${W} ${H}" role="img" aria-label="Questions answered per day over the last 14 days, ${total} in total">${s}</svg><p class="muted small">${num(total)} answered in the last 14 days · busiest day ${num(Math.max(...vals.map((x) => x.v)))}</p>`);
}

function trendChart(tests, W = 340) {
  const pts = tests.slice(-20).map((t) => ({ p: t.max ? Math.max(0, (t.score / t.max) * 100) : 0, a: t.attempted ? (t.correct / t.attempted) * 100 : 0, t }));
  const H = 170, L = 30, R = 10, T = 10, B = 22;
  const n = pts.length;
  const x = (i) => (n === 1 ? (L + W - R) / 2 : L + ((W - L - R) * i) / (n - 1));
  const y = (v) => T + (H - T - B) * (1 - v / 100);
  let g = '';
  for (const v of [0, 25, 50, 75, 100]) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 6}" y="${y(v) + 3}" text-anchor="end" class="ax">${v}</text>`;
  const line = (key, cls) => {
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join('');
    const dots = pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p[key]).toFixed(1)}" r="3" class="${cls}"><title>${esc(p.t.title)}: ${Math.round(p[key])}%</title></circle>`).join('');
    return `<path d="${d}" class="${cls}"/>${dots}`;
  };
  const xl = pts.map((p, i) => (n <= 8 || i % Math.ceil(n / 8) === 0 || i === n - 1 ? `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="ax">${i + 1}</text>` : '')).join('');
  return raw(`<svg class="chart fluid" viewBox="0 0 ${W} ${H}" role="img" aria-label="Score and accuracy percentage across your last ${n} tests">${g}${line('a', 'ln2')}${line('p', 'ln1')}${xl}</svg>
  <ul class="legend inline"><li><span class="pk ln1"></span>Score %</li><li><span class="pk ln2"></span>Accuracy %</li><li class="muted">Last ${n} test${n === 1 ? '' : 's'}, oldest first</li></ul>`);
}
