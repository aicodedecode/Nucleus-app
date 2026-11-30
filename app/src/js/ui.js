// ui.js — tiny DOM helpers, icons, dialogs, formatting.

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Tagged template: escapes interpolations unless they are wrapped with raw(). */
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < vals.length) out += toHtml(vals[i]);
  });
  return new Raw(out);
}
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(String(s ?? ''));
function toHtml(v) {
  if (v == null || v === false) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(toHtml).join('');
  return esc(v);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- icons (24px grid, 1.75 stroke, drawn for this app)
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H19v-3"/><path d="M8 7h7M8 10.5h5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.54V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.54 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.54-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.54-1.1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.54V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.54 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/>',
  bookmark: '<path d="M6.5 3.5h11V21L12 17l-5.5 4z"/>',
  bookmarkOn: '<path d="M6.5 3.5h11V21L12 17l-5.5 4z" fill="currentColor"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
  streak: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2-4.5.3 1.6 1 2.6 2 3 0-3.2.5-6 1-8.5z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  rotate: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  wifiOff: '<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2.4-1.8M2 9.5a15 15 0 0 1 4.4-2.8M22 9.5A15 15 0 0 0 11 5.6"/><path d="M12 20h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  filter: '<path d="M4 5h16l-6 7.5V19l-4 2v-8.5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>',
  phone: '<path d="M6.6 3.5h2.6l1.4 4-2 1.4a12 12 0 0 0 6.5 6.5l1.4-2 4 1.4v2.6a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.5 3.5 5.3 3.5 8.5s-1.2 6-3.5 8.5c-2.3-2.5-3.5-5.3-3.5-8.5s1.2-6 3.5-8.5z"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.3h.01"/>',
  layers: '<path d="M12 3 2.5 8 12 13l9.5-5z"/><path d="M2.5 12 12 17l9.5-5M2.5 16 12 21l9.5-5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  trend: '<path d="M3.5 17 9 11.5l4 4L20.5 8"/><path d="M15 8h5.5v5.5"/>',
  pie: '<path d="M12 3.5v8.5h8.5A8.5 8.5 0 1 1 12 3.5z"/><path d="M15 3.8A8.5 8.5 0 0 1 20.2 9H15z"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5"/>',
  checkCircle: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  logout: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  zap: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',
  eraser: '<path d="M8.5 20H20M4.6 15.4l9.9-9.9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 19H8.2a2 2 0 0 1-1.4-.6l-2.2-2.2a.8.8 0 0 1 0-.8z"/><path d="m9 11 5 5"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  exit: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  vibrate: '<rect x="7" y="3.5" width="10" height="17" rx="2"/><path d="M3 9v6M21 9v6"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
};
export function icon(name, cls = '') {
  return raw(`<svg class="ic ${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name] || ''}</svg>`);
}

// ---------- formatting
export function pct(n, d) { return d ? Math.round((n / d) * 100) : 0; }
export function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
export function fmtSecShort(sec) {
  sec = Math.round(sec || 0);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60), s = sec % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}
