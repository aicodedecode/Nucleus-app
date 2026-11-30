// settings.js — the student's profile page: details, daily goal, appearance, data, reports, about.
import * as store from '../store.js';
import * as data from '../data.js';
import { html, icon, $, $$, toast, confirmDialog, num, plural, initials, fmtDate, shortcutsDialog, SHORTCUTS, haptic } from '../ui.js';
import { topbar } from './common.js';
import { applyTheme } from '../theme.js';
import { profileFields, bindProfileFields, readProfile } from './onboard.js';
import { CONTACT } from './landing.js';
import { downloadJSON, downloadCSV } from './dashboard.js';

const GOALS = [10, 20, 30, 50, 100];
const REASON_LABEL = { key: 'Answer key looks wrong', incomplete: 'Question or options incomplete', figure: 'Figure missing or unreadable', solution: 'Solution wrong or missing', math: 'Equation not displaying properly', other: 'Something else' };

export async function settingsView(view, _a, ctx) {
  const ix = await data.index().catch(() => null);
  if (ctx && !ctx.isCurrent()) return;
  let editing = !!(ctx && ctx.query.get('edit')) || !store.hasProfile();

  const render = () => {
    const theme = store.getPref('theme') || 'system';
    const goal = store.getPref('goal') || 20;
    const haptics = store.getPref('haptics') !== false;
    const p = store.getProfile() || {};
    const examId = store.getPref('exam');
    const ex = ix && ix.exams.find((e) => e.id === examId);
    const attempts = Object.keys(store.allAttempts()).length;
    const reps = Object.entries(store.reports()).sort((a, b) => b[1].ts - a[1].ts);
    const st = { cls: p.cls || null, exam: examId, examTouched: true };

    view.innerHTML = html`<div class="page profile">
      ${topbar('Profile')}
      <section class="card prof-card">
        <span class="avatar xl" aria-hidden="true">${initials(p.name)}</span>
        <div class="pc-t">
          <h2>${p.name || 'Student'}</h2>
          <p>${[p.cls, ex ? `Target: ${ex.full}` : null].filter(Boolean).join(' · ') || 'Set up your profile'}</p>
          <ul class="pc-meta">
            ${p.batch ? html`<li>${icon('layers')}<span>${p.batch}</span></li>` : ''}
            ${p.roll ? html`<li>${icon('doc')}<span>Roll ${p.roll}</span></li>` : ''}
            ${p.city ? html`<li>${icon('pin')}<span>${p.city}</span></li>` : ''}
            ${p.phone ? html`<li>${icon('phone')}<span>${p.phone}</span></li>` : ''}
          </ul>
        </div>
        ${editing ? '' : html`<button type="button" class="btn ghost sm" data-edit>${icon('edit')}<span>Edit profile</span></button>`}
      </section>

      ${editing && ix ? html`<section class="card form" aria-labelledby="h-edit">
        <h2 id="h-edit" class="h-card">Edit profile</h2>
        <form data-pform novalidate>
          ${profileFields(ix, p, examId, 'all')}
          <div class="row gap"><button type="submit" class="btn primary" data-save>Save profile</button>${store.hasProfile() ? html`<button type="button" class="btn ghost" data-cancel>Cancel</button>` : ''}</div>
        </form>
      </section>` : ''}

      <div class="prof-grid">
        <section class="card form" aria-labelledby="h-goal">
          <h2 id="h-goal" class="h-card">Daily goal</h2>
          <p class="muted small">Questions to answer each day. Your home screen ring tracks it.</p>
          <div class="seg wrapx mt-s" role="radiogroup" aria-label="Daily goal">
            ${GOALS.map((g) => html`<button type="button" role="radio" class="seg-b ${goal === g ? 'on' : ''}" aria-checked="${String(goal === g)}" data-goal="${g}">${g}</button>`)}
          </div>
        </section>
        <section class="card form" aria-labelledby="h-app">
          <h2 id="h-app" class="h-card">Appearance</h2>
          <div class="seg" role="radiogroup" aria-label="Theme">
            ${[['system', 'monitor', 'System'], ['light', 'sun', 'Light'], ['dark', 'moon', 'Dark']].map(([v, ic, l]) => html`<button type="button" role="radio" class="seg-b ${theme === v ? 'on' : ''}" aria-checked="${String(theme === v)}" data-theme="${v}">${icon(ic)}<span>${l}</span></button>`)}
          </div>
          <div class="set-row mt">
            <span class="sr-t"><b id="l-hap">Vibrate on answer</b><small>A short buzz when you answer, on phones that support it.</small></span>
            <button type="button" class="toggle ${haptics ? 'on' : ''}" role="switch" aria-checked="${String(haptics)}" aria-labelledby="l-hap" data-haptics><span class="tg-dot" aria-hidden="true"></span>${haptics ? 'On' : 'Off'}</button>
          </div>
          <div class="set-row only-d">
            <span class="sr-t"><b>Keyboard shortcuts</b><small>Answer, move and mark questions from the keyboard.</small></span>
            <button type="button" class="btn ghost sm" data-keys>${icon('keyboard')}<span>View</span></button>
          </div>
        </section>
      </div>

      <section class="card form" aria-labelledby="h-data">
        <h2 id="h-data" class="h-card">Your progress</h2>
        <p class="muted small">Saved on this device: ${plural(attempts, 'answered question')}, ${plural(store.tests().length, 'test')}, ${plural(Object.keys(store.bookmarks()).length, 'bookmark')}. Export a backup to move it to another phone or browser.</p>
        <div class="stack mt-s">
          <button type="button" class="btn ghost block-l" data-export>${icon('download')}<span>Export progress (backup file)</span></button>
          <button type="button" class="btn ghost block-l" data-export-csv>${icon('doc')}<span>Download chapter report (CSV)</span></button>
          <label class="btn ghost block-l file">${icon('upload')}<span>Import progress</span><input type="file" accept="application/json,.json" data-import class="sr-only"></label>
          <button type="button" class="btn ghost block-l danger-t" data-reset>${icon('trash')}<span>Reset all progress</span></button>
        </div>
      </section>

      <section class="card form" aria-labelledby="h-rep">
        <h2 id="h-rep" class="h-card">Reported questions</h2>
        ${reps.length ? html`<ul class="rep-list">${reps.map(([g, r]) => {
          const E = ix && ix.exams.find((x) => x.id === r.e);
          const S = E && E.subjects.find((x) => x.id === r.s);
          const C = S && S.chapters.find((x) => x.id === r.c);
          return html`<li><div><b>${REASON_LABEL[r.reason] || 'Issue'}</b><small>${C ? C.name : ''}${S ? ' · ' + S.name : ''}${E ? ' · ' + E.name : ''} · ${fmtDate(r.ts)}</small>${r.note ? html`<p>${r.note}</p>` : ''}</div>
            <div class="rep-a">${C ? html`<a class="btn ghost sm" href="#/pyq/${r.e}/${r.s}/${r.c}/0?id=${g.split(':')[1]}">Open</a>` : ''}<button type="button" class="btn ghost sm" data-unrep="${g}" aria-label="Remove report">${icon('x')}</button></div></li>`;
        })}</ul>` : html`<p class="muted small">Use the warning icon on any question to report a wrong key, a missing figure or a broken solution. Reports are kept here and in your backup file.</p>`}
      </section>

      <section class="card form" aria-labelledby="h-about">
        <h2 id="h-about" class="h-card">About Nucleus Classes</h2>
        <ul class="foot-contact in-card">
          <li>${icon('pin')}<span>${CONTACT.address}</span></li>
          <li>${icon('phone')}<a href="tel:${CONTACT.tel}">${CONTACT.phone}</a></li>
          <li>${icon('globe')}<a href="${CONTACT.site}" target="_blank" rel="noopener">${CONTACT.siteLabel}</a></li>
        </ul>
        ${ix ? html`<p class="muted small mt-s">Answer keys are shown only where the source states them. Questions without a verified key are left out of timed tests. Data version ${ix.version}.</p>` : ''}
        <a class="btn ghost sm mt-s" href="#/welcome">View the welcome page</a>
      </section>
    </div>`.s;

    const form = $('[data-pform]', view);
    if (form) {
      bindProfileFields(form, st);
      form.onsubmit = (e) => {
        e.preventDefault();
        const vals = readProfile(form, st);
        if (!vals) return;
        store.saveProfile(vals);
        if (st.exam) store.setPref('exam', st.exam);
        editing = false;
        toast('Profile saved');
        render();
      };
      const c = $('[data-cancel]', view);
      if (c) c.onclick = () => { editing = false; render(); };
    }
    const ed = $('[data-edit]', view);
    if (ed) ed.onclick = () => { editing = true; render(); const f = $('[data-pform] input', view); if (f) f.focus(); };
    $$('[data-goal]', view).forEach((b) => (b.onclick = () => { store.setPref('goal', +b.dataset.goal); render(); }));
    $$('[data-theme]', view).forEach((b) => (b.onclick = () => { store.setPref('theme', b.dataset.theme); applyTheme(); render(); }));
    $('[data-haptics]', view).onclick = () => { store.setPref('haptics', !haptics); render(); if (!haptics) haptic('ok'); };
    const kb = $('[data-keys]', view);
    if (kb) kb.onclick = () => shortcutsDialog([...SHORTCUTS.practice, ...SHORTCUTS.runner]);
    $$('[data-unrep]', view).forEach((b) => (b.onclick = () => { store.removeReport(b.dataset.unrep); render(); }));
    $('[data-export]', view).onclick = () => { downloadJSON(); toast('Progress exported'); };
    $('[data-export-csv]', view).onclick = () => { if (ix) { downloadCSV(ix); toast('Chapter report downloaded'); } };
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
      const ok = await confirmDialog('Reset all progress?', 'Answers, tests, bookmarks, reports and streak on this device will be deleted. Your profile stays. Export a backup first if you might need it.', 'Reset', true);
      if (!ok) return;
      await store.reset();
      toast('Progress reset');
      render();
    };
  };
  render();
}
