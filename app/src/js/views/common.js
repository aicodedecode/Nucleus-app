import { html, raw, icon, esc } from '../ui.js';
import * as store from '../store.js';

export const EXAM_ORDER = ['neet', 'jee-main', 'jee-adv', 'cbse12', 'cbse10'];

/**
 * Screen header. back: the parent screen's hash; the button returns there through real history when the
 * previous screen is that parent (so it matches the hardware back button). crumbs: [[label, href]] shown above
 * the title on deep screens.
 */
export function topbar(title, { back = null, actions = '', sub = '', crumbs = null } = {}) {
  return html`<header class="top">
    ${back ? html`<a class="iconbtn back" href="${back}" data-back="${back}" aria-label="Back">${icon('left')}</a>` : ''}
    <div class="top-t">
      ${crumbs && crumbs.length ? html`<nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs.map(([l, h], i) => html`<li>${h ? html`<a href="${h}">${l}</a>` : html`<span>${l}</span>`}${i < crumbs.length - 1 ? html`<span class="cr-sep" aria-hidden="true">/</span>` : ''}</li>`)}</ol></nav>` : ''}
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
    ${ix.exams.map((e) => html`<button type="button" role="radio" class="pill ${e.id === selected ? 'on' : ''}" aria-checked="${String(e.id === selected)}" data-${name}="${e.id}">${e.name}</button>`)}
  </div>`;
}

export function progressBar(value, max, label) {
  const p = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return html`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" aria-label="${label || 'Progress'}"><span style="--w:${p / 100}"></span></div>`;
}

/** Skeleton placeholder shaped like the content that is coming. kind: list | cards | question | home | tiles */
export function loading(label = 'Loading', kind = 'list') {
  const line = (w, cls = '') => `<span class="sk-l ${cls}" style="width:${w}%"></span>`;
  let body = '';
  if (kind === 'question') {
    body = `<div class="card sk-card sk-q">${line(30, 'sm')}${line(96)}${line(88)}${line(60)}<div class="sk-opts">${[0, 1, 2, 3].map(() => `<span class="sk-opt"></span>`).join('')}</div></div>`;
  } else if (kind === 'cards') {
    body = `<div class="sk-grid">${[0, 1, 2, 3].map(() => `<div class="card sk-card">${line(40, 'sm')}${line(80)}${line(55, 'sm')}</div>`).join('')}</div>`;
  } else if (kind === 'home') {
    body = `<div class="sk-grid two"><div class="card sk-card sk-tall"><span class="sk-ring"></span><span class="sk-col">${line(60)}${line(80, 'sm')}${line(40, 'sm')}</span></div><div class="sk-grid">${[0, 1, 2, 3].map(() => `<div class="card sk-card">${line(40)}${line(70, 'sm')}</div>`).join('')}</div></div>`;
  } else if (kind === 'tiles') {
    body = `<div class="sk-grid">${[0, 1, 2, 3, 4, 5].map(() => `<div class="card sk-card">${line(50, 'sm')}${line(35)}</div>`).join('')}</div>`;
  } else {
    body = `<div class="sk-list">${[0, 1, 2, 3, 4].map(() => `<div class="card sk-card">${line(65)}${line(40, 'sm')}</div>`).join('')}</div>`;
  }
  return html`<div class="loading sk" role="status" aria-live="polite"><span class="sr-only">${label}…</span>${raw(body)}</div>`;
}

export function statTile(label, value, sub = '', { cu = true } = {}) {
  return html`<div class="tile"><span class="tile-l">${label}</span><span class="tile-v" ${cu ? raw('data-cu') : ''}>${value}</span>${sub ? html`<span class="tile-s">${sub}</span>` : ''}</div>`;
}

/** Friendly not-found screen with a way home. */
export function notFound(view, { title = 'Page not found', body = 'This link does not match anything in the app. It may be old, or the question bank may have changed.', back = '#/' } = {}) {
  view.innerHTML = html`<div class="page nf">
    <div class="empty">
      <span class="nf-ic">${icon('compass')}</span>
      <h1>${title}</h1>
      <p>${body}</p>
      <div class="row gap wrap center-row">
        <a class="btn primary" href="#/">${icon('home')}<span>Go to Home</span></a>
        ${back && back !== '#/' ? html`<a class="btn ghost" href="${back}">Go back</a>` : ''}
      </div>
    </div>
  </div>`.s;
}

export { esc };
