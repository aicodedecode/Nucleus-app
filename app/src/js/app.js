// app.js — boot, routing and the app shell.
import * as store from './store.js';
import * as data from './data.js';
import { go, takePush, stack, saveStack, newId, back as navBack } from './nav.js';
import { applyTheme } from './theme.js';
import { $, $$, html, icon, esc, toast, fitMath, bindFitOnResize, expireToast, initials, revealSelected, countUp, bindTips, hideTip, closeDialogs, setHapticsSource, shortcutsDialog, SHORTCUTS } from './ui.js';
import { notFound } from './views/common.js';
import { homeView } from './views/home.js';
import { pyqExamView, pyqChapterListView, pyqListView, pyqQuestionView, bookmarksView } from './views/pyq.js';
import { testsView, instructionsView, customTestView, runnerView, resultView, reviewView } from './views/tests.js';
import { dashboardView } from './views/dashboard.js';
import { settingsView } from './views/settings.js';
import { landingView } from './views/landing.js';
import { onboardView } from './views/onboard.js';

// [pattern, view, active tab, bare (no app chrome)]
const routes = [
  [/^welcome$/, landingView, null, true],
  [/^start$/, onboardView, null, true],
  [/^$/, homeView, 'home'],
  [/^pyq$/, pyqExamView, 'pyq'],
  [/^pyq\/([\w-]+)$/, pyqChapterListView, 'pyq'],
  [/^pyq\/([\w-]+)\/([\w-]+)\/([\w-]+)$/, pyqListView, 'pyq'],
  [/^pyq\/([\w-]+)\/([\w-]+)\/([\w-]+)\/(\d+)$/, pyqQuestionView, 'pyq'],
  [/^bookmarks$/, bookmarksView, 'bookmarks'],
  [/^tests$/, testsView, 'tests'],
  [/^instructions$/, instructionsView, 'tests'],
  [/^custom-test$/, customTestView, 'tests'],
  [/^test$/, runnerView, 'tests'],
  [/^result\/([\w-]+)$/, resultView, 'tests'],
  [/^review\/([\w-]+)\/(\d+)$/, reviewView, 'tests'],
  [/^dash$/, dashboardView, 'dash'],
  [/^profile$/, settingsView, 'profile'],
  [/^settings$/, settingsView, 'profile'],
];

let cleanup = null;
let guard = null;          // set by a view that must confirm before the student leaves it (the test runner)
let navSeq = 0;
let curDepth = 0;
let curId = null;
let curHash = location.hash;
const SCROLL_KEY = 'nc-scroll';
history.scrollRestoration = 'manual';

function scrolls() { try { return JSON.parse(sessionStorage.getItem(SCROLL_KEY) || '{}'); } catch (e) { return {}; } }
function saveScroll() {
  if (!curId) return;
  const m = scrolls();
  m[curId] = Math.round(scrollY);
  const keys = Object.keys(m);
  if (keys.length > 80) delete m[keys[0]];
  try { sessionStorage.setItem(SCROLL_KEY, JSON.stringify(m)); } catch (e) {}
}

function parse() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [path, qs] = h.split('?');
  return { path: path.replace(/\/$/, ''), query: new URLSearchParams(qs || '') };
}