export function fmtDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
export function fmtDateTime(ts) {
  const d = new Date(ts);
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
export function num(n) { return Number(n || 0).toLocaleString('en-IN'); }
export const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many || one + 's'}`;

export const TYPE_LABEL = { mcq: 'Single correct', mcqm: 'Multiple correct', int: 'Numerical', subj: 'Subjective', fib: 'Fill in the blank', tf: 'True / False' };
export function initials(name) {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '?';
  return ((w[0][0] || '') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
}

// ---------- toast (optionally with one action, e.g. Undo)
let toastTimer;
export function toast(msg, { action = null, ms = 0 } = {}) {
  let t = $('#toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    document.body.appendChild(t);
  }
  t.textContent = '';
  const span = document.createElement('span');
  span.textContent = msg;
  t.appendChild(span);
  t.classList.toggle('has-act', !!action);
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'toast-act';
    b.textContent = action.label;
    b.onclick = () => { hideToast(); try { action.fn(); } catch (e) { console.error(e); } };
    t.appendChild(b);
  }
  t.classList.add('show');
  const dur = ms || (action ? 5000 : 2600);
  t.dataset.at = String(Date.now());
  t.dataset.ms = String(dur);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, dur);
}
export function hideToast() {
  const t = document.getElementById('toast');
  if (t) t.classList.remove('show');
}
/** Hide a toast that has outlived its time (timers can be delayed while the app is in the background). */
export function expireToast() {
  const t = document.getElementById('toast');
  if (t && t.classList.contains('show') && Date.now() - Number(t.dataset.at || 0) > Number(t.dataset.ms || 2600)) t.classList.remove('show');
}

// ---------- motion helpers (all honour prefers-reduced-motion)
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Count numbers up from 0 on elements marked data-cu. Only the first number in the element's text changes,
 *  and the final text is exactly the original, so markup inside (units in <small>) is kept. */
export function countUp(root) {
  if (!root) return;
  const els = [...root.querySelectorAll('[data-cu]:not(.cu-done)')];
  if (!els.length) return;
  if (reducedMotion()) { els.forEach((e) => e.classList.add('cu-done')); return; }
  for (const el of els) {
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node = null, m = null;
    while (tw.nextNode()) { m = tw.currentNode.nodeValue.match(/-?\d[\d,]*(\.\d+)?/); if (m) { node = tw.currentNode; break; } }
    const target = m ? Number(m[0].replace(/,/g, '')) : NaN;
    if (!node || !Number.isFinite(target) || target === 0) { el.classList.add('cu-done'); continue; }
    const text = node.nodeValue;
    const dec = m[1] ? m[1].length - 1 : 0;
    const fmt = (v) => text.replace(m[0], dec ? v.toFixed(dec) : (m[0].includes(',') ? Math.round(v).toLocaleString('en-IN') : String(Math.round(v))));
    const t0 = performance.now(), dur = 450;
    el.classList.add('cu-run');
    const step = (now) => {
      if (!el.isConnected) return;
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      node.nodeValue = k >= 1 ? text : fmt(target * e);
      if (k < 1) requestAnimationFrame(step);
      else { el.classList.remove('cu-run'); el.classList.add('cu-done'); }
    };
    node.nodeValue = fmt(0);
    requestAnimationFrame(step);
  }
}

/** Slide new content in from the side it came from ('next' | 'prev'). */
export function slideIn(el, dir) {
  if (!el || reducedMotion()) return;
  el.classList.remove('slide-next', 'slide-prev');
  void el.offsetWidth;
  el.classList.add(dir === 'prev' ? 'slide-prev' : 'slide-next');
}

/** Short vibration on answer when the device supports it and the student has not turned it off. */
let hapticsOn = () => true;
export function setHapticsSource(fn) { hapticsOn = fn; }
export function haptic(kind) {
  try {
    if (!hapticsOn() || !navigator.vibrate) return;
    navigator.vibrate(kind === 'ok' ? 12 : kind === 'bad' ? [16, 50, 16] : 8);
  } catch (e) { /* not allowed before a user gesture on some browsers */ }
}

// ---------- tooltips for charts: hover, focus or tap any element with data-tip
let tipEl = null, tipFor = null;
function placeTip(target) {
  if (!tipEl) {
    tipEl = document.createElement('div');
    tipEl.id = 'tip';
    tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tipEl);
  }
  tipEl.textContent = target.getAttribute('data-tip');
  tipEl.classList.add('show');
  const r = target.getBoundingClientRect();
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  let x = r.left + r.width / 2 - w / 2;
  x = Math.max(8, Math.min(innerWidth - w - 8, x));
  let y = r.top - h - 8;
  if (y < 8) y = r.bottom + 8;
  tipEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  tipFor = target;
  target.classList.add('tip-on');
}
export function hideTip() {
  if (tipEl) tipEl.classList.remove('show');
  if (tipFor) tipFor.classList.remove('tip-on');
  tipFor = null;
}
let tipsBound = false;
export function bindTips() {
  if (tipsBound) return;
  tipsBound = true;
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) placeTip(t); else if (tipFor) hideTip();
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) { if (tipFor === t && e.pointerType !== 'mouse') hideTip(); else placeTip(t); }
    else if (tipFor) hideTip();
  });
  document.addEventListener('focusin', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) placeTip(t); else if (tipFor) hideTip(); });
  addEventListener('scroll', () => { if (tipFor) hideTip(); }, { passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && tipFor) hideTip(); });
}

// ---------- modal dialog (uses <dialog>)
const openDialogs = new Map();
let dlgSeq = 0;
export function dialog({ title, body, actions = [], wide = false, sheet = false, key = null }) {
  if (key && openDialogs.has(key)) return openDialogs.get(key);
  const p = new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'dlg' + (wide ? ' wide' : '') + (sheet ? ' sheet' : '');
    ++dlgSeq;
    if (title) d.setAttribute('aria-labelledby', 'dlg-t-' + dlgSeq);
    d.innerHTML = `<form method="dialog" class="dlg-in">
      ${title ? `<h2 class="dlg-title" id="dlg-t-${dlgSeq}">${esc(title)}</h2>` : ''}
      <div class="dlg-body">${body instanceof Raw ? body.s : body || ''}</div>
      ${actions.length ? `<div class="dlg-actions">${actions
        .map((a) => `<button class="btn ${a.kind || 'ghost'}" value="${esc(a.value)}">${esc(a.label)}</button>`)
        .join('')}</div>` : ''}
    </form>`;
    document.body.appendChild(d);
    d.addEventListener('close', () => {
      const v = d.returnValue;
      d.remove();
      resolve(v || null);
    });
    // a tap on the backdrop closes the dialog, except the second tap of a double tap that opened it
    const openedAt = Date.now();
    d.addEventListener('click', (e) => { if (e.target === d && Date.now() - openedAt > 400) d.close(''); });
    d.showModal();
    const first = d.querySelector('.dlg-actions .btn.primary') || d.querySelector('.dlg-actions .btn');
    if (first) first.focus();
    d._resolveWith = (v) => d.close(v);
  });
  if (key) { openDialogs.set(key, p); p.finally(() => openDialogs.delete(key)); }
  return p;
}
/** Close every open app dialog (used when the route changes). */
export function closeDialogs() { for (const d of document.querySelectorAll('dialog.dlg[open]')) d.close(''); }
export function confirmDialog(title, body, okLabel = 'Confirm', danger = false, { cancelLabel = 'Cancel', key = null } = {}) {
  return dialog({
    title, body, key: key || 'confirm:' + title,
    actions: [{ label: cancelLabel, value: 'cancel' }, { label: okLabel, value: 'ok', kind: danger ? 'danger' : 'primary' }],
  }).then((v) => v === 'ok');
}

// ---------- math layout: wide equations scroll inside themselves, never the page
export function fitMath(root) {
  if (!root) return;
  const run = () => {
    for (const t of root.querySelectorAll('table')) {
      if (!t.parentElement.classList.contains('tw')) {
        const w = document.createElement('div');
        w.className = 'tw';
        // a scrollable table must be reachable by keyboard
        w.tabIndex = 0;
        w.setAttribute('role', 'region');
        w.setAttribute('aria-label', 'Table, scrolls sideways');
        t.replaceWith(w);
        w.appendChild(t);
      }
    }
    for (const m of root.querySelectorAll('.m, .katex')) {
      if (m.closest('.katex-display') || m.closest('.snippet')) continue;
      const host = m.parentElement;
      if (!host) continue;
      m.classList.remove('wide', 'fit', 'more');
      const svg = m.classList.contains('m') ? m.querySelector(':scope > svg') : null;
      if (svg) svg.style.removeProperty('width');
      const avail = (m.closest('.qhtml, .opt-body, .sol') || host).clientWidth;
      const w = m.getBoundingClientRect().width;
      if (!avail || w <= avail + 1) continue;
      if (svg && w / avail <= 1.3) {
        // slightly too wide: scale the equation down to fit rather than scroll
        m.classList.add('fit');
        svg.style.width = '100%';
      } else {
        m.classList.add('wide', 'more');
        if (!m.hasAttribute('tabindex')) { m.tabIndex = 0; m.setAttribute('role', 'region'); m.setAttribute('aria-label', 'Equation, scrolls sideways'); }
        if (!m.dataset.sl) {
          m.dataset.sl = '1';
          m.addEventListener('scroll', () => m.classList.toggle('more', m.scrollLeft + m.clientWidth < m.scrollWidth - 2), { passive: true });
        }
      }
    }
  };
  requestAnimationFrame(run);
}
let fitBound = false;
export function bindFitOnResize(getRoot) {
  if (fitBound) return;
  fitBound = true;
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => fitMath(getRoot()), 150); });
}

// ---------- swipe (with a small drag that follows the finger)
export function onSwipe(el, { left, right }) {
  let x0 = null, y0 = null, t0 = 0, blocked = false, dragging = false;
  const reset = () => { el.style.transform = ''; el.classList.remove('dragging'); dragging = false; };
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { x0 = null; return; }
    const tgt = e.target;
    blocked = !!(tgt.closest && tgt.closest('.wide, .tw, .katex-display, .md, input, textarea, .scroll-x, img'));
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (x0 == null || blocked || reducedMotion()) return;
    const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
    if (!dragging && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.8) { dragging = true; el.classList.add('dragging'); }
    if (dragging) el.style.transform = `translateX(${Math.max(-60, Math.min(60, dx * 0.35))}px)`;
  }, { passive: true });
  el.addEventListener('touchcancel', () => { x0 = null; reset(); }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (x0 == null || blocked) { reset(); return; }
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    reset();
    if (Date.now() - t0 > 700) return;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) {
      if (dx < 0 && left) left();
      if (dx > 0 && right) right();
    }
  }, { passive: true });
}

/** Keyboard shortcut help (desktop). groups: [[title, [[keys, what], ...]], ...] */
export function shortcutsDialog(groups) {
  const body = raw(groups.map(([t, rows]) => `<h3 class="kb-h">${esc(t)}</h3><dl class="kb">${rows.map(([k, w]) => `<div><dt>${k.split(' ').map((x) => `<kbd>${esc(x)}</kbd>`).join(' ')}</dt><dd>${esc(w)}</dd></div>`).join('')}</dl>`).join(''));
  return dialog({ title: 'Keyboard shortcuts', body, key: 'shortcuts', actions: [{ label: 'Close', value: 'close', kind: 'primary' }] });
}

export function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Scroll each horizontal chip row so its selected chip is visible. */
export function revealSelected(root) {
  if (!root) return;
  for (const sc of root.querySelectorAll('.scroll-x')) {
    const on = sc.querySelector('.on, [aria-selected="true"], [aria-checked="true"]');
    if (!on) continue;
    const l = on.offsetLeft - sc.offsetLeft, r = l + on.offsetWidth;
    if (r > sc.scrollLeft + sc.clientWidth || l < sc.scrollLeft) sc.scrollLeft = Math.max(0, l - 24);
  }
}

export const SHORTCUTS = {
  practice: [['Practice', [['A B C D', 'Choose an option (or 1 2 3 4)'], ['→', 'Next question'], ['←', 'Previous question'], ['S', 'Show the solution'], ['B', 'Bookmark'], ['?', 'Show these shortcuts']]]],
  runner: [['Test', [['A B C D', 'Choose an option (or 1 2 3 4)'], ['→', 'Save and next'], ['←', 'Previous question'], ['M', 'Mark for review and next'], ['?', 'Show these shortcuts']]]],
};

