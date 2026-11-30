// onboard.js — first-run profile setup, plus the profile form shared with the profile page.
import * as data from '../data.js';
import * as store from '../store.js';
import { go } from '../nav.js';
import { html, raw, icon, $, $$, num, toast } from '../ui.js';
import { EXAM_ORDER } from './common.js';

export const CLASSES = ['Class 9', 'Class 10', 'Class 11', 'Class 12', 'Dropper'];
const EXAM_FOR_CLASS = { 'Class 9': 'cbse10', 'Class 10': 'cbse10' };

export function cleanPhone(v) {
  const d = String(v || '').replace(/[^\d+]/g, '');
  return d;
}
export function phoneValid(v) {
  if (!v) return true;
  const d = v.replace(/\D/g, '');
  const local = d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d;
  return /^[6-9]\d{9}$/.test(local);
}

/** Field markup. step: 1 | 2 | 3 | 'all' */
export function profileFields(ix, p, exam, step = 'all') {
  const exams = EXAM_ORDER.map((id) => ix.exams.find((e) => e.id === id)).filter(Boolean);
  const s1 = html`
    <label class="field"><span class="lbl">Full name <span class="req" aria-hidden="true">*</span></span>
      <input class="input" name="name" autocomplete="name" maxlength="60" required value="${p.name || ''}" placeholder="As you want it on your profile">
      <span class="err" data-err="name" hidden>Please enter your name.</span></label>
    <div class="field"><span class="lbl" id="l-cls">Class <span class="req" aria-hidden="true">*</span></span>
      <div class="chips" role="radiogroup" aria-labelledby="l-cls">${CLASSES.map((c) => html`<button type="button" role="radio" class="chip ${p.cls === c ? 'on' : ''}" aria-checked="${String(p.cls === c)}" data-cls="${c}">${c}</button>`)}</div>
      <span class="err" data-err="cls" hidden>Please choose your class.</span></div>`;
  const s2 = html`
    <div class="field"><span class="lbl" id="l-ex">Target exam <span class="req" aria-hidden="true">*</span></span>
      <div class="exam-pick" role="radiogroup" aria-labelledby="l-ex">${exams.map((e) => html`<button type="button" role="radio" class="ep ${exam === e.id ? 'on' : ''}" aria-checked="${String(exam === e.id)}" data-ex="${e.id}">
        <b>${e.name}</b><small>${num(e.n)} questions</small><span class="ep-check" aria-hidden="true">${icon('check')}</span></button>`)}</div>
      <span class="err" data-err="exam" hidden>Please choose the exam you are preparing for.</span></div>
    <label class="field"><span class="lbl">Batch <span class="opt-t">optional</span></span>
      <input class="input" name="batch" maxlength="40" value="${p.batch || ''}" placeholder="For example: NEET 2027 Morning"></label>`;
  const s3 = html`
    <label class="field"><span class="lbl">City <span class="opt-t">optional</span></span>
      <input class="input" name="city" autocomplete="address-level2" maxlength="40" value="${p.city || ''}" placeholder="For example: Delhi"></label>
    <div class="grid2">
      <label class="field"><span class="lbl">Roll number <span class="opt-t">optional</span></span>
        <input class="input" name="roll" maxlength="20" value="${p.roll || ''}" autocomplete="off"></label>
      <label class="field"><span class="lbl">Phone <span class="opt-t">optional</span></span>
        <input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" value="${p.phone || ''}" placeholder="10-digit mobile">
        <span class="err" data-err="phone" hidden>Enter a 10-digit Indian mobile number.</span></label>
    </div>`;
  if (step === 1) return s1;
  if (step === 2) return s2;
  if (step === 3) return s3;
  return html`${s1}${s2}${s3}`;
}

