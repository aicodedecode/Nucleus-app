import * as data from '../data.js';
import * as store from '../store.js';
import { go, replaceHash } from '../nav.js';
import { html, raw, icon, esc, $, $$, num, pct, plural, toast, fitMath, onSwipe, dialog, slideIn, haptic, shortcutsDialog, SHORTCUTS } from '../ui.js';
import { kindOf, kindLabel, isMcqQ, KIND_ORDER, chapterMcqCount, isTestable as isGradable } from '../kinds.js';
import { topbar, examPicker, currentExam, loading, progressBar, notFound } from './common.js';
import { practiceStats, acc } from '../stats.js';
import { questionHTML, bindQuestion, metaLine } from '../qview.js';
import { verdict, normalizeAnswer } from '../grade.js';

// ---------------------------------------------------------------- exam chooser
export async function pyqExamView(view, _a, ctx) {
  const ix = await data.index();
  if (!ctx.isCurrent()) return;
  const cur = currentExam(ix);
  if (cur) { go('pyq/' + cur, true); return; }
  view.innerHTML = html`<div class="page">${topbar('Previous year questions')}
    <p class="muted">Choose your exam.</p>
    <div class="list card">${ix.exams.map((e) => html`<a class="row-link" href="#/pyq/${e.id}" data-set="${e.id}">
      <span class="rl-t"><b>${e.full}</b><small>${num(e.n)} questions · ${e.subjects.map((s) => s.name).join(', ')}</small></span>${icon('right')}</a>`)}</div>
  </div>`.s;
  $$('[data-set]', view).forEach((a) => (a.onclick = () => store.setPref('exam', a.dataset.set)));
}

