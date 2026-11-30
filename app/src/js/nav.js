// nav.js — navigation without a circular import on app.js.
// Every history entry the app creates carries {d: depth, id}. app.js stamps entries the browser created
// itself (plain <a href="#/..."> clicks), so depth always tells forward from back.

const STACK_KEY = 'nc-nav-stack';
let pendingPush = false;

export function stack() {
  try { return JSON.parse(sessionStorage.getItem(STACK_KEY) || '[]'); } catch (e) { return []; }
}
export function saveStack(s) {
  try { sessionStorage.setItem(STACK_KEY, JSON.stringify(s.slice(0, 200))); } catch (e) {}
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function depth() { const s = history.state; return s && typeof s.d === 'number' ? s.d : 0; }

/** Navigate to an app path. replace=true swaps the current entry (no new back step). */
export function go(path, replace = false) {
  const h = '#/' + String(path).replace(/^#?\/?/, '');
  const st = history.state && typeof history.state.d === 'number' ? history.state : { d: 0, id: newId() };
  if (replace || location.hash === h) {
    history.replaceState({ d: st.d, id: newId() }, '', h);
  } else {
    pendingPush = true;
    history.pushState({ d: st.d + 1, id: newId() }, '', h);
  }
  dispatchEvent(new HashChangeEvent('hashchange'));
}
/** Was the last route change started by go() as a new entry? (read once by the router) */
export function takePush() { const p = pendingPush; pendingPush = false; return p; }

/** Change the URL of the current entry without routing (e.g. moving between questions). Keeps the entry's state. */
export function replaceHash(h) {
  const st = history.state && typeof history.state.d === 'number' ? history.state : { d: 0, id: newId() };
  history.replaceState(st, '', h.startsWith('#') ? h : '#/' + h.replace(/^\/?/, ''));
  const s = stack();
  s[st.d] = location.hash;
  saveStack(s);
}

/** Back to `fallback` (an app hash like '#/pyq/neet'): uses the real history step when the previous entry is that
 *  screen, so the browser back button and this button agree; otherwise opens the fallback as a new entry. */
export function back(fallback) {
  const d = depth();
  const prev = d > 0 ? stack()[d - 1] : null;
  const pathOf = (h) => String(h || '').replace(/^#\/?/, '').split('?')[0].replace(/\/$/, '');
  if (prev && (!fallback || pathOf(prev) === pathOf(fallback))) {
    history.back();
    return;
  }
  go(String(fallback || '#/').replace(/^#\/?/, ''));
}

export function currentPath() {
  return decodeURIComponent(location.hash.replace(/^#\/?/, ''));
}
