# Nucleus Classes PYQ app — v3 (app layer)

v3 builds on v2 (`APP_V2.md` still describes routes, test series and storage). Same stack: vanilla JS modules bundled
by esbuild, no framework, no new runtime dependencies, offline PWA, relative paths, works under `/Nucleus-app/`.
Question data and answer keys are unchanged (`DATA_SCHEMA.md`); questions without a verified key stay browse-only.

Build `cd work/app && python3 tools/build.py` · Test `cd work && python3 tests/e2e.py` (175 checks, ~90 s) ·
Audit `python3 tests/audit_v3.py sweep|crawl|axe|taps` · Screens `python3 tests/screens_v3.py`.

## What changed

### Navigation
- **One app shell.** Bottom tab bar on phones and tablets (Home, PYQs, Tests, Analytics, Profile) with an active pill and
  `aria-current`; sidebar from 960 px (so every width ≥ 1024 px has it). Both are hidden inside the test runner and on
  the landing/onboarding screens. Tapping the tab you are already on scrolls to the top.
- **Real back behaviour.** Every history entry carries a depth and an id (`nav.js`). The in-app back arrow steps back
  through history when the previous screen is its parent, so it and the hardware/browser Back always agree and never
  stack duplicate entries. Deep links (opened cold) fall back to opening the parent.
- **Leaving a test always asks.** Browser/hardware Back, any link, or the new close (X) button in the runner shows
  "Leave this test?" (Stay in test / Leave test). The URL is put back first, so nothing changes unless the student
  confirms. The timer keeps running and the test resumes from Home or Tests. Submitting replaces the runner in history,
  so Back from a result never re-opens a finished test. Starting a test replaces the instructions screen.
- **Breadcrumbs** (Exam / Subject) above the title on the question list and player; result › section on solutions.
- **Scroll restoration.** Back returns to the exact scroll position (retries briefly while math and figures settle) and
  the question list remembers how many items were loaded.
- **Not-found screens** for unknown routes, exams, chapters, results and solutions, each with "Go to Home" and a
  relevant "Go back". `#/test` with no running test explains instead of silently redirecting.
- Moving between solutions (review) replaces the entry, so one Back leaves the whole review.

### Interactivity
- **Swipe** left/right between questions in practice and the runner, now with a short drag that follows the finger and
  a directional slide-in. Buttons stay.
- **Keyboard (desktop):** practice — `A–D` / `1–4` answer, `←` `→` move, `S` solution, `B` bookmark; runner — `A–D` /
  `1–4` choose (toggle for multi-correct), `→` save & next, `←` previous, `M` mark for review & next; `?` opens the
  shortcut list anywhere these apply. Visible "Keyboard shortcuts" buttons under the practice player, in the runner
  palette and in Profile.
- **Search** debounced (120–180 ms) and repaints only the list, keeping focus; empty states say what did not match and
  offer "Clear search"/"Clear filters". Filter chips apply instantly.
- **Confirm dialogs** (native `<dialog>`, focus-trapped, labelled) for submit, leave, reset, delete, import and the
  weak-chapter drill. One dialog per action even with rapid taps.
- **Undo toasts:** removing a bookmark, clearing a response in the runner.
- **Haptics:** a short vibration on answer (correct and wrong differ; light tap when choosing in a test) where
  `navigator.vibrate` exists. Profile › Appearance has an on/off switch (`prefs.haptics`).

### Home and Analytics (all numbers from stored progress)
- Home: count-up quick stats, goal ring that draws in, **Getting started** checklist for new students (first answer,
  first daily goal, first test — each tick read from storage, next step has the button), **Recent tests** with
  tap-through to results, and **Practise these** under weak chapters.