// ---------------------------------------------------------------- chapter list
export async function pyqChapterListView(view, [examId], ctx) {
  const ix = await data.index();
  if (!ctx.isCurrent()) return;
  const ex = ix.exams.find((e) => e.id === examId);
  if (!ex) { notFound(view, { title: 'Exam not found', body: 'There is no exam at this link. Choose one from PYQs.', back: '#/pyq' }); return; }
  if (store.getPref('exam') !== examId) store.setPref('exam', examId);
  const key = 'pyq-subj-' + examId;
  let subj = ctx.query.get('s') || sessionStorage.getItem(key) || ex.subjects[0].id;
  if (!ex.subjects.some((s) => s.id === subj)) subj = ex.subjects[0].id;
  let filter = '';
  let mcqOnly = sessionStorage.getItem('pyq-mcq') === '1';

  const chapterItems = (st) => {
    const s = ex.subjects.find((x) => x.id === subj);
    const f = filter.trim().toLowerCase();
    const countOf = (c) => (mcqOnly ? chapterMcqCount(c) : c.n);
    const all = s.chapters.filter((c) => !f || c.name.toLowerCase().includes(f));
    const chapters = all.filter((c) => countOf(c) > 0);
    const hidden = all.length - chapters.length;
    return html`<ul class="chlist" role="list">
        ${chapters.map((c) => {
          const cs = st.byChapter[examId + '/' + subj + '/' + c.id];
          const done = cs ? cs.solved : 0;
          const a = acc(cs);
          const n = countOf(c);
          const p = pct(Math.min(done, c.n), c.n);
          const status = !done ? null : done >= c.n ? ['Completed', 'ok'] : ['In progress', 'pri'];
          return html`<li><a class="ch" href="#/pyq/${examId}/${subj}/${c.id}${mcqOnly ? '?type=mcqonly' : ''}">
            <span class="ch-t"><b>${c.name}</b>
              <small>${num(n)} ${mcqOnly ? 'MCQs' : 'questions'}${c.y ? html` · ${c.y[0] === c.y[1] ? c.y[0] : c.y[0] + '–' + c.y[1]}` : ''}</small>
              <span class="ch-bar">${progressBar(Math.min(done, c.n), c.n, `${c.name}: ${p}% attempted`)}<span class="ch-p">${p}%</span></span>
              ${status ? html`<span class="ch-tags"><span class="badge ${status[1]}">${status[0]}</span>${a != null ? html`<span class="badge ${a >= 75 ? 'ok' : a >= 50 ? 'part' : 'bad'}">${a}% accuracy</span>` : ''}</span>` : ''}
            </span>
            ${icon('right')}
          </a></li>`;
        })}
      </ul>
      ${hidden ? html`<p class="muted small center mt">${plural(hidden, 'chapter')} with no MCQs hidden.</p>` : ''}
      ${chapters.length ? '' : html`<div class="empty sm">${icon('search')}<p>${f ? html`No chapter matches “${filter}”.` : 'No chapters to show.'}</p>${f ? html`<button type="button" class="btn ghost" data-clear-filter>Clear search</button>` : ''}</div>`}`;
  };

  const render = () => {
    sessionStorage.setItem(key, subj);
    sessionStorage.setItem('pyq-mcq', mcqOnly ? '1' : '0');
    const st = practiceStats(examId);
    const s = ex.subjects.find((x) => x.id === subj);
    const ss = st.bySubject[examId + '/' + subj];
    const subjMcq = typeof s.mcq === 'number' ? s.mcq : s.chapters.reduce((a, c) => a + chapterMcqCount(c), 0);
    view.innerHTML = html`<div class="page">
      ${topbar('Previous year questions', { actions: html`<a class="iconbtn" href="#/bookmarks" aria-label="Bookmarks">${icon('bookmark')}</a>`.s })}
      ${examPicker(ix, examId)}
      <div class="seg tabs scroll-x mt" role="tablist" aria-label="Subjects">
        ${ex.subjects.map((x) => html`<button type="button" role="tab" class="tab ${x.id === subj ? 'on' : ''}" aria-selected="${String(x.id === subj)}" data-subj="${x.id}">${x.name}<small>${num(x.n)}</small></button>`)}
      </div>
      <div class="subhead">
        <div class="sh-stats">
          <div><b data-cu>${num(mcqOnly ? subjMcq : s.n)}</b><span>${mcqOnly ? 'MCQs' : 'questions'}</span></div>
          <div><b>${num(s.chapters.length)}</b><span>chapters</span></div>
          <div><b>${num(ss ? ss.solved : 0)}</b><span>attempted</span></div>
          <div><b>${ss && acc(ss) != null ? acc(ss) + '%' : '—'}</b><span>accuracy</span></div>
        </div>
        <div class="sh-tools">
          <label class="search grow"><span class="sr-only">Search chapters</span>${icon('search')}<input type="search" placeholder="Search chapters" value="${filter}" data-filter autocomplete="off" enterkeyhint="search"></label>
          <button type="button" class="toggle ${mcqOnly ? 'on' : ''}" role="switch" aria-checked="${String(mcqOnly)}" data-mcqonly><span class="tg-dot" aria-hidden="true"></span>MCQ only</button>
        </div>
      </div>
      <div data-chapters aria-live="polite">${chapterItems(st)}</div>
    </div>`.s;
    $$('[data-subj]', view).forEach((b) => (b.onclick = () => { subj = b.dataset.subj; filter = ''; render(); }));
    $$('[data-exam]', view).forEach((b) => (b.onclick = () => { store.setPref('exam', b.dataset.exam); go('pyq/' + b.dataset.exam, true); }));
    $('[data-mcqonly]', view).onclick = () => { mcqOnly = !mcqOnly; render(); };
    const inp = $('[data-filter]', view);
    const box = $('[data-chapters]', view);
    const paint = () => {
      box.innerHTML = chapterItems(practiceStats(examId)).s;
      const c = $('[data-clear-filter]', box);
      if (c) c.onclick = () => { filter = ''; inp.value = ''; paint(); inp.focus(); };
    };
    let deb;
    inp.oninput = () => { clearTimeout(deb); deb = setTimeout(() => { filter = inp.value; paint(); }, 120); };
    paint();
  };
  render();
}

