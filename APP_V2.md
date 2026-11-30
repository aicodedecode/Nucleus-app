# Nucleus Classes PYQ app — v2 redesign (app layer)

This note covers the v2 front-end in `work/app/src/`. Question data is documented in `DATA_SCHEMA.md`. The build is in `work/dist/`, with the same layout, relative paths and service worker as before, so it still works under a subpath such as `/Nucleus-app/`.

Build: `cd work/app && python3 tools/build.py`. This is app-only and keeps `dist/data` as it is.
Test: `cd work && python3 tests/e2e.py`. It serves `dist/` on :8765 by itself.

## Routes

| Hash | Screen |
|---|---|
| `#/welcome` | Public landing page. It opens on the first visit, and `#/` redirects here until a profile exists. |
| `#/start` | Onboarding in 3 steps: (1) name and class, (2) target exam and batch, (3) city, roll number and phone, all optional. |
| `#/` | Student home: greeting, target-exam switcher, daily-goal ring, streak, quick stats, continue practice, recommended tests, weak chapters, subject coverage. |
| `#/pyq/:exam` | Chapter cards with progress. Has an "MCQ only" switch. |
| `#/pyq/:exam/:subj/:ch?type=` | Question list. Chips for question type ("MCQ only" and each kind), chips for status, a year filter and search. |
| `#/pyq/:exam/:subj/:ch/:i` | Question player: progress bar, A–D option cards, instant check, solution panel, bookmark, report issue, sticky navigation. |
| `#/tests?exam=&tab=` | Test series: full mocks, subject tests, chapter tests and previous-year sets. |
| `#/instructions?id=` | Instructions: sections, marking table, rules, palette legend, an agree box, then Start. |
| `#/custom-test` | The old builder. Old `#/tests?preset=` links redirect here. |
| `#/test` | Exam runner: timer, section tabs with answered counts, palette, mark for review, clear response, auto-submit, resume. |
| `#/result/:id` | Result: score, percentile against the student's own tests, accuracy, attempted, time, answer donut, time analysis, section table and bars, time per question, chapters to revise, solution filters. |
| `#/review/:id/:i` | Solution review. |
| `#/dash` | Analytics: 6 KPIs, attempted donut, score trend, questions-per-day heatmap, accuracy by subject, time-per-question histogram, chapter strength matrix, export. |
| `#/profile` (alias `#/settings`) | Avatar, profile editing, daily goal, theme, export (JSON and chapter CSV), import, reset, reported questions, contact details. |
| `#/bookmarks` | Bookmarked questions grouped by chapter. |

## Test series (`src/js/series.js`)

Tests are built from `pool/<exam>.json`, which holds testable questions only, using a seeded shuffle. "NEET Full Mock 3" therefore has the same questions on every device until the data changes.

- **Full mocks** follow the exam pattern and do not overlap:
  - NEET: 45/45/90.
  - JEE Main: 20 MCQ + 5 numerical per subject.
  - JEE Advanced: 6 single + 6 multi + 6 numerical per subject.
  - CBSE: objective sets of 30.
  - At most 30 per exam.
- **Subject tests:** at most 12 per subject.
- **Chapter tests:** one per chapter that has 10 or more testable questions, with up to 20 questions.
- **Previous-year sets:** one year's testable questions, split into paper-sized sets.

Percentile on the result page compares the score only with the student's own earlier tests for the same exam. No all-India rank is shown.

## Storage (`src/js/store.js`, still the only persistence module)

Schema 2 adds three things. Old saved progress migrates on its own.

- `profile`: `{name, cls, batch, roll, phone, city, createdAt, updatedAt}`. The target exam stays in `prefs.exam`.
- `reports`: `{gid: {e, s, c, reason, note, ts}}`.
- `prefs.goal`: the daily goal, 20 by default.
- Attempts gain `d`, the seconds taken on the first try. The time-per-question chart uses it.

Reset keeps the profile, theme, exam and goal. Import keeps the current profile when the file has none. For phase 2 (PHP login), map `getProfile`/`saveProfile` to the account and `addReport` to an API endpoint.

## Data fields used (all optional; the code falls back to `t`)

- `kind`: chips and labels. `integer`, `tf`, `fill` and `case` are accepted as aliases.
- `isMcq`: the MCQ-only filters.
- `testable`: whether a question is checked instantly in practice. A question with `testable: false` is shown as practice-only, with a note.
- `flags`: short notes for `missing_figure`, `bonus`, `key_conflict`, `options_missing`, `broken_image`, `truncated` and `solution_refers_elsewhere`.
- `marks`: shown in the question header.
- Index: `kinds` and `mcq` counts on chapters and subjects.
- Pool: element 7 (`kind`) is ignored. Indices 0–6 are used as before.

## Files

New: `js/kinds.js`, `js/charts.js` (hand-drawn SVG charts, no library), `js/series.js`, `views/landing.js`, `views/onboard.js`, `views/testcore.js`, `views/custom.js`, `views/runner.js`, `views/result.js`, `tests/serve.py`, `tests/peek.py`.
Rewritten: `css/app.css`, `views/home.js`, `views/tests.js`, `views/dashboard.js`, `views/settings.js` (profile), `app.js` (shell and routes).
Updated: `store.js`, `qview.js`, `views/pyq.js`, `views/common.js`, `ui.js`, `theme.js`, `index.html`, `manifest.webmanifest`.
