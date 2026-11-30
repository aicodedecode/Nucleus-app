// app.js — boot, routing and the app shell.
import * as store from './store.js';
import * as data from './data.js';
import { go } from './nav.js';
import { applyTheme } from './theme.js';
import { $, $$, html, icon, esc, toast, fitMath, bindFitOnResize, expireToast } from './ui.js';
import { homeView } from './views/home.js';
import { pyqExamView, pyqChapterListView, pyqListView, pyqQuestionView, bookmarksView } from './views/pyq.js';
import { testsView, runnerView, resultView, reviewView } from './views/tests.js';
import { dashboardView } from './views/dashboard.js';
import { settingsView } from './views/settings.js';

const routes = [
  [/^$/, homeView, 'home'],
  [/^pyq$/, pyqExamView, 'pyq'],
  [/^pyq\/([\w-]+)$/, pyqChapterListView, 'pyq'],
  [/^pyq\/([\w-]+)\/([\w-]+)\/([\w-]+)$/, pyqListView, 'pyq'],
  [/^pyq\/([\w-]+)\/([\w-]+)\/([\w-]+)\/(\d+)$/, pyqQuestionView, 'pyq'],
  [/^bookmarks$/, bookmarksView, 'pyq'],
  [/^tests$/, testsView, 'tests'],
  [/^test$/, runnerView, 'tests'],
  [/^result\/([\w-]+)$/, resultView, 'tests'],
  [/^review\/([\w-]+)\/(\d+)$/, reviewView, 'tests'],
  [/^dash$/, dashboardView, 'dash'],
  [/^settings$/, settingsView, 'settings'],
];

let cleanup = null;
let navSeq = 0;

function parse() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [path, qs] = h.split('?');
  return { path: path.replace(/\/$/, ''), query: new URLSearchParams(qs || '') };
}

async function route() {
  const seq = ++navSeq;
  expireToast();
  const { path, query } = parse();
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  document.body.classList.remove('focus');
  const view = $('#view');
  let match = null;
  for (const [re, fn, tab] of routes) {
    const m = path.match(re);
    if (m) { match = { fn, tab, args: m.slice(1) }; break; }
  }
  if (!match) { go('', true); return; }
  setActiveTab(match.tab);
  const ctx = {
    query,
    isCurrent: () => seq === navSeq,
    setCleanup: (fn) => { if (seq === navSeq) cleanup = fn; else fn(); },
  };
  try {
    view.setAttribute('aria-busy', 'true');
    await match.fn(view, match.args, ctx);
  } catch (e) {
    if (seq !== navSeq) return;
    if (navigator.onLine) console.error(e);
    else console.warn('offline:', e.message);
    view.innerHTML = html`<div class="page"><div class="empty">
      ${icon(navigator.onLine ? 'info' : 'wifiOff')}
      <h2>${navigator.onLine ? 'Something went wrong' : 'You are offline'}</h2>
      <p>${navigator.onLine ? 'This page could not be loaded. Please try again.' : 'This chapter has not been opened before, so it is not saved for offline use yet. Connect to the internet and open it once.'}</p>
      <button class="btn primary" data-retry>Try again</button></div></div>`.s;
    $('[data-retry]', view).onclick = () => route();
  } finally {
    if (seq === navSeq) {
      view.removeAttribute('aria-busy');
      fitMath(view);
    }
  }
  if (seq === navSeq && !ctx.keepScroll) window.scrollTo(0, 0);
  const h1 = view.querySelector('h1');
  if (h1 && seq === navSeq && document.activeElement === document.body) h1.setAttribute('tabindex', '-1');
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
    ['dash', 'chart', 'Progress', 'dash'],
  ];
  const app = $('#app');
  app.innerHTML = html`
    <a class="skip" href="#view">Skip to content</a>
    <aside class="side" aria-label="Main">
      <a class="brand" href="#/">
        <img src="icons/mark-96.png" alt="" width="32" height="32">
        <span><b>Nucleus Classes</b><small>PYQ Practice</small></span>
      </a>
      <nav class="side-nav">
        ${tabs.map(([p, ic, label, tab]) => html`<a href="#/${p}" data-tab="${tab}">${icon(ic)}<span>${label}</span></a>`)}
        <a href="#/settings" data-tab="settings">${icon('gear')}<span>Settings</span></a>
      </nav>
      <p class="side-foot">nclive.in</p>
    </aside>
    <main id="view" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Main">
      ${tabs.map(([p, ic, label, tab]) => html`<a href="#/${p}" data-tab="${tab}">${icon(ic)}<span>${label}</span></a>`)}
    </nav>`.s;
}



async function boot() {
  await store.init();
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  shell();
  bindFitOnResize(() => $('#view'));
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
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            toast('An update is ready. It will apply next time you open the app.');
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
