// landing.js — the public home page (first visit), with real counts from the question index.
import * as data from '../data.js';
import * as store from '../store.js';
import { go } from '../nav.js';
import { html, icon, $$, num } from '../ui.js';
import { EXAM_ORDER } from './common.js';

export const CONTACT = {
  site: 'https://nclive.in',
  siteLabel: 'nclive.in',
  phone: '+91 77039 09227',
  tel: '+917703909227',
  address: 'Mangal Bazaar Road, Amar Colony, East Gokalpur, North East Delhi 110094',
};

const EXAM_BLURB = {
  neet: 'Physics, Chemistry and Biology from NEET UG papers.',
  'jee-main': 'Physics, Chemistry and Mathematics across every shift.',
  'jee-adv': 'Single, multi-correct and numerical questions from Paper 1 and 2.',
  cbse12: 'Board questions with marking-scheme answers.',
  cbse10: 'Board questions with model answers.',
};

export async function landingView(view, _a, ctx) {
  const ix = await data.index();
  if (!ctx.isCurrent()) return;
  const exams = EXAM_ORDER.map((id) => ix.exams.find((e) => e.id === id)).filter(Boolean)
    .concat(ix.exams.filter((e) => !EXAM_ORDER.includes(e.id)));
  const totalQ = exams.reduce((a, e) => a + e.n, 0);
  const totalK = exams.reduce((a, e) => a + e.k, 0);
  const chapters = exams.reduce((a, e) => a + e.subjects.reduce((b, s) => b + s.chapters.length, 0), 0);
  const y0 = Math.min(...exams.map((e) => (e.years ? e.years[0] : 9999)));
  const y1 = Math.max(...exams.map((e) => (e.years ? e.years[1] : 0)));
  const known = store.hasProfile();
  const cta = known ? '#/' : '#/start';
  const ctaLabel = known ? 'Continue practising' : 'Start practising';

  view.innerHTML = html`<div class="landing">
    <header class="ln-nav">
      <div class="ln-in">
        <a class="ln-brand" href="#/welcome" aria-label="Nucleus Classes">
          <img src="icons/mark-96.png" alt="" width="36" height="36">
          <span><b>Nucleus Classes</b><small>PYQ Practice</small></span>
        </a>
        <nav class="ln-links" aria-label="Sections">
          <a href="#exams" data-scroll="exams">Exams</a>
          <a href="#features" data-scroll="features">Features</a>
          <a href="#how" data-scroll="how">How it works</a>
          <a href="#contact" data-scroll="contact">Contact</a>
        </nav>
        <a class="btn primary sm" href="${cta}" data-cta>${ctaLabel}</a>
      </div>
    </header>

    <section class="ln-hero">
      <div class="ln-in hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">NEET · JEE Main · JEE Advanced · CBSE</p>
          <h1>Practise every previous-year question the way the exam asks it.</h1>
          <p class="hero-sub">Chapter-wise PYQs with solutions, timed mock tests on the real exam pattern, and analytics that show which chapters are costing you marks.</p>
          <div class="hero-cta">
            <a class="btn light lg" href="${cta}" data-cta>${ctaLabel}${icon('arrowRight')}</a>
            <a class="btn onteal lg" href="#exams" data-scroll="exams">Browse exams</a>
          </div>
          <ul class="hero-facts">
            <li>${icon('checkCircle')}<span>${num(totalQ)} questions</span></li>
            <li>${icon('checkCircle')}<span>Works offline once opened</span></li>
            <li>${icon('checkCircle')}<span>Installs like an app</span></li>
          </ul>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="mock-card">
            <div class="mc-top"><span class="mc-chip">Physics</span><span class="mc-chip ghost">Single correct</span><span class="mc-time">${icon('clock')}<span class="sk w-t"></span></span></div>
            <div class="sk w90"></div><div class="sk w70"></div>
            <div class="mc-opt"><span class="mc-l">A</span><span class="sk w40"></span></div>
            <div class="mc-opt ok"><span class="mc-l">B</span><span class="sk w55"></span>${icon('check')}</div>
            <div class="mc-opt"><span class="mc-l">C</span><span class="sk w35"></span></div>
            <div class="mc-opt"><span class="mc-l">D</span><span class="sk w45"></span></div>
            <div class="mc-fb">${icon('check')}<span>Correct · solution below</span></div>
          </div>
          <div class="mock-pal">
            <span class="mp-h">Question palette</span>
            <div class="mp-grid">${Array.from({ length: 15 }, (_, i) => html`<span class="mp ${['a', 'a', 'v', 'a', 'm', 'a', 'am', 'u', 'a', 'v', 'u', 'u', 'u', 'u', 'u'][i]}">${i + 1}</span>`)}</div>
          </div>
        </div>
      </div>
    </section>

    <section class="ln-sec" id="exams" aria-labelledby="h-exams">
      <div class="ln-in">
        <p class="eyebrow dark">Question bank</p>
        <h2 id="h-exams" class="ln-h2">Five exams, one place to practise</h2>
        <p class="ln-lead">Every count below is the number of questions in the app today. Questions with a verified answer key are used in timed tests; the rest come with their solutions for practice.</p>
        <div class="exam-grid">
          ${exams.map((e) => html`<a class="exam-card" href="${cta}" data-pick="${e.id}">
            <span class="ec-top"><span class="ec-badge">${e.name}</span><span class="ec-years">${e.years ? `${e.years[0]}–${e.years[1]}` : ''}</span></span>
            <b class="ec-name">${e.full}</b>
            <span class="ec-blurb">${EXAM_BLURB[e.id] || e.subjects.map((s) => s.name).join(', ')}</span>
            <span class="ec-nums">
              <span><b>${num(e.n)}</b><small>questions</small></span>
              <span><b>${num(e.k)}</b><small>with verified key</small></span>
              <span><b>${num(e.subjects.reduce((a, s) => a + s.chapters.length, 0))}</b><small>chapters</small></span>
            </span>
            <span class="ec-subj">${e.subjects.map((s) => s.name).join(' · ')}</span>
            <span class="ec-go">Practise ${e.name}${icon('arrowRight')}</span>
          </a>`)}
        </div>
      </div>
    </section>

    <section class="ln-sec alt" id="features" aria-labelledby="h-feat">
      <div class="ln-in">
        <p class="eyebrow dark">What you get</p>
        <h2 id="h-feat" class="ln-h2">Practice, tests and analysis in one app</h2>
        <div class="feat-grid">
          <article class="feat">
            <span class="feat-ic">${icon('book')}</span>
            <h3>Chapter-wise PYQs</h3>
            <p>Every question sorted by subject and chapter, newest first, with year and paper.</p>
            <ul><li>Filter by year, type and status</li><li>“MCQ only” for quick revision</li><li>Instant check with full solution</li><li>Bookmark and report a question</li></ul>
          </article>
          <article class="feat">
            <span class="feat-ic">${icon('timer')}</span>
            <h3>Full mock tests</h3>
            <p>Mocks on the real pattern and marking, plus subject, chapter and year-wise tests.</p>
            <ul><li>Section tabs and question palette</li><li>Mark for review, clear response</li><li>Auto-submit when time runs out</li><li>Resume after a call or a closed app</li></ul>
          </article>
          <article class="feat">
            <span class="feat-ic">${icon('chart')}</span>
            <h3>Performance analytics</h3>
            <p>See where marks go: by subject, by chapter and by the minute.</p>
            <ul><li>Score and accuracy trends</li><li>Strong, average and weak chapters</li><li>Time spent per question</li><li>Daily goal and streak</li></ul>
          </article>
        </div>
      </div>
    </section>

    <section class="ln-sec" id="how" aria-labelledby="h-how">
      <div class="ln-in">
        <p class="eyebrow dark">How it works</p>
        <h2 id="h-how" class="ln-h2">Three steps to your first test</h2>
        <ol class="steps">
          <li><span class="st-n">1</span><div><h3>Set up your profile</h3><p>Your name, class and target exam. It takes under a minute and stays on your phone.</p></div></li>
          <li><span class="st-n">2</span><div><h3>Practise by chapter</h3><p>Pick a chapter, answer, and read the solution straight away. Your accuracy builds as you go.</p></div></li>
          <li><span class="st-n">3</span><div><h3>Test and review</h3><p>Take a timed mock, then use the result analysis to choose what to revise next.</p></div></li>
        </ol>
        <div class="center mt-l"><a class="btn primary lg" href="${cta}" data-cta>${ctaLabel}${icon('arrowRight')}</a></div>
      </div>
    </section>

    <section class="ln-band" aria-label="Question bank in numbers">
      <div class="ln-in band-grid">
        <div><b>${num(totalQ)}</b><span>previous-year questions</span></div>
        <div><b>${num(totalK)}</b><span>with verified answer keys</span></div>
        <div><b>${num(chapters)}</b><span>chapters</span></div>
        <div><b>${y0}–${y1}</b><span>years covered</span></div>
      </div>
    </section>

    <footer class="ln-foot" id="contact">
      <div class="ln-in foot-grid">
        <div class="foot-brand">
          <img src="icons/mark-96.png" alt="" width="44" height="44">
          <div><b>Nucleus Classes</b><p>NEET, JEE and CBSE coaching in North East Delhi.</p></div>
        </div>
        <ul class="foot-contact">
          <li>${icon('pin')}<span>${CONTACT.address}</span></li>
          <li>${icon('phone')}<a href="tel:${CONTACT.tel}">${CONTACT.phone}</a></li>
          <li>${icon('globe')}<a href="${CONTACT.site}" target="_blank" rel="noopener">${CONTACT.siteLabel}</a></li>
        </ul>
        <div class="foot-links">
          <a href="${cta}">${ctaLabel}</a>
          <a href="#exams" data-scroll="exams">Exams</a>
          <a href="#features" data-scroll="features">Features</a>
        </div>
      </div>
      <p class="ln-in foot-copy">© ${new Date().getFullYear()} Nucleus Classes. Questions are from previous years' public papers.</p>
    </footer>
  </div>`.s;

  // in-page links: scroll without changing the hash route
  $$('[data-scroll]', view).forEach((a) => (a.onclick = (e) => {
    e.preventDefault();
    const el = document.getElementById(a.dataset.scroll);
    if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }));
  $$('[data-pick]', view).forEach((a) => (a.onclick = (e) => {
    e.preventDefault();
    store.setPref('exam', a.dataset.pick);
    go(known ? '' : 'start');
  }));
}