// ---------------------------------------------------------------- list filters (shared with question view)
const FKEY = (e, s, c) => `pyq-filter-${e}/${s}/${c}`;
function getFilters(e, s, c) {
  try { return Object.assign({ year: '', type: '', status: '', q: '' }, JSON.parse(sessionStorage.getItem(FKEY(e, s, c)) || '{}')); }
  catch (_) { return { year: '', type: '', status: '', q: '' }; }
}
function setFilters(e, s, c, f) { sessionStorage.setItem(FKEY(e, s, c), JSON.stringify(f)); }

function applyFilters(qs, f, examId) {
  const needle = f.q.trim().toLowerCase();
  return qs.filter((q) => {
    if (f.year && String(q.y || '') !== f.year) return false;
    if (f.type === 'mcqonly') { if (!isMcqQ(q)) return false; }
    else if (f.type && kindOf(q) !== f.type) return false;
    const g = store.gid(examId, q.id);
    const at = store.getAttempt(g);
    if (f.status === 'un' && at) return false;
    if (f.status === 'done' && !at) return false;
    if (f.status === 'wrong' && !(at && (at.r === 'w' || at.r === 'm' || at.r === 'p'))) return false;
    if (f.status === 'bm' && !store.isBookmarked(g)) return false;
    if (needle) {
      if (q._txt == null) q._txt = (data.plainText(q.q) + ' ' + (q.o ? q.o.map(data.plainText).join(' ') : '') + ' ' + (q.yl || '')).toLowerCase();
      if (!q._txt.includes(needle)) return false;
    }
    return true;
  });
}

function statusOf(examId, q) {
  const at = store.getAttempt(store.gid(examId, q.id));
  if (!at) return null;
  return at.r; // c w p g m
}
const STATUS_LABEL = { c: 'Correct', w: 'Incorrect', p: 'Partly correct', g: 'Got it', m: 'Missed' };

