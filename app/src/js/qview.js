// qview.js — renders one question (practice, test or review mode) and wires its controls.
import { html, raw, icon, esc } from './ui.js';
import { verdict, normalizeAnswer } from './grade.js';
import { kindOf, kindLabel, flagsOf, isTestable as isGradable, isMcqQ } from './kinds.js';

const L = ['A', 'B', 'C', 'D'];

export function metaLine(q, extra = '') {
  const bits = [];
  bits.push(html`<span class="chip-s">${kindLabel(kindOf(q))}</span>`);
  const mk = q.marks ?? q.m;
  if (mk) bits.push(html`<span class="chip-s ghost">${mk} mark${String(mk) === '1' ? '' : 's'}</span>`);
  if (q.yl) bits.push(html`<span class="qsrc">${q.yl}</span>`);
  return html`<div class="qmeta">${bits}${raw(extra)}</div>`;
}

const FLAG_NOTE = {
  missing_figure: 'This question refers to a figure that is missing from the source.',
  options_missing: 'Some options are missing from the source.',
  bonus: 'This question was dropped (bonus) in the official answer key.',
  key_conflict: 'The source key and its solution disagree, so this question is not auto-checked.',
  solution_refers_elsewhere: 'The source solution refers to another question or figure.',
  broken_image: 'A figure in this question could not be recovered from the source.',
  truncated: 'This question appears to be cut off in the source.',
}

function keyText(q) {
  if (!q.k) return '';
  if (q.t === 'int') return q.k;
  return q.k.split('').join(', ');
}

/**
 * mode: 'practice' | 'test' | 'review'
 * state: {answer, checked (practice: answer submitted), reveal (solution open)}
 */