/** Wires chip groups inside root; state is {cls, exam}. */
export function bindProfileFields(root, st) {
  root.addEventListener('click', (e) => {
    const c = e.target.closest('[data-cls]');
    if (c) {
      st.cls = c.dataset.cls;
      $$('[data-cls]', root).forEach((b) => { const on = b === c; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
      if (!st.examTouched && EXAM_FOR_CLASS[st.cls]) st.exam = EXAM_FOR_CLASS[st.cls];
      hideErr(root, 'cls');
    }
    const x = e.target.closest('[data-ex]');
    if (x) {
      st.exam = x.dataset.ex;
      st.examTouched = true;
      $$('[data-ex]', root).forEach((b) => { const on = b === x; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
      hideErr(root, 'exam');
    }
  });
  root.addEventListener('input', (e) => { if (e.target.name) hideErr(root, e.target.name); });
}
function hideErr(root, k) { const el = $(`[data-err="${k}"]`, root); if (el) el.hidden = true; }
function showErr(root, k) {
  const el = $(`[data-err="${k}"]`, root);
  if (el) el.hidden = false;
  const inp = $(`[name="${k}"]`, root) || $(`[data-${k === 'cls' ? 'cls' : 'ex'}]`, root);
  if (inp) inp.focus();
}
/** Validates the fields present in root. Returns the values or null. */
export function readProfile(root, st) {
  const v = (n) => { const el = $(`[name="${n}"]`, root); return el ? el.value.trim() : undefined; };
  const out = {};
  for (const n of ['name', 'batch', 'city', 'roll', 'phone']) { const x = v(n); if (x !== undefined) out[n] = x; }
  if ('name' in out && !out.name) { showErr(root, 'name'); return null; }
  if ($('[data-cls]', root) && !st.cls) { showErr(root, 'cls'); return null; }
  if ($('[data-ex]', root) && !st.exam) { showErr(root, 'exam'); return null; }
  if ('phone' in out && !phoneValid(out.phone)) { showErr(root, 'phone'); return null; }
  if ('phone' in out) out.phone = cleanPhone(out.phone);
  if ($('[data-cls]', root)) out.cls = st.cls;
  return out;
}

const STEPS = [
  ['About you', 'Tell us who is practising.'],
  ['Your target', 'We set up your home screen and tests for this exam. You can switch any time.'],
  ['A few details', 'Optional. They help your teachers identify you when accounts are added.'],
];

export async function onboardView(view, _a, ctx) {
  const ix = await data.index();
  if (!ctx.isCurrent()) return;
  const draft = Object.assign({}, store.getProfile() || {});
  const st = { cls: draft.cls || null, exam: store.getPref('exam') || null, examTouched: !!store.getPref('exam') };
  let step = 1;

  const render = () => {
    view.innerHTML = html`<div class="onb">
      <header class="onb-head">
        <a class="ln-brand" href="#/welcome" aria-label="Back to the Nucleus Classes home page"><img src="icons/mark-96.png" alt="" width="32" height="32"><span><b>Nucleus Classes</b><small>PYQ Practice</small></span></a>
        <span class="muted small">Step ${step} of 3</span>
      </header>
      <main class="onb-card card">
        <ol class="stepper" aria-label="Progress">${STEPS.map(([l], k) => html`<li class="${k + 1 < step ? 'done' : k + 1 === step ? 'on' : ''}" ${k + 1 === step ? raw('aria-current="step"') : ''}><span class="sp-dot">${k + 1 < step ? icon('check') : k + 1}</span><span class="sp-l">${l}</span></li>`)}</ol>
        <h1 class="onb-h">${STEPS[step - 1][0]}</h1>
        <p class="muted">${STEPS[step - 1][1]}</p>
        <form class="onb-form" data-form novalidate>
          ${profileFields(ix, draft, st.exam, step)}
          <div class="onb-actions">
            ${step > 1 ? html`<button type="button" class="btn ghost" data-back>${icon('left')}<span>Back</span></button>` : html`<a class="btn ghost" href="#/welcome">Cancel</a>`}
            ${step === 3 ? html`<button type="button" class="btn ghost" data-skip>Skip</button>` : ''}
            <button type="submit" class="btn primary" data-nextstep><span>${step === 3 ? 'Finish' : 'Continue'}</span>${icon('right')}</button>
          </div>
        </form>
      </main>
      <p class="onb-note muted small">${icon('info')}<span>Your profile and progress are saved on this device only.</span></p>
    </div>`.s;
    const form = $('[data-form]', view);
    bindProfileFields(form, st);
    const first = $('input', form);
    if (first && !first.value) first.focus({ preventScroll: true });
    form.onsubmit = (e) => {
      e.preventDefault();
      const vals = readProfile(form, st);
      if (!vals) return;
      Object.assign(draft, vals);
      if (step < 3) { step++; render(); return; }
      finish();
    };
    const back = $('[data-back]', view);
    if (back) back.onclick = () => { Object.assign(draft, readLoose(form)); step--; render(); };
    const skip = $('[data-skip]', view);
    if (skip) skip.onclick = () => finish();
  };
  const readLoose = (form) => {
    const o = {};
    for (const el of $$('input[name]', form)) o[el.name] = el.value.trim();
    return o;
  };
  const finish = () => {
    store.saveProfile({ name: draft.name, cls: st.cls, batch: draft.batch || '', city: draft.city || '', roll: draft.roll || '', phone: draft.phone || '' });
    store.setPref('exam', st.exam);
    toast(`Welcome, ${draft.name.split(' ')[0]}. Your profile is ready.`);
    go('', true);
  };
  render();
}