async function route() {
  // 1. a view may refuse to be left (e.g. a running test): put the URL back and ask first
  if (guard && location.hash !== curHash) {
    const target = location.hash;
    const st = history.state;
    const wasPop = !!(st && typeof st.d === 'number' && st.d < curDepth);
    const prevState = { d: curDepth, id: curId };
    if (wasPop) history.pushState(prevState, '', curHash);
    else history.replaceState(prevState, '', curHash);
    takePush();
    const g = guard;
    const ok = await g(target);
    if (!ok || guard !== g) return;
    guard = null;
    go(target.replace(/^#\/?/, ''), wasPop);
    return;
  }
  const seq = ++navSeq;
  expireToast();
  hideTip();
  closeDialogs();

  // 2. history bookkeeping: depth tells forward from back; each entry gets an id for its scroll position
  const pushed = takePush();
  let st = history.state;
  const prevDepth = curDepth;
  let isPop = false;
  if (!st || typeof st.d !== 'number') {
    st = { d: curId == null ? 0 : curDepth + 1, id: newId() };
    history.replaceState(st, '', location.hash || '#/');
  } else if (!pushed && st.id !== curId) {
    isPop = true;
  }
  if (curId && st.id !== curId) saveScroll();
  curDepth = st.d;
  curId = st.id;
  curHash = location.hash;
  const stk = stack();
  stk[curDepth] = location.hash;
  stk.length = curDepth + 1;
  saveStack(stk);
  document.documentElement.dataset.nav = isPop && curDepth < prevDepth ? 'back' : 'fwd';

  const { path, query } = parse();
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  guard = null;
  document.body.classList.remove('focus');
  const view = $('#view');
  let match = null;
  for (const [re, fn, tab, bare] of routes) {
    const m = path.match(re);
    if (m) { match = { fn, tab, bare: !!bare, args: m.slice(1) }; break; }
  }
  if (!match) match = { fn: notFoundView, tab: null, bare: false, args: [] };
  document.body.classList.toggle('bare', match.bare);
  setActiveTab(match.tab);
  updateUserChip();
  const ctx = {
    query,
    isPop,
    isCurrent: () => seq === navSeq,
    setCleanup: (fn) => { if (seq === navSeq) cleanup = fn; else fn(); },
    setGuard: (fn) => { if (seq === navSeq) guard = fn; },
  };
  try {
    view.setAttribute('aria-busy', 'true');
    if (!isPop) window.scrollTo(0, 0);
    await match.fn(view, match.args, ctx);
  } catch (e) {
    if (seq !== navSeq) return;
    if (navigator.onLine) console.error(e);
    else console.warn('offline:', e.message);
    view.innerHTML = html`<div class="page"><div class="empty">
      ${icon(navigator.onLine ? 'info' : 'wifiOff')}
      <h2>${navigator.onLine ? 'Something went wrong' : 'You are offline'}</h2>
      <p>${navigator.onLine ? 'This page could not be loaded. Check your connection and try again.' : 'This chapter has not been opened before, so it is not saved for offline use yet. Connect to the internet and open it once.'}</p>
      <div class="row gap wrap center-row"><button class="btn primary" data-retry>Try again</button><a class="btn ghost" href="#/">Go to Home</a></div></div></div>`.s;
    $('[data-retry]', view).onclick = () => route();
  } finally {
    if (seq === navSeq) {
      view.removeAttribute('aria-busy');
      fitMath(view);
      revealSelected(view);
      countUp(view);
    }
  }
  if (seq !== navSeq) return;
  if (isPop) {
    const y = scrolls()[curId];
    if (y) restoreScroll(y, seq);
  } else if (!ctx.keepScroll) window.scrollTo(0, 0);
  const h1 = view.querySelector('h1');
  if (h1 && document.activeElement === document.body) h1.setAttribute('tabindex', '-1');
}

/** Return to a saved scroll position, retrying briefly while late content (math, figures) grows the page.
 *  Stops as soon as the student scrolls or touches the screen. */
function restoreScroll(y, seq) {
  let tries = 0, stop = false;
  const cancel = () => { stop = true; };
  addEventListener('wheel', cancel, { once: true, passive: true });
  addEventListener('touchstart', cancel, { once: true, passive: true });
  addEventListener('keydown', cancel, { once: true });
  const step = () => {
    if (stop || seq !== navSeq) return;
    window.scrollTo(0, y);
    if (Math.abs(scrollY - y) > 2 && ++tries < 20) setTimeout(step, 50);
  };
  step();
}

async function notFoundView(view) {
  notFound(view);
}

function setActiveTab(tab) {
  for (const a of $$('[data-tab]')) {
    const on = a.dataset.tab === tab;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

function shell() {
  const tabs = [
    ['', 'home', 'Home', 'home'],
    ['pyq', 'book', 'PYQs', 'pyq'],
    ['tests', 'timer', 'Tests', 'tests'],
    ['dash', 'chart', 'Analytics', 'dash'],
  ];
  const tabLink = ([p, ic, label, tab]) => html`<a href="#/${p}" data-tab="${tab}">${icon(ic)}<span>${label}</span></a>`;
  const app = $('#app');
  app.innerHTML = html`
    <a class="skip" href="#view">Skip to content</a>
    <aside class="side" aria-label="Main">
      <a class="brand" href="#/">
        <img src="icons/mark-96.png" alt="" width="36" height="36">
        <span><b>Nucleus Classes</b><small>PYQ Practice</small></span>
      </a>
      <nav class="side-nav">
        ${tabs.map(tabLink)}
        <a href="#/bookmarks" data-tab="bookmarks">${icon('bookmark')}<span>Bookmarks</span></a>
        <a href="#/profile" data-tab="profile">${icon('user')}<span>Profile</span></a>
      </nav>
      <div class="side-foot">
        <button type="button" class="side-theme" data-theme-toggle aria-label="Switch between light and dark">${icon('moon')}<span>Dark mode</span></button>
        <a class="side-user" href="#/profile" data-userchip></a>
      </div>
    </aside>
    <main id="view" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Main">
      ${tabs.map(tabLink)}
      <a href="#/profile" data-tab="profile">${icon('user')}<span>Profile</span></a>
    </nav>`.s;
  $('[data-theme-toggle]').onclick = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    store.setPref('theme', dark ? 'light' : 'dark');
    applyTheme();
    updateThemeBtn();
  };
  updateThemeBtn();
}
function updateThemeBtn() {
  const b = $('[data-theme-toggle]');
  if (!b) return;
  const dark = document.documentElement.dataset.theme === 'dark';
  b.innerHTML = html`${icon(dark ? 'sun' : 'moon')}<span>${dark ? 'Light mode' : 'Dark mode'}</span>`.s;
}
function updateUserChip() {
  const el = $('[data-userchip]');
  if (!el) return;
  const p = store.getProfile();
  el.innerHTML = html`<span class="avatar sm" aria-hidden="true">${initials(p && p.name)}</span><span class="su-t"><b>${p && p.name ? p.name : 'Set up profile'}</b><small>${p && p.cls ? p.cls : 'Nucleus Classes'}</small></span>`.s;
}

async function boot() {
  await store.init();
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  shell();
  store.onChange((k) => { if (k === 'profile' || k === 'import' || k === 'external') updateUserChip(); if (k === 'prefs') updateThemeBtn(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateThemeBtn);
  bindFitOnResize(() => $('#view'));
  bindTips();
  setHapticsSource(() => store.getPref('haptics') !== false);
  // In-app back buttons follow real history when the previous screen is their parent; links marked
  // data-replace (e.g. moving between solutions) replace the entry so Back leaves the whole sequence.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && guard && a.getAttribute('href') !== location.hash && !a.closest('dialog')) {
      // leaving a guarded screen through a link: ask first, then go
      e.preventDefault();
      const g = guard, href = a.getAttribute('href');
      g(href).then((ok) => { if (ok && guard === g) { guard = null; go(href.replace(/^#\/?/, '')); } });
      return;
    }
    const b = e.target.closest && e.target.closest('a[data-back]');
    if (b) { e.preventDefault(); navBack(b.getAttribute('data-back')); return; }
    const r = e.target.closest && e.target.closest('a[data-replace]');
    if (r) { e.preventDefault(); go(r.getAttribute('href').replace(/^#\/?/, ''), true); return; }
    // tapping the tab of the screen you are on scrolls it back to the top
    const t = e.target.closest && e.target.closest('a[data-tab]');
    if (t && t.getAttribute('href') === location.hash) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '?' && !e.target.closest('input, textarea, select, dialog') && document.body.dataset.keys) {
      e.preventDefault();
      const kind = document.body.dataset.keys;
      shortcutsDialog(SHORTCUTS[kind] || SHORTCUTS.practice);
    }
  });
  // A figure that cannot load (offline, or removed at the source) is replaced by a short note.
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.closest('.qhtml, .opt-body') || img.dataset.failed) return;
    img.dataset.failed = '1';
    const note = document.createElement('span');
    note.className = 'img-fail';
    note.textContent = navigator.onLine ? 'Figure could not be loaded.' : 'Figure not available offline. It loads when you are back online.';
    img.replaceWith(note);
  }, true);
  addEventListener('hashchange', route);
  await route();
  // Warm the index for offline use.
  data.index().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      reg.update().catch(() => {});
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'activated' && hadController && !reloaded) {
            // a new version took over: reload once so code and question data always match
            reloaded = true;
            store.flush().finally(() => location.reload());
          }
        });
      });
    }).catch((e) => console.warn('SW registration failed', e));
  }
  addEventListener('offline', () => toast('You are offline. Chapters you have opened still work.'));
}

boot().catch((e) => {
  console.error(e);
  document.getElementById('app').innerHTML = '<div class="page"><div class="empty"><h2>Could not start</h2><p>' + esc(e.message) + '</p></div></div>';
});