- Analytics: new **Today** card (goal ring, streak, best streak), count-up KPI tiles, **Weakest chapters** with
  **Practise these** (one tap → confirm → a timed drill of up to 15 verified-key questions from those chapters,
  unattempted first, saved with the student's tests), accuracy by subject, score trend, heatmap, recent tests.
- **Tap/hover/focus tooltips** on chart bars, trend points, donut segments and heatmap days (`data-tip`).
- **New-student empty state** on Analytics explains the two first steps instead of showing empty charts.

### Motion (150–250 ms, ease-out, transform/opacity)
Route transitions (fade + 14 px slide, direction-aware), skeleton loaders shaped like the coming content, option
select pop and correct/wrong feedback, slide between questions, progress bars and subject bars grow in (scaleX),
vertical bars grow (scaleY), trend points/lines and donuts fade/scale in, count-up numbers (450 ms), bottom-sheet
palette slides up, toast slides, pressed states on cards/chips/buttons, runner timer pulses in the last 5 minutes and
faster in the last minute. Exception: the goal ring draws with `stroke-dashoffset` (one small SVG, 250 ms).
`prefers-reduced-motion: reduce` turns all of it off (count-ups show final values at once, no slides/drag).

### Responsiveness
Checked at 360×640, 390×844, 412×915, 768×1024, 1280×800, 1440×900 and 844×390 landscape on every route
(`audit_v3.py sweep`): no horizontal scroll, no clipped text, nothing hidden under the bottom bar. Landscape phones
get a compact tab bar with inline labels and a non-sticky runner header. Safe-area insets on the tab bar, runner
header/footer, dialogs and toasts. Wide MathJax/KaTeX and tables scroll inside their own box (now keyboard-focusable).
On phones the runner header lets the test name use two lines.

### Accessibility
axe-core (wcag2a/aa/21aa) on 16 screens × light/dark × mobile/desktop: **0 serious or critical** after fixes. Tap
targets ≥ 44 px (`audit_v3.py taps`). Visible focus rings kept. Dark-mode contrast checked by e2e.

### Storage
Schema 3 (only an addition: `prefs.haptics`, default on). Older progress (v1/v2, IndexedDB or the localStorage
fallback) migrates on load and is now written back once in the new shape. Malformed parts of an old or hand-edited
backup (missing `times`/`marked` on a test, broken active test) are repaired instead of crashing a screen.
Cache rules unchanged: data URLs keep `?v=VER`, `index.json` stays network-first/no-store, SW reload-on-update kept;
the SW cache name follows the build hash.

## Bugs found and fixed

Found in v2 by the bug hunt:
1. Unknown routes and bad ids (exam, chapter, result, solution) redirected silently or bounced to another list → friendly not-found screens with a way home.
2. `#/test` with no running test bounced to Tests without a word → explains and links to tests.
3. Browser/hardware Back (or any link) left a running test with no prompt → leave confirmation; URL restored until confirmed.
4. In-app back arrows pushed new history entries, so Back after Back looped between list and question → back arrow walks real history.
5. Stepping through solutions added one history entry per question → entries are replaced.
6. The practice player wiped history state on every question change (`replaceState(null)`) → state kept.
7. Back always landed at the top of long lists and reset the question list to 30 items → scroll and loaded count restored.
8. Progress migrated from an older schema or the localStorage fallback was never written back until the next change → saved once on load.
9. A double tap on Submit (or any dialog button) closed the dialog it had just opened (second tap hit the backdrop) → backdrop ignored for 400 ms; one dialog per action.
10. `aria-checked/selected/pressed` rendered empty when false on 19 controls (pills, chips, tabs, options) → always `"true"/"false"` (axe critical).
11. On phones the Previous button lost its accessible name once "Try again" appeared → labelled (axe critical).
12. Scrollable tables, wide equations and the heatmap could not be reached by keyboard → focusable regions (axe serious).
13. Skip link, landing nav/footer links and the onboarding logo link were under 44 px → raised.
14. Chapter search re-rendered the whole screen on every keystroke → debounced, list-only repaint.
15. Old test results missing `times`/`marked`/`verdicts` could crash the result page → repaired on load.
16. Clear response and bookmark removal were irreversible → Undo.
17. Runner footer used the same X icon for "Clear response" as close → eraser icon.

Regressions introduced while building v3 and caught before shipping: the slide transition briefly widened the mobile
layout viewport (fixed with `overflow-x: clip` on `#view`); a root `overflow-x` rule broke the sticky
Previous/Next and Start bars; a `pathLength` attribute flattened the dashed accuracy line.

## Tests
- `tests/e2e.py`: 175 checks, 0 console errors (phases m1–m5, d1–d2 from v2 plus `v3`). New checks cover the tab bar,
  breadcrumbs, scroll restore, history-walking back button, deep links, five not-found cases, sticky nav visibility,
  undo toasts, chart tooltip, weak-chapter drill contents, runner keys, leave guard (Back and the X button), theme
  switch mid-test, double taps on Submit and Start, resume after reload, v2 localStorage migration, reduced motion,
  CLS < 0.1 on load, new-student empty states.
- `tests/audit_v3.py`: `sweep` (23 routes × 7 viewports + runner), `crawl` (281 button clicks on 21 routes at phone and
  desktop sizes, 138 internal links resolved, 0 console errors, 0 failed local requests), `axe`, `taps`.
- `tests/screens_v3.py` → `work/screens/v3/` (mobile 390×844 and desktop 1280×800, light and dark).

## Not verified
- Real devices: no iPhone/iOS Safari, Android Chrome hardware Back, or installed-PWA runs — all checks used Playwright
  Chromium (mobile emulation). Safari < 16 does not support `overflow: clip`; it falls back to visible overflow, so a
  route slide could briefly allow sideways scroll there.
- Haptics (`navigator.vibrate`) only checked for "no errors"; iOS Safari has no vibration API.
- Swipe tested with synthetic touch events, not a real finger; the drag feedback was not checked on a real screen.
- Remote question figures could not load in the sandbox (proxy 407); the app's "Figure could not be loaded" fallback
  showed instead. The e2e figure check passed through the configured proxy.
- Screen readers (TalkBack/VoiceOver) were not used; accessibility relies on axe and code review.
- Lighthouse itself was not run; CLS was measured with a PerformanceObserver (dashboard, < 0.1).
