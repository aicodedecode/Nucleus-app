import * as store from '../store.js';
import * as data from '../data.js';
import { html, icon, $, $$, toast, confirmDialog, num } from '../ui.js';
import { topbar } from './common.js';
import { applyTheme } from '../theme.js';

export async function settingsView(view) {
  const ix = await data.index().catch(() => null);
  const render = () => {
    const theme = store.getPref('theme') || 'system';
    const attempts = Object.keys(store.allAttempts()).length;
    view.innerHTML = html`<div class="page">
      ${topbar('Settings', { back: '#/' })}
      <section class="card form" aria-labelledby="h-app">
        <h2 id="h-app" class="h-card">Appearance</h2>
        <div class="seg" role="radiogroup" aria-label="Theme">
          ${[['system', 'monitor', 'System'], ['light', 'sun', 'Light'], ['dark', 'moon', 'Dark']].map(([v, ic, l]) => html`<button type="button" role="radio" class="seg-b ${theme === v ? 'on' : ''}" aria-checked="${theme === v}" data-theme="${v}">${icon(ic)}<span>${l}</span></button>`)}
        </div>
      </section>

      <section class="card form" aria-labelledby="h-data">
        <h2 id="h-data" class="h-card">Your progress</h2>
        <p class="muted small">Progress is saved on this device only: ${num(attempts)} answered questions, ${num(store.tests().length)} tests, ${num(Object.keys(store.bookmarks()).length)} bookmarks. Export a backup to move it to another phone or browser.</p>
        <div class="stack">
          <button type="button" class="btn ghost block-l" data-export>${icon('download')}<span>Export progress</span></button>
          <label class="btn ghost block-l file">${icon('upload')}<span>Import progress</span><input type="file" accept="application/json,.json" data-import class="sr-only"></label>
          <button type="button" class="btn ghost block-l danger-t" data-reset>${icon('trash')}<span>Reset all progress</span></button>
        </div>
      </section>

      <section class="card form" aria-labelledby="h-about">
        <h2 id="h-about" class="h-card">About</h2>
        <p class="small">Nucleus Classes, North East Delhi · NEET, JEE and CBSE coaching. <a href="https://nclive.in" target="_blank" rel="noopener">nclive.in</a></p>
        ${ix ? html`<ul class="kv small">${ix.exams.map((e) => html`<li><span>${e.full}</span><b>${num(e.n)} questions</b></li>`)}</ul>
        <p class="muted small">Answer keys are shown only where the source states them. Questions without a verified key are left out of timed tests. Data version ${ix.version}.</p>` : ''}
      </section>
    </div>`.s;

    $$('[data-theme]', view).forEach((b) => (b.onclick = () => { store.setPref('theme', b.dataset.theme); applyTheme(); render(); }));
    $('[data-export]', view).onclick = () => {
      const blob = new Blob([store.exportData()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `nucleus-progress-${store.today()}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      toast('Progress exported');
    };
    $('[data-import]', view).onchange = async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const ok = await confirmDialog('Import progress?', 'This replaces the progress on this device with the file you chose.', 'Import', true);
      if (!ok) return;
      try {
        await store.importData(await file.text());
        applyTheme();
        toast('Progress imported');
        render();
      } catch (err) {
        toast(err.message || 'That file could not be imported.');
      }
    };
    $('[data-reset]', view).onclick = async () => {
      const ok = await confirmDialog('Reset all progress?', 'Answers, tests, bookmarks and streak on this device will be deleted. Export a backup first if you might need it.', 'Reset', true);
      if (!ok) return;
      await store.reset();
      toast('Progress reset');
      render();
    };
  };
  render();
}
