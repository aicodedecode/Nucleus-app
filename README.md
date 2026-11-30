# Nucleus Classes · PYQ Practice (PWA)

> **v2 redesign (app layer):** the app now has a landing page, onboarding and profile, a Testbook-style home, a test series with an instructions screen, result analytics and a charts dashboard. Routes, storage changes and test-series rules are in `APP_V2.md`. Tests: `python3 tests/e2e.py` (130 checks across 7 phases at 390×844 and 1280×800; it serves `dist/` by itself). Screenshots: `screens/v2-*.png`. Parts of the sections below describe v1.

An installable, phone-first web app for Nucleus Classes (nclive.in) students: previous-year questions by chapter, timed exam-style tests, and a progress dashboard. It is static files only, so it can go on Hostinger shared hosting (for example `app.nclive.in`). There is no login yet. All progress is saved on the device in IndexedDB, with a localStorage fallback.

- Deployable build: `work/dist/`
- Upload bundle: `work/dist.zip` (25.0 MB, 2,949 files)
- Source and build tooling: `work/app/`
- Tests: `work/tests/e2e.py` (58 end-to-end checks; all pass, with 0 console errors)
- Screenshots: `work/screens/`

---

## What was built

**Home**
- Exam picker: NEET, JEE Main, JEE Advanced, CBSE 12, CBSE 10. The choice is remembered.
- Streak, questions answered today, total solved, and first-try accuracy.
- "Continue where you left off" returns to the exact question.
- "Resume test" appears while a test is running.
- Quick starts: chapter browser, the exam's full mock, chapter quiz, bookmarks.

**PYQs**
- Navigation goes exam → subject tabs → chapter list. Each chapter shows its question count, year span, % attempted with a bar, and accuracy. Chapters are searchable.
- The question list can be filtered by year, type, and status (unattempted, attempted, incorrect, bookmarked). You can search inside a chapter. The list loads 30 at a time and grows as you scroll. Each question shows a math-aware preview.
- On the question page:
  - Single-correct questions give instant feedback: the key turns green and a wrong pick turns red.
  - Multi-correct questions use select-then-check.
  - Numerical questions have their own input.
  - Subjective questions use "Show answer" and then self-marking ("Got it right" / "Missed it").
- Other question-page tools: reveal the solution, bookmark, "Try again" (accuracy still counts the first try), and next/previous by button or swipe. On desktop, keyboard shortcuts work: A–D or 1–4 to answer, ←/→ to move, S for the solution, B to bookmark.

**Tests**
- Presets:
  - NEET full mock: 180 Q / 200 min, +4/−1, split 45/45/90 across Physics/Chemistry/Biology.
  - JEE Main full mock: 75 Q / 180 min. Each subject gets 20 MCQ + 5 numerical. MCQs are +4/−1; numerical has no negative marking.
  - JEE Advanced paper: 54 Q / 180 min, mixing single, multi-correct and numerical. Multi-correct is +4 for all correct, −2 for any wrong option, and +1 per correct option when partly right.
  - CBSE 12 objective practice: 30 Q / 40 min.
  - Chapter quiz: 20 Q / 25 min.
  - Custom.
- Builder options: subjects, chapter picker, number of questions, time, year range, and "prefer unattempted".
- The runner works like the real exam:
  - Sticky timer that turns red in the last 5 minutes.
  - Section tabs and a question palette: a bottom sheet on phones, a side panel on desktop. Palette states are answered, not answered, not visited, marked, and answered + marked.
  - Mark for review, Clear, Save & next, and swipe.
  - A confirmation with counts before you submit.
- Timing and recovery:
  - The test auto-submits at 0:00.
  - The end time is stored as an absolute timestamp, so a reload or app switch resumes exactly where the student was.
  - If time ran out while the app was closed, the test is submitted on the next open and the answers are kept.
- Results show:
  - Score with a ring.
  - Correct / incorrect / skipped counts, accuracy, time taken, and average time per question.
  - A per-subject table.
  - A time-per-question bar chart coloured by verdict.
  - A review grid. Each question opens with your answer, the key, its marks, the time spent and the solution.