// ---------------------------------------------------------------- question list
export async function pyqListView(view, [examId, subjId, chId], ctx) {
  const [ex, subj, ch] = await Promise.all([data.exam(examId), data.subject(examId, subjId), data.chapter(examId, subjId, chId)]);
  if (!ctx.isCurrent()) return;
  if (!ch) { notFound(view, { title: 'Chapter not found', body: 'This chapter is not in the question bank. It may have been renamed when the questions were updated.', back: ex ? `#/pyq/${examId}` : '#/pyq' }); return; }
  const crumbs = [[ex.name, `#/pyq/${examId}`], [subj.name, `#/pyq/${examId}?s=${subjId}`]];
  view.innerHTML = html`<div class="page">${topbar(ch.name, { back: `#/pyq/${examId}?s=${subjId}`, crumbs })}${loading('Loading questions')}</div>`.s;
  const qs = await data.chapterQuestions(examId, subjId, chId);
  if (!ctx.isCurrent()) return;
  const f = getFilters(examId, subjId, chId);
  const qt = ctx.query.get('type');
  if (qt != null) { f.type = qt; setFilters(examId, subjId, chId, f); }
  const years = [...new Set(qs.map((q) => q.y).filter(Boolean))].sort((a, b) => b - a);
  const kinds = KIND_ORDER.filter((k) => qs.some((q) => kindOf(q) === k));
  for (const q of qs) { const k = kindOf(q); if (!kinds.includes(k)) kinds.push(k); }
  const nMcq = qs.filter(isMcqQ).length;
  const typeChips = [['', 'All types', qs.length]];
  if (nMcq && nMcq < qs.length) typeChips.push(['mcqonly', 'MCQ only', nMcq]);
  if (kinds.length > 1) for (const k of kinds) typeChips.push([k, kindLabel(k), qs.filter((q) => kindOf(q) === k).length]);
  if (f.type && !typeChips.some(([v]) => v === f.type)) f.type = '';
  const PAGE = 30;
  const shownKey = 'qlist-shown-' + examId + '/' + subjId + '/' + chId;
  let shown = ctx.isPop ? Math.max(PAGE, +sessionStorage.getItem(shownKey) || PAGE) : PAGE;
  let io = null;

  view.innerHTML = html`<div class="page">
    ${topbar(ch.name, { back: `#/pyq/${examId}?s=${subjId}`, crumbs })}
    <div class="filters" role="search">
      <label class="search grow"><span class="sr-only">Search in this chapter</span>${icon('search')}<input type="search" placeholder="Search in this chapter" data-f="q" value="${f.q}" autocomplete="off" enterkeyhint="search"></label>
      <label class="fsel"><span class="sr-only">Year</span><select class="input sm" data-f="year"><option value="">All years</option>${years.map((y) => html`<option value="${y}" ${String(y) === f.year ? 'selected' : ''}>${y}</option>`)}</select></label>
    </div>
    ${typeChips.length > 1 ? html`<div class="chips scroll-x" role="radiogroup" aria-label="Question type">
      ${typeChips.map(([v, l, n]) => html`<button type="button" role="radio" class="chip ${f.type === v ? 'on' : ''}" aria-checked="${String(f.type === v)}" data-type="${v}">${l}<small>${num(n)}</small></button>`)}
    </div>` : ''}
    <div class="chips scroll-x" role="radiogroup" aria-label="Status">
      ${[['', 'All'], ['un', 'Unattempted'], ['done', 'Attempted'], ['wrong', 'Incorrect'], ['bm', 'Bookmarked']].map(([v, l]) => html`<button type="button" role="radio" class="chip sub ${f.status === v ? 'on' : ''}" aria-checked="${String(f.status === v)}" data-status="${v}">${l}</button>`)}
    </div>
    <p class="muted small" data-count aria-live="polite"></p>
    <ol class="qlist" data-list></ol>
    <div data-more></div>
  </div>`.s;

  const listEl = $('[data-list]', view);
  let filtered = [];

  function itemHTML(q, i) {
    const st = statusOf(examId, q);
    const bm = store.isBookmarked(store.gid(examId, q.id));
    return html`<li><a class="qi" href="#/pyq/${examId}/${subjId}/${chId}/${i}">
      <span class="qi-n">${i + 1}</span>
      <span class="qi-b">
        <span class="qi-meta"><span class="chip-s">${kindLabel(kindOf(q))}</span>${q.yl ? html`<span>${q.yl}</span>` : ''}
          ${st ? html`<span class="badge ${st === 'c' || st === 'g' ? 'ok' : st === 'p' ? 'part' : 'bad'}">${STATUS_LABEL[st]}</span>` : ''}
          ${bm ? html`<span class="bm-dot" title="Bookmarked">${icon('bookmarkOn')}<span class="sr-only">Bookmarked</span></span>` : ''}
        </span>
        <span class="snippet qhtml">${raw(q.q)}</span>
      </span>
    </a></li>`;
  }

  function paint() {
    sessionStorage.removeItem('pyq-frozen-' + examId + subjId + chId);
    sessionStorage.setItem(shownKey, String(shown));
    filtered = applyFilters(qs, f, examId);
    $('[data-count]', view).textContent = filtered.length === qs.length
      ? `${plural(qs.length, 'question')}, newest first`
      : `${num(filtered.length)} of ${num(qs.length)} questions`;
    const slice = filtered.slice(0, shown);
    listEl.innerHTML = slice.length
      ? slice.map((q, i) => itemHTML(q, i).s).join('')
      : html`<li class="empty sm">${icon('filter')}<p>${f.q ? html`No question in this chapter matches “${f.q}”.` : 'No questions match these filters.'}</p>${f.status || f.year || f.type || f.q ? html`<button type="button" class="btn ghost" data-reset>Clear filters</button>` : ''}</li>`.s;
    const more = $('[data-more]', view);
    if (filtered.length > shown) {
      more.innerHTML = html`<button type="button" class="btn ghost block" data-loadmore>Show more (${num(filtered.length - shown)} left)</button>`.s;
      $('[data-loadmore]', more).onclick = () => { shown += PAGE; paint(); };
      if ('IntersectionObserver' in window) {
        if (io) io.disconnect();
        io = new IntersectionObserver((ents) => { if (ents.some((e) => e.isIntersecting)) { shown += PAGE; paint(); } }, { rootMargin: '400px' });
        io.observe(more);
      }
    } else {
      more.innerHTML = '';
      if (io) { io.disconnect(); io = null; }
    }
    const rs = $('[data-reset]', view);
    if (rs) rs.onclick = () => { Object.assign(f, { year: '', type: '', status: '', q: '' }); setFilters(examId, subjId, chId, f); syncControls(); paint(); };
    fitMath(listEl);
  }
  function syncControls() {
    for (const el of $$('[data-f]', view)) el.value = f[el.dataset.f];
    for (const b of $$('[data-status]', view)) { const on = b.dataset.status === f.status; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }
    for (const b of $$('[data-type]', view)) { const on = b.dataset.type === f.type; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }
  }

  let deb;
  for (const el of $$('[data-f]', view)) {
    el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => {
      clearTimeout(deb);
      deb = setTimeout(() => { f[el.dataset.f] = el.value; shown = PAGE; setFilters(examId, subjId, chId, f); paint(); }, el.tagName === 'INPUT' ? 180 : 0);
    });
  }
  for (const b of $$('[data-status]', view)) b.onclick = () => { f.status = b.dataset.status; shown = PAGE; setFilters(examId, subjId, chId, f); syncControls(); paint(); };
  for (const b of $$('[data-type]', view)) b.onclick = () => { f.type = b.dataset.type; shown = PAGE; setFilters(examId, subjId, chId, f); syncControls(); paint(); };
  paint();
  ctx.setCleanup(() => { if (io) io.disconnect(); });
}

// ---------------------------------------------------------------- question view (practice)
export async function pyqQuestionView(view, [examId, subjId, chId, idxStr], ctx) {
  const [ex, subj, ch] = await Promise.all([data.exam(examId), data.subject(examId, subjId), data.chapter(examId, subjId, chId)]);
  if (!ctx.isCurrent()) return;
  if (!ch) { notFound(view, { title: 'Question not found', body: 'This chapter is not in the question bank. It may have been renamed when the questions were updated.', back: ex ? `#/pyq/${examId}` : '#/pyq' }); return; }
  const back = `#/pyq/${examId}/${subjId}/${chId}`;
  const crumbs = [[ex.name, `#/pyq/${examId}`], [subj.name, `#/pyq/${examId}?s=${subjId}`]];
  view.innerHTML = html`<div class="page qpage">${topbar(ch.name, { back, crumbs })}${loading('Loading question', 'question')}</div>`.s;
  const all = await data.chapterQuestions(examId, subjId, chId);
  if (!ctx.isCurrent()) return;
  const f = getFilters(examId, subjId, chId);
  // Freeze the list order for this visit so answering does not reshuffle a status filter.
  const frozenKey = 'pyq-frozen-' + examId + subjId + chId;
  let list = applyFilters(all, f, examId);
  try {
    const frozen = JSON.parse(sessionStorage.getItem(frozenKey) || 'null');
    if (frozen && frozen.f === JSON.stringify(f)) {
      const byId = new Map(all.map((q) => [q.id, q]));
      const l2 = frozen.ids.map((id) => byId.get(id)).filter(Boolean);
      if (l2.length) list = l2;
    }
  } catch (_) {}
  sessionStorage.setItem(frozenKey, JSON.stringify({ f: JSON.stringify(f), ids: list.map((q) => q.id) }));
  const wantId = ctx.query.get('id');
  if (wantId && !list.some((q) => q.id === wantId) && all.some((q) => q.id === wantId)) {
    // the requested question is hidden by a filter: show the whole chapter instead
    Object.assign(f, { year: '', type: '', status: '', q: '' });
    setFilters(examId, subjId, chId, f);
    list = all.slice();
    sessionStorage.setItem(frozenKey, JSON.stringify({ f: JSON.stringify(f), ids: list.map((q) => q.id) }));
  }
  if (!list.length) { go(back.slice(2), true); return; }
  let i = Math.max(0, Math.min(list.length - 1, parseInt(idxStr, 10) || 0));
  if (wantId) { const k = list.findIndex((q) => q.id === wantId); if (k >= 0) i = k; }
  if (String(i) !== idxStr || wantId) replaceHash(`${back}/${i}`);

  const local = {}; // per-visit UI state: {draft, reveal, retry}
  const S = (q) => (local[q.id] ||= { draft: '', reveal: false, retry: false, pending: '' });

  view.innerHTML = html`<div class="page qpage">
    ${topbar(ch.name, { back, crumbs, actions: html`<button type="button" class="iconbtn" data-report aria-label="Report an issue">${icon('alert')}</button><button type="button" class="iconbtn" data-bm aria-pressed="false" aria-label="Bookmark">${icon('bookmark')}</button>`.s })}
    <div class="qpos"><span data-pos></span>${list.length !== all.length ? html`<span class="badge pri">Filtered: ${plural(list.length, 'question')}</span>` : ''}</div>
    <div class="qprog" aria-hidden="true"><span data-prog></span></div>
    <article class="card qcard" data-q></article>
    <nav class="qnav sticky" aria-label="Question navigation">
      <button type="button" class="btn ghost" data-prev aria-label="Previous question">${icon('left')}<span>Previous</span></button>
      <button type="button" class="btn ghost" data-retry hidden>${icon('rotate')}<span>Try again</span></button>
      <button type="button" class="btn primary" data-next aria-label="Next question"><span>Next</span>${icon('right')}</button>
    </nav>
    <p class="kbd-hint only-d"><button type="button" class="linkbtn" data-keys>${icon('keyboard')}<span>Keyboard shortcuts</span><kbd>?</kbd></button></p>
  </div>`.s;

  const qEl = $('[data-q]', view);
  const cur = () => list[i];
  let shownId = null, shownAt = Date.now();
  const spent = () => Math.min(900, (Date.now() - shownAt) / 1000);

  function render() {
    const q = cur();
    const g = store.gid(examId, q.id);
    const at = store.getAttempt(g);
    const st = S(q);
    const graded = isGradable(q);
    const checked = graded && at && !st.retry;
    let answer = null;
    if (graded) answer = checked ? at.a : st.pending || null;
    else answer = at ? at.r : null;
    qEl.innerHTML = html`${metaLine(q)}${raw(questionHTML(q, { mode: 'practice', answer, checked: !!checked, reveal: st.reveal || (!graded && st.reveal), draft: st.draft }))}`.s;
    $('[data-pos]', view).textContent = `Question ${i + 1} of ${list.length}`;
    $('[data-prog]', view).style.width = (((i + 1) / list.length) * 100).toFixed(1) + '%';
    const rep = store.getReport(g);
    const rb = $('[data-report]', view);
    rb.classList.toggle('on', !!rep);
    rb.setAttribute('aria-label', rep ? 'Issue reported. Edit report' : 'Report an issue');
    if (shownId !== q.id) { shownId = q.id; shownAt = Date.now(); }
    $('[data-prev]', view).disabled = i === 0;
    $('[data-next]', view).disabled = i === list.length - 1;
    $('[data-retry]', view).hidden = !checked;
    const bm = store.isBookmarked(g);
    const bmb = $('[data-bm]', view);
    bmb.innerHTML = icon(bm ? 'bookmarkOn' : 'bookmark').s;
    bmb.setAttribute('aria-pressed', String(bm));
    bmb.setAttribute('aria-label', bm ? 'Remove bookmark' : 'Bookmark');
    bmb.classList.toggle('on', bm);
    fitMath(qEl);
    store.setLast({ e: examId, s: subjId, c: chId, i: all.indexOf(q), id: q.id });
  }

  function record(q, a) {
    const v = verdict(q, a);
    haptic(v === 'c' ? 'ok' : 'bad');
    store.recordAttempt(store.gid(examId, q.id), { e: examId, s: subjId, c: chId, t: q.t, d: spent() }, v, a);
    S(q).retry = false;
    S(q).pending = '';
  }

  bindQuestion(qEl, cur, {
    select(letter) {
      const q = cur();
      const at = store.getAttempt(store.gid(examId, q.id));
      if (isGradable(q) && at && !S(q).retry) return;
      if (!isGradable(q)) {
        // no key: just highlight the choice and open the solution
        S(q).pending = letter;
        S(q).reveal = true;
        qEl.innerHTML = html`${metaLine(q)}${raw(questionHTML(q, { mode: 'practice', answer: letter, checked: false, reveal: true }))}`.s;
        fitMath(qEl);
        return;
      }
      record(q, letter);
      render();
    },
    toggle(letter) {
      const q = cur();
      const at = store.getAttempt(store.gid(examId, q.id));
      if (at && !S(q).retry) return;
      const p = S(q).pending || '';
      S(q).pending = normalizeAnswer('mcqm', p.includes(letter) ? p.replace(letter, '') : p + letter) || '';
      render();
    },
    check() {
      const q = cur();
      if (q.t === 'mcqm') { if (S(q).pending) { record(q, S(q).pending); render(); } return; }
      if (q.t === 'int') {
        const v = S(q).draft;
        if (!v || v === '-' || v === '.') return;
        if (isGradable(q)) { record(q, v); S(q).draft = ''; render(); }
        else { S(q).reveal = true; render(); }
      }
    },
    intInput(v) { S(cur()).draft = v; },
    reveal() { S(cur()).reveal = true; render(); const sol = $('.sol', qEl); if (sol) sol.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); },
    self(v) {
      const q = cur();
      store.recordAttempt(store.gid(examId, q.id), { e: examId, s: subjId, c: chId, t: q.t }, v, v);
      render();
      toast(v === 'g' ? 'Marked as got it' : 'Marked as missed. It will show under Incorrect.');
    },
  });

  function move(d) {
    const n = i + d;
    if (n < 0 || n >= list.length) return;
    i = n;
    replaceHash(`${back}/${i}`);
    render();
    slideIn(qEl, d > 0 ? 'next' : 'prev');
    window.scrollTo(0, 0);
  }
  $('[data-prev]', view).onclick = () => move(-1);
  $('[data-next]', view).onclick = () => move(1);
  $('[data-retry]', view).onclick = () => { const q = cur(); S(q).retry = true; S(q).pending = ''; S(q).reveal = false; render(); };
  $('[data-report]', view).onclick = () => reportDialog(store.gid(examId, cur().id), { e: examId, s: subjId, c: chId }, () => render());
  $('[data-bm]', view).onclick = () => {
    const q = cur();
    const g = store.gid(examId, q.id);
    const on = store.toggleBookmark(g, { e: examId, s: subjId, c: chId });
    render();
    if (on) toast('Bookmarked');
    else toast('Bookmark removed', { action: { label: 'Undo', fn: () => { if (!store.isBookmarked(g)) store.toggleBookmark(g, { e: examId, s: subjId, c: chId }); if (ctx.isCurrent()) render(); } } });
  };
  onSwipe(qEl, { left: () => move(1), right: () => move(-1) });
  const onKey = (e) => {
    if (e.target.closest('input, textarea, select, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toUpperCase();
    const q = cur();
    if (k === 'ARROWRIGHT') move(1);
    else if (k === 'ARROWLEFT') move(-1);
    else if (k === 'S') { S(q).reveal = true; render(); }
    else if (k === 'B') $('[data-bm]', view).click();
    else if (k === '?' || (e.shiftKey && k === '/')) return;
    else if (q.o && /^[A-D1-4]$/.test(k)) {
      const L = /[1-4]/.test(k) ? 'ABCD'[+k - 1] : k;
      const btn = $(`[data-opt="${L}"]`, qEl);
      if (btn) btn.click();
    }
  };
  addEventListener('keydown', onKey);
  document.body.dataset.keys = 'practice';
  $('[data-keys]', view).onclick = () => shortcutsDialog(SHORTCUTS.practice);
  ctx.setCleanup(() => { removeEventListener('keydown', onKey); delete document.body.dataset.keys; });
  render();
}

// ---------------------------------------------------------------- bookmarks
export async function bookmarksView(view, _a, ctx) {
  const ix = await data.index();
  if (!ctx.isCurrent()) return;
  const bms = store.bookmarks();
  const groups = new Map();
  for (const g in bms) {
    const b = bms[g];
    const k = `${b.e}/${b.s}/${b.c}`;
    groups.set(k, (groups.get(k) || 0) + 1);
  }
  const rows = [];
  for (const [k, n] of groups) {
    const [e, s, c] = k.split('/');
    const ex = ix.exams.find((x) => x.id === e);
    const su = ex && ex.subjects.find((x) => x.id === s);
    const chp = su && su.chapters.find((x) => x.id === c);
    if (chp) rows.push({ ex, su, chp, n, k });
  }
  rows.sort((a, b) => a.ex.name.localeCompare(b.ex.name) || a.chp.name.localeCompare(b.chp.name));
  view.innerHTML = html`<div class="page">
    ${topbar('Bookmarks', { back: '#/pyq', sub: 'Questions you saved for revision' })}
    ${rows.length ? html`<p class="muted small">${plural(Object.keys(bms).length, 'question')} in ${plural(rows.length, 'chapter')}</p>
      <div class="list card">${rows.map((r) => html`<a class="row-link" href="#/pyq/${r.ex.id}/${r.su.id}/${r.chp.id}" data-open="${r.k}">
        <span class="rl-t"><b>${r.chp.name}</b><small>${r.su.name} · ${r.ex.name}</small></span>
        <span class="score-pill">${r.n}</span>${icon('right')}</a>`)}</div>`
    : html`<div class="empty">${icon('bookmark')}<h2>No bookmarks yet</h2><p>Tap the bookmark icon on any question to save it for revision.</p><a class="btn primary" href="#/pyq">Browse PYQs</a></div>`}
  </div>`.s;
  $$('[data-open]', view).forEach((a) => (a.onclick = () => {
    const [e, s, c] = a.dataset.open.split('/');
    const f = getFilters(e, s, c);
    f.status = 'bm';
    setFilters(e, s, c, f);
  }));
}

// ---------------------------------------------------------------- report an issue (saved on this device)
const REASONS = [
  ['key', 'Answer key looks wrong'],
  ['incomplete', 'Question or options incomplete'],
  ['figure', 'Figure missing or unreadable'],
  ['solution', 'Solution wrong or missing'],
  ['math', 'Equation not displaying properly'],
  ['other', 'Something else'],
];
export async function reportDialog(g, meta, after) {
  const prev = store.getReport(g);
  const body = html`<p class="muted small">Your report is saved on this device and included in your progress export. It will be sent to Nucleus once accounts are added.</p>
    <fieldset class="radios"><legend class="sr-only">What is wrong?</legend>
      ${REASONS.map(([v, l], k) => html`<label class="check"><input type="radio" name="reason" value="${v}" ${prev ? (prev.reason === v ? 'checked' : '') : k === 0 ? 'checked' : ''}><span>${l}</span></label>`)}
    </fieldset>
    <label class="field"><span class="lbl">Details (optional)</span><textarea class="input area" name="note" rows="3" maxlength="500" placeholder="For example: the key says B but the solution works out to C">${prev ? prev.note || '' : ''}</textarea></label>`;
  const actions = [{ label: 'Cancel', value: 'cancel' }];
  if (prev) actions.push({ label: 'Remove report', value: 'remove' });
  actions.push({ label: prev ? 'Update report' : 'Save report', value: 'save', kind: 'primary' });
  const p = dialog({ title: 'Report an issue', body, actions });
  const d = document.querySelector('dialog.dlg:last-of-type');
  let picked = null;
  d.querySelector('form').addEventListener('submit', () => {
    const r = d.querySelector('input[name="reason"]:checked');
    picked = { reason: r ? r.value : 'other', note: d.querySelector('[name="note"]').value.trim() };
  });
  const v = await p;
  if (v === 'save' && picked) { store.addReport(g, Object.assign({}, meta, picked)); toast('Report saved. Thank you.'); }
  else if (v === 'remove') { store.removeReport(g); toast('Report removed'); }
  if (after) after();
}
