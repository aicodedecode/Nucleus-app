# Question data schema (dist/data) — schema 2

Built by `app/tools/build_data.py` (+ `app/tools/audit.py`, `app/keyx.py`). Schema 2 only **adds** fields; every field
that existed in schema 1 keeps its name, type and meaning, so old UI code keeps working.

Rebuild data only: `cd work/app && python3 tools/build_data.py` (≈80 s, writes `work/dist/data/`, `work/audit_flags.csv`),
then `python3 tools/audit_report.py` for `work/AUDIT_REPORT.md`. Run `python3 tools/build.py` (app-only) afterwards so the
service-worker cache name picks up the new data `version`.

## Per-question object (`data/q/<exam>/<subject>/<chapter>.<n>.json`, an array of these)

| Field | Type | Since | Meaning |
|---|---|---|---|
| `id` | string | 1 | stable id |
| `y`, `yl` | int\|null, string | 1 | year, year label ("CBSE 2019 (Delhi)") |
| `t` | `mcq`\|`mcqm`\|`int`\|`subj`\|`fib`\|`tf` | 1 | **grading type** — unchanged; keep using it for the grader |
| `q` | html | 1 | question stem |
| `o` | html[] | 1 | options (present when the question is answered by picking) |
| `k` | string | 1 | key: `"B"`, `"AC"` (mcqm), or a number string for `int`. Only present when trustworthy |
| `a` | html | 1 | written answer section (JEE subjective/fill-in) |
| `s` | html | 1 | solution / model answer |
| `sn` | `"text"` | 1 | solution came from text with equations stripped |
| `m` | int | 1 | marks from the source (JEE, CBSE 12). Unchanged |
| `al` | string[] | 1 | other papers the same question appeared in |
| **`kind`** | string | 2 | normalized type, always present — see below |
| **`isMcq`** | bool | 2 | always present. True ⇔ `t` is `mcq`/`mcqm` and there are ≥ 2 options. Use for "MCQ only" filters |
| **`testable`** | bool | 2 | always present. True ⇔ has a trustworthy `k`, `t` ∈ mcq/mcqm/int, and no test-blocking flag. Exactly the questions in `pool/` |
| **`marks`** | int | 2 | marks for display: `m` when the source has it; NEET = 4 (exam scheme); CBSE 10 choice questions = 1. Absent when unknown |
| **`keySource`** | string | 2 | present with `k`: `column`, `solution_statement`, `answer_section`, `answer_letter`, `answer_text`, `solution_final_match` |
| **`flags`** | string[] | 2 | present only when there are issues/fixes (codes below) |
| **`keyConflict`** | `{key, solution}` | 2 | the source key and its own solution disagree (or the solution calls it a bonus: `solution: "bonus"`). `k` is removed in that case; you may show "Source answer disputed" |

`difficulty` is **not** emitted: no source carries one, and none was invented.

### `kind` values (`index.json → kinds` lists them in order)

| kind | isMcq | grading `t` | notes |
|---|---|---|---|
| `mcq` | yes | mcq | single correct |
| `mcqm` | yes | mcqm | multiple correct |
| `numerical` | no | int | integer/decimal answer typed in |
| `assertion-reason` | yes (when options exist) | mcq | Assertion/Reason or Statement-1/Statement-2 with the standard four choices |
| `match` | yes when options exist | mcq / (subj if options are missing) | List-I/List-II, Column-I/II |
| `true-false` | no | tf / subj | |
| `fill-blank` | no | fib / subj | |
| `subjective-short` | no | subj | CBSE marks ≤ 3; CBSE 10 (no marks): model answer < 450 chars and < 3 sub-parts |
| `subjective-long` | no | subj | CBSE marks ≥ 4; all JEE Advanced written questions |
| `case-based` | either | mcq or subj | CBSE passage / case-study items |

Rule of thumb for the UI: **render and grade by `t`, filter and label by `kind`, gate tests by `testable`**.

### `flags` codes

Test-blocking (`testable` is false even if a key exists): `options_missing`, `option_blank`, `duplicate_options`,
`option_equals_stem`, `math_placeholder`, `raw_latex`, `broken_image`, `key_conflict`, `bonus`, `key_out_of_range`,
`missing_figure`, `truncated`.

Informational: `no_key` (practice only), `no_solution`, `solution_equations_missing` (JEE text solutions with […] gaps),
`solution_refers_elsewhere` (CBSE 10 "Refer to answer 54(a)"), `latex_fallback`, `html_junk`, `options_in_stem`.

Fix markers (the build repaired something; nothing to show): `fixed_options_parsed`, `fixed_ar_options_restored`,
`fixed_option_tail_trimmed`, `fixed_latex_rendered`, `fixed_key_from_answer`, `fixed_key_from_solution_text`,
`fixed_html_junk`.

Suggested UI use: a small "Figure missing in source" note for `missing_figure`; hide the "Check" button when
`!k`; a quiet note for `solution_equations_missing` (already done via `sn`).

## index.json

New top-level keys: `schema: 2`, `kinds: [...]` (ordered list of kind ids).

Exam, subject and chapter objects keep `n` (questions), `k` (testable count — same meaning as before), `t` (counts by
grading type, chapter only), `c`, `y`, and add:

| Key | On | Meaning |
|---|---|---|
| `kinds` | exam, subject, chapter | `{kind: count}` of all questions |
| `kt` | exam, subject, chapter | `{kind: count}` of testable questions |
| `mcq` | exam, subject, chapter | number with `isMcq` |
| `mcqT` | exam, subject, chapter | number with `isMcq && testable` |
| `flagged` | chapter | number with a test-blocking flag |

## pool/<exam>.json

Rows are `[id, subjectIdx, chapterIdx, year, t, chunkNo, m, kind]`. Element 7 (`kind`) is new and appended at the end;
indices 0–6 are unchanged. The pool contains exactly the `testable` questions.

## Other outputs

- `work/audit_flags.csv` — `id, exam, subject, chapter, issue, severity` for every flag and every dropped question.
- `work/AUDIT_REPORT.md` — counts and examples.
- `app/.cache/audit_drops.json` — the dropped questions with their text.