**Progress (dashboard)**
- Can be scoped to all exams or one exam.
- Shows questions solved, accuracy, streak, tests taken, and a 14-day activity chart.
- Shows a score and accuracy trend across tests, as a hand-drawn SVG.
- Per-subject progress, "chapters to work on" (lowest accuracy, with at least 5 auto-checked answers), recent tests and bookmarks.

**Settings**
- Theme: System, Light or Dark.
- Export progress to a JSON file, import it back, or reset all progress (with confirmation).
- About section with question counts and the data version.

**PWA**
- The manifest has a standalone display, a maskable icon, shortcuts, and theme colours from the logo.
- The service worker precaches the app shell, fonts, KaTeX and the glyph sprite.
- Every chapter a student opens is cached for offline use. Remote figures are cached when first seen.
- If a chapter was never opened, the offline page says so plainly.
- Several open tabs stay consistent through a BroadcastChannel.

**Design**
- Calm, serious "exam tool" look on a warm off-white background. The palette comes from the Nucleus logo: deep teal `#004A4D` is the primary colour, and maroon `#993541` is the only accent (used for marked-for-review, the active-test edge and the brand).
- Text is self-hosted Inter on a 4/8 px spacing scale.
- The interface follows the "anti-slop" brief:
  - No gradients, glassmorphism or emoji.
  - Hand-drawn line icons as inline SVG.
  - 44 px minimum tap targets.
  - Bottom tab bar on phones, sidebar on desktop (≥960 px).
  - WCAG-AA contrast in light and dark modes.
- Wide equations are scaled to fit when they are only slightly too wide (up to 1.3×). Wider ones scroll inside the equation with an edge fade, so the page never scrolls sideways.

---

## File structure

```
work/
├── README.md
├── data/                      raw SQLite inputs (not deployed)
├── app/
│   ├── keyx.py                answer-key extractor (explicit statements only)
│   ├── package.json           esbuild (bundling/minifying)
│   ├── deploy/htaccess        → copied to dist/.htaccess
│   ├── vendor/katex, inter    vendored KaTeX 0.16.11 + Inter variable font
│   ├── assets/NC-logo.png     original logo
│   ├── tools/
│   │   ├── build_data.py      SQLite → cleaned JSON chunks, pools, index, glyph sprite, images
│   │   ├── katex_render.js    pre-renders NEET LaTeX (incl. mhchem \ce) at build time
│   │   └── build.py           full build → dist/ + dist.zip   (use --data to rebuild data)
│   └── src/
│       ├── index.html, manifest.webmanifest, sw.js, icons/
│       ├── css/app.css
│       └── js/
│           ├── store.js       ← the ONLY storage module (swap for PHP API in phase 2)
│           ├── data.js        read-only question content loader (lazy chunks, pools, sprite)
│           ├── grade.js       pure scoring/marking schemes
│           ├── qview.js       question renderer (practice / test / review)
│           ├── stats.js, ui.js, nav.js, theme.js, app.js
│           └── views/ home.js pyq.js tests.js dashboard.js settings.js presets.js common.js
├── dist/                      deployable output
│   ├── index.html, sw.js, manifest.webmanifest, .htaccess
│   ├── js/app.js (≈81 KB min), css/app.css, fonts/, vendor/katex/, icons/
│   └── data/
│       ├── index.json         exams > subjects > chapters (counts, years, key coverage, chunk count)
│       ├── mjx.svg            merged MathJax glyph sprite (502 glyphs, 217 KB, shared)
│       ├── pool/<exam>.json   compact list of test-eligible questions
│       ├── q/<exam>/<subject>/<chapter>.<n>.json   question chunks (~70 KB each, lazy)
│       └── img/               224 NEET figures mirrored locally
├── dist.zip
├── tests/e2e.py, tests/tour.py
└── screens/                   screenshots from the e2e run
```

Rebuild: `cd work/app && npm i && python3 tools/build.py --data` (about 2 minutes). Use plain `python3 tools/build.py` for app-only changes.

