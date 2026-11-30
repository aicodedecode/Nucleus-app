// nav.js — navigation without a circular import on app.js
export function go(path, replace = false) {
  const h = '#/' + String(path).replace(/^#?\/?/, '');
  if (replace || location.hash === h) {
    history.replaceState(null, '', h);
    dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = h;
  }
}
export function currentPath() {
  return decodeURIComponent(location.hash.replace(/^#\/?/, ''));
}
