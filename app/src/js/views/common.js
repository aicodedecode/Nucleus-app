import { html, raw, icon, esc } from '../ui.js';
import * as store from '../store.js';

export const EXAM_ORDER = ['neet', 'jee-main', 'jee-adv', 'cbse12', 'cbse10'];

export function topbar(title, { back = null, actions = '', sub = '' } = {}) {
  return html`<header class="top">
    ${back ? html`<a class="iconbtn" href="${back}" aria-label="Back">${icon('left')}</a>` : ''}
    <div class="top-t">
      <h1>${title}</h1>
      ${sub ? html`<p class="top-sub">${sub}</p>` : ''}
    </div>
    <div class="top-a">${raw(actions)}</div>
  </header>`;
}

export function currentExam(ix) {
  let e = store.getPref('exam');
  if (!e || !ix.exams.some((x) => x.id === e)) e = null;
  return e;
}

export function examPicker(ix, selected, { name = 'exam' } = {}) {
  return html`<div class="seg pills scroll-x" role="radiogroup" aria-label="Exam">
    ${ix.exams.map((e) => html`<button type="button" role="radio" class="pill ${e.id === selected ? 'on' : ''}" aria-checked="${e.id === selected}" data-${name}="${e.id}">${e.name}</button>`)}
  </div>`;
}

export function progressBar(value, max, label) {
  const p = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return html`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" aria-label="${label || 'Progress'}"><span style="width:${p}%"></span></div>`;
}

export function loading(label = 'Loading') {
  return html`<div class="loading" role="status"><span class="spin" aria-hidden="true"></span><span>${label}…</span></div>`;
}

export function statTile(label, value, sub = '') {
  return html`<div class="tile"><span class="tile-l">${label}</span><span class="tile-v">${value}</span>${sub ? html`<span class="tile-s">${sub}</span>` : ''}</div>`;
}