**Phase 2 (PHP + MySQL):**
- Only `src/js/store.js` touches persistence. Its `backendLoad` and `backendSave` functions (and the small API around attempts, bookmarks, tests, days and prefs) are the swap point for authenticated API calls.
- Question content is already static JSON. The PHP side can serve it as-is or from MySQL with the same shape.

---

## Data coverage

| Exam | Source rows | In app | Single | Multi | Numerical | Subjective / other | **Test-eligible (verified key)** |
|---|---:|---:|---:|---:|---:|---:|---:|
| NEET | 2,593 | 2,593 | 2,593 | – | – | – | **2,591** (99.9%) |
| JEE Main | 18,006 | 18,006 | 14,321 | 54 | 3,630 | 1 | **7,612** (42%) |
| JEE Advanced | 3,899 | 3,899 | 1,823 | 580 | 700 | 796 (732 subj, 36 fill-in, 28 T/F) | **2,025** (52%) |
| CBSE 12 | 6,275 | 6,265 | 3,044 | 10 | – | 3,211 | **2,865** (46%) |
| CBSE 10 | 2,826 | 2,810 | 19 | – | – | 2,791 | **19** |
| **Total** | **33,599** | **33,573** | | | | | **15,112** |

Where the answer keys came from. No key was invented.
- **NEET:** the source key column, which is internally consistent. 2 keys were dropped: one question the solution marks as a BONUS, and one where the solution's answer disagrees with the key.
- **JEE Main:**
  - 3,397 MCQ keys come from the `correct` column.
  - 644 more were taken from explicit sentences in the source solution, such as "Hence, the correct option is (B)" or "Option (b) is correct".
  - 3,571 numerical keys come from the source's own "Correct answer is N" section.
  - Of 14,321 single-correct MCQs, 4,003 (28%) have a key. The rest have no key in the source, so they stay out of tests but appear in PYQs with their solutions.
- **JEE Advanced:**
  - 536 keys come from the column, 867 from explicit solution statements, and 622 numerical keys from the answer section.
  - 1,872 rows had the chapter name sitting in `qtype`. The chapter was restored and the type inferred: options present means MCQ (multi-correct when the key has more than one letter), a numeric answer section means numerical, otherwise subjective.
  - Year was parsed from the label where it was missing.
- **CBSE 12:** 2,828 keys from the column and 40 from explicit solution statements.
- **CBSE 10:**
  - The source is almost all written-answer.
  - Only 19 MCQs have a reliable key. That means four (a)–(d) options split from the question, and an answer that starts with that letter and matches the option text.
  - Everything else is browse-only, with the answer shown.
- **How the extractor was validated:** on rows that also have a `correct` value, it agreed 3,923/3,923 times on JEE and 2,826/2,826 on CBSE 12. Those column values were probably derived from the same text, so this checks consistency more than it proves independence.

Dropped or merged rows. No question was dropped for bad data.
- 26 duplicates were merged: 10 in CBSE 12 and 16 in CBSE 10. These are the same question in several sets; the merged question shows "Also asked in …".
- NEET's repeated question texts all have different options, so they were kept.

Rendering:
- **JEE and CBSE 12** use the source's MathJax SVG.
  - Junk wrappers were stripped: "Check answer" buttons, answered/unanswered blocks, numeric keypads, sidebars, navs, scripts and ads.
  - Glyph ids were shortened. The two `mathjax_defs` tables merge cleanly: 311 shared ids, 0 with different markup, 502 glyphs in total, shipped once as a sprite.
  - SVG was compacted; output shrank from about 400 MB of source to 145 MB of chunk JSON, about 17.9 MB gzipped.
- **NEET** LaTeX is pre-rendered with KaTeX at build time, including 3,180 bare `\ce{}` chemistry formulas and `\textbf` that the source left outside `$…$`. 8,676 expressions render. 12 malformed ones (for example `$$4d$`) fall back to plain code text.

---

## Known limitations