export function questionHTML(q, { mode = 'practice', answer = null, checked = false, reveal = false, draft = '' } = {}) {
  const graded = isGradable(q);
  const showResult = (mode === 'practice' && checked) || mode === 'review';
  const v = showResult ? verdict(q, answer) : null;
  const a = normalizeAnswer(q.t, answer);
  let body = '';

  if (q.o && (q.t === 'mcq' || q.t === 'mcqm')) {
    const multi = q.t === 'mcqm';
    body += `<div class="opts" role="group" aria-label="Options">`;
    q.o.forEach((o, i) => {
      const letter = L[i];
      const sel = a ? a.includes(letter) : false;
      let cls = 'opt';
      let mark = '';
      if (sel) cls += ' sel';
      if (showResult && graded) {
        const isKey = q.k.includes(letter);
        if (isKey) { cls += ' key'; mark = icon('check').s; }
        if (sel && !isKey) { cls += ' bad'; mark = icon('x').s; }
      }
      const disabled = (mode === 'practice' && checked) || mode === 'review';
      body += `<button type="button" class="${cls}" data-opt="${letter}" aria-pressed="${String(sel)}" ${disabled ? 'aria-disabled="true"' : ''}>
        <span class="opt-l" aria-hidden="true">${multi ? `<span class="box">${sel ? icon('check').s : ''}</span>` : letter}</span>
        <span class="opt-body"><span class="sr-only">Option ${letter}: </span>${o}</span>
        <span class="opt-mark">${mark}</span>
      </button>`;
    });
    body += `</div>`;
    if (multi && mode === 'practice' && !checked) {
      body += `<div class="row gap"><button type="button" class="btn primary" data-act="check" ${a ? '' : 'disabled'}>Check answer</button><span class="hint">Select all options you think are correct.</span></div>`;
    }
  } else if (q.t === 'int') {
    if (mode === 'review' || (mode === 'practice' && checked)) {
      body += `<div class="intans"><span class="lbl">Your answer</span><span class="val ${v === 'c' ? 'ok' : v === 'w' ? 'bad' : ''}">${a != null ? esc(a) : '—'}</span></div>`;
    } else {
      const val = mode === 'test' ? (a ?? '') : draft;
      body += `<div class="intin">
        <label class="lbl" for="int-${q.id}">Your answer</label>
        <div class="row gap">
          <input id="int-${q.id}" class="input num" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="14" value="${esc(val)}" placeholder="Enter a number" data-int>
          ${mode === 'practice' ? `<button type="button" class="btn primary" data-act="check" ${val ? '' : 'disabled'}>Check</button>` : ''}
        </div>
      </div>`;
    }
  }

  // feedback line
  let fb = '';
  if (showResult && graded) {
    if (v === 'c') fb = `<div class="fb ok" role="status">${icon('check').s}<span>Correct</span></div>`;
    else if (v === 'p') fb = `<div class="fb part" role="status">${icon('info').s}<span>Partially correct. Correct options: ${esc(keyText(q))}</span></div>`;
    else if (v === 'w') fb = `<div class="fb bad" role="status">${icon('x').s}<span>Incorrect. Correct answer: ${esc(keyText(q))}</span></div>`;
    else if (mode === 'review') fb = `<div class="fb skip" role="status"><span>Not answered. Correct answer: ${esc(keyText(q))}</span></div>`;
  }
  if (mode === 'practice' && !graded && !q.o && !checked && q.t !== 'int') {
    // subjective: no inline answering
  }

  // solution block
  let sol = '';
  const hasSol = q.s || q.a || (q.k && !graded);
  if (mode !== 'test') {
    const open = reveal || mode === 'review';
    let inner = '';
    if (!graded && q.k) inner += `<p class="ans"><span class="lbl">Answer</span> ${esc(keyText(q))}</p>`;
    if (q.a) inner += `<div class="ans"><span class="lbl">Answer</span> <div class="qhtml">${q.a}</div></div>`;
    if (q.s) inner += `<div class="qhtml">${q.s}</div>`;
    if (q.sn === 'text') inner += `<p class="note">${icon('info').s}<span>Equations in this solution were not available in the source and appear as gaps.</span></p>`;
    if (!inner) inner = `<p class="muted">No solution is available for this question.</p>`;
    if (open) {
      sol = `<section class="sol" aria-label="Solution"><h3 class="sol-h">Solution</h3>${inner}</section>`;
    } else if (mode === 'practice') {
      const label = graded ? (checked ? 'View solution' : 'Show answer and solution') : (hasSol ? 'Show answer' : 'Show answer');
      sol = `<button type="button" class="btn ghost reveal" data-act="reveal">${icon('eye').s}<span>${label}</span></button>`;
    }
  }

  // self-assessment for non-gradable questions
  let self = '';
  if (mode === 'practice' && !graded && reveal) {
    const cur = answer;
    self = `<div class="selfmark" role="group" aria-label="How did you do?">
      <span class="lbl">How did you do?</span>
      <button type="button" class="btn sm ${cur === 'g' ? 'primary' : 'ghost'}" data-self="g">Got it right</button>
      <button type="button" class="btn sm ${cur === 'm' ? 'primary' : 'ghost'}" data-self="m">Missed it</button>
    </div>`;
  }

  const also = q.al && q.al.length ? `<p class="also">Also asked in ${esc(q.al.join(', '))}</p>` : '';
  const noKey = mode === 'practice' && (q.t === 'mcq' || q.t === 'mcqm') && !graded
    ? `<p class="note">${icon('info').s}<span>${q.k ? 'The answer key for this question is not verified, so it is not auto-checked.' : 'The source has no verified answer key for this question.'} Read the solution to check your choice.</span></p>` : '';

  const flagNotes = [...new Set(flagsOf(q).map((f) => FLAG_NOTE[f]).filter(Boolean))]
    .map((t) => `<p class="note">${icon('info').s}<span>${esc(t)}</span></p>`).join('');

  return `<div class="qhtml qtext">${q.q}</div>${also}${flagNotes}${body}${noKey}${fb}${self}${sol}`;
}

/** Wire interactions. handlers: {select(letter), toggle(letter), check(), reveal(), intInput(value), self(v)} */
export function bindQuestion(root, getQ, h) {
  root.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-opt]');
    if (opt && root.contains(opt)) {
      if (opt.getAttribute('aria-disabled') === 'true') return;
      if (getQ().t === 'mcqm') h.toggle && h.toggle(opt.dataset.opt);
      else h.select && h.select(opt.dataset.opt);
      return;
    }
    const act = e.target.closest('[data-act]');
    if (act && root.contains(act)) {
      if (act.dataset.act === 'check') h.check && h.check();
      if (act.dataset.act === 'reveal') h.reveal && h.reveal();
      return;
    }
    const s = e.target.closest('[data-self]');
    if (s && h.self) h.self(s.dataset.self);
  });
  root.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-int]');
    if (!inp) return;
    const clean = inp.value.replace(/[^0-9.\-]/g, '').replace(/(?!^)-/g, '').replace(/(\..*)\./g, '$1');
    if (clean !== inp.value) inp.value = clean;
    const btn = root.querySelector('[data-act="check"]');
    if (btn) btn.disabled = !clean || clean === '-' || clean === '.';
    h.intInput && h.intInput(clean);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-int]')) {
      e.preventDefault();
      const btn = root.querySelector('[data-act="check"]');
      if (btn && !btn.disabled) h.check && h.check();
    }
  });
}