1. **JEE MCQ solutions are missing their equations.** The source kept HTML (with math) only for numerical and subjective solutions. For about 16,700 MCQ solutions only a text version exists, and its equations were stripped. The app shows that text with a note: "Equations in this solution were not available in the source and appear as gaps." Recovering them would need re-scraping.
2. **JEE and CBSE 12 figures (about 3,400 questions) are hotlinked** from `imagex.cdn.examgoal.net`.
   - They load online and are cached after the first view. If one fails, a short note appears instead.
   - Many of these images carry ExamGOAL / ExamSIDE watermarks. Consider permission or mirroring before a public launch.
   - NEET's 224 figures are mirrored locally.
3. **Most JEE Main MCQs (72%) have no trustworthy key,** so tests draw from the keyed 28% plus numerical questions. CBSE 10 tests are effectively unavailable (19 questions); the app says so in the builder.
4. Progress lives on one device until phase 2. Export/Import moves it between devices.
5. **Offline covers only chapters already opened.** A test built offline needs its chapters to have been opened online first.
6. A few MathJax `<text>` glyphs (words inside equations, like "total") use the system font, so their spacing can look slightly loose.
7. The `source_url`/`id` fields in the JEE dump often point at a different question than the row's content. They are not used anywhere in the app.

---

## Deploy to Hostinger (shared hosting)

1. In hPanel go to **Domains → Subdomains** and create `app.nclive.in`. Note its folder, usually `public_html/app` or `domains/nclive.in/public_html/app`.
2. Under **Security → SSL**, make sure SSL is active for the subdomain. Service workers and installing require HTTPS.
3. Open **File Manager**, go to that folder, upload `dist.zip`, and choose **Extract**. `index.html`, `sw.js` and `.htaccess` must end up directly in the folder, not in a `dist/` subfolder. Enable "show hidden files" to see `.htaccess`.
4. Visit `https://app.nclive.in`. On Android Chrome, use "Install app" or Add to Home screen.

The included `.htaccess`:
- Forces HTTPS and sets correct MIME types (webmanifest, woff2).
- Enables gzip/brotli. Important: the question JSON compresses about 8×.
- Sets `no-cache` on the HTML, JS, CSS, `sw.js` and `index.json` so updates reach students.
- Caches fonts and images for 30 days and blocks `stats.json`.

The service worker handles offline. To update later, rebuild and re-upload. Clients pick up the new version on the next launch, because the service-worker cache name changes with the build hash and data version.

---

## Screenshots (best)

- `work/screens/16-home-progress-mobile.png` – home with streak, stats, continue (390×844)
- `work/screens/04-jee-main-math-mobile.png` – JEE Main maths, MathJax SVG, numerical answered
- `work/screens/02-neet-answered-mobile.png` – NEET instant feedback + solution (KaTeX)
- `work/screens/07-cbse12-math-mobile.png` – CBSE 12 matrices
- `work/screens/11-palette-mobile.png` – test runner with palette sheet
- `work/screens/25-result-desktop.png` – result (1280×800)
- `work/screens/26-dashboard-desktop.png` – progress dashboard
- `work/screens/17-dark-jee-mobile.png` – dark mode

There are more in `work/screens/`: list, wide-math fitting, JEE Advanced multi-correct, review, offline, desktop question and runner.

## Testing

`python3 tests/e2e.py` (serve `dist/` on :8765 first: `cd dist && python3 -m http.server 8765`). It runs on Chromium at 390×844 and 1280×800 and covers:
- Service worker and manifest.
- Practice feedback, retry, bookmark, swipe and filters.
- Search, and MathJax glyph resolution for JEE, CBSE 12 and NEET KaTeX.
- The numerical and multi-correct flows.
- Test build, palette states, resume after reload, and submit with +4/−1 arithmetic (7/20). Also the JEE Main scheme (wrong numerical = 0), auto-submit on load, and auto-submit by timer (fake clock).
- Dashboard updates, continue/streak, dark mode, export/reset/import, and offline reload (visited chapters work, an unvisited one shows the offline message).
- Remote figures, and no page-level horizontal overflow.
