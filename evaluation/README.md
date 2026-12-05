# Evaluation results

Summaries of the real-model evaluation runs, one folder per date. Each
evaluation folder holds what `agent.evaluate` writes, without the raw logs:

- `summary.md`: the per-bug table and the headline metrics
- `metrics.json`: the same numbers, machine-readable
- `runs.csv`: one row per run (status, steps, signals, model, trigger)

The raw step logs (`runs/`) and model-reply caches (`llm-cache/`) stay with
whoever ran the evaluation; they are about 24 MB per full set. Re-scoring with
new detectors needs those logs: `python -m agent.evaluate ... --rescore`.

`run_evals.sh` reruns P2, P3 and the P4 to P14 smoke runs until done, waiting
out spent quotas.

## 2026-12-04-p4-p14-final

The final P4 to P14 evaluation (5 seeds × 3 conditions, from `main` at
cb2a514, `groq/openai/gpt-oss-120b`), on the code from `fix/persona-quality`
(PR #121). Run on 4 and 5 Dec 2026 into `eval-runs/final-<persona>`
(`evaluation/run_evals_full_p4_p14.sh`). Runs a provider cut short (HTTP 429
or 413) are listed in `runs.csv` as `aborted_provider`, excluded from every
rate and rerun. **355 of 360 runs kept: every persona is complete except
power_user** (25/30, see below).

| Persona | Group | Runs kept | Found (stable, silent on clean) | Attributed |
| --- | --- | --- | --- | --- |
| screen_reader (P4) | condition | 45/45 | B13, B14, B15 | B13, B15 |
| keyboard_only (P5) | condition | 30/30 | B16, B17 | B16, B17 |
| touch_imprecise (P6) | condition | 30/30 | B19 | B19 |
| low_vision_zoom (P7) | condition | 45/45 | B20, B21, B22 | B20, B21, B22 |
| skimmer (P8) | human | 45/45 | B23, B24, B25 | B23, B24, B25 |
| interrupted (P9) | human | 30/30 | B26, B27 | B26, B27 |
| slow_network (P10) | condition | 30/30 | B28, B29 | B28, B29 |
| help_seeker (P11) | human | 30/30 | B30, B31 | B30, B31 |
| habitual (P12) | human | 30/30 | B32, B33 | B32, B33 |
| power_user (P13) | human | 25/30 | B34, B35 | B34; B35 pending |
| older_adult (P14) | human | 15/15 | B36 | B36 |

**Headline (24 bugs B13 to B36):** found 23 of 24 (96%), attributed to the
persona 21 of 24, with B35 pending. Every found bug was found in 5 of 5 seeds,
except B19 (4 of 5). **0 findings of any kind in 119 clean-page runs**, not
only the bug's own signal. Citation validity 100%.

**Page fact or behaviour.** A page-fact detector reads something on the page
that the persona's limit brings into play (structure, names, the focus
indicator, layout under zoom, buried text, the call to action, headings; see
`agent/detectors/extension.py`); a behavioural one needs the step history
(timing, reloads, network, help-seeking, habits, taps, Enter, keyboard order).

| Kind | Bugs | Found | Attributed |
| --- | --- | --- | --- |
| Page fact | B13, B14, B15, B17, B20, B21, B22, B23, B24, B25 | 10/10 | 9/10 (not B14) |
| Behaviour | B16, B18, B19, B26 to B36 | 13/14 (not B18) | 12/14 (not B18; B35 pending) |

Misses and caveats:

- **B14** (`non_semantic_control`) is found but not attributed: the baseline
  also stalls on the `div` size picker, which is missing from the
  accessibility tree, so the page fact shows without the persona.
- **B18** (`mis_tap_consequence`) is caught every time it triggers (3 of 3)
  but triggers in only 3 of 5 seeds: P6's Fitts-law mis-tap lands on the
  wrong control only some of the time, below the 4/5 stability bar.
- **B35** (`no_bulk_action`): persona 5/5, clean 0/4 so far, but the
  baseline has only 1 of 5 seeds (silent). With no persona, the model has
  full memory and twice the steps, wanders the bulk-edit page and passes
  Groq's 8,000 tokens-per-request limit around step 20 (HTTP 413), so most
  baseline attempts end as `aborted_provider`. The remaining 4 baseline runs
  and 1 clean run are being retried; this row is updated when they finish.

## 2026-12-04-p4-p14 (superseded)

**Do not quote these numbers.** A review of the runs on 4 Dec found faults
fixed on `fix/persona-quality` before the final P4 to P14 evaluation: the
baseline logged page facts only for personas with a non-default environment
(so B13, B15, B31 and B33 looked attributed when the baseline had simply
logged nothing); the clean `application-b.html` lost its answers on reload, a
real data loss that `data_lost_on_timeout` reported on all 5 clean runs
(the "no false alarms" line below counted only each bug's own signal); P10's
connection never actually failed in a B29 run, though the runs counted as
triggered; P6's linear mis-tap model missed B18 and B19's tiny targets too
rarely; P13 never pressed Enter, so B34 could not show; B14 never ran
(Groq JSON-mode HTTP 400). The rows are kept as a record of the old code.
The same holds for `2026-12-03-p4-p14-full5seed/`, an earlier run of that code.


The full 5-seed evaluation of P4 to P14 (5 seeds × 3 conditions, from `main`
at 2646f98, `groq/openai/gpt-oss-120b`), replacing the one-seed smoke rows.
A snapshot: 239 of 360 runs kept so far; the rest wait on Groq quota.
Rerunning `evaluation/run_evals_full_p4_p14.sh` resumes it.

| Persona | Runs kept | Found (stable, silent on clean) | Attributed |
| --- | --- | --- | --- |
| skimmer | 45/45 | B23, B24, B25 | none (baseline finds them too) |
| touch_imprecise | 30/30 | none: B18, B19 detected 1 of 5 | none |
| low_vision_zoom | 39/45 | B20, B21, B22 | none |
| screen_reader | 35/45 | B13, B15 | B13, B15 |
| interrupted | 25/30 | B26, B27 | none |
| slow_network | 24/30 | B28 | none |
| help_seeker | 21/30 | B30, B31 | B31 |
| habitual | 14/30 | B33 | B33 |
| keyboard_only | 6/30 | B16 (1 run) | B16 |
| power_user | 0/30 | | |
| older_adult | 0/15 | | |

No false alarms in any clean-page run so far. B14 has no kept runs yet:
Groq's JSON mode rejects its replies with HTTP 400, which counts as a
provider failure. Not final: quote these only once each persona is 45/45 or
30/30 (15/15 for older_adult).

## 2026-11-25-p1-slips

P1 rerun (60 runs, 5 seeds, same model) after the change that hides the
persona's own typo from it until a request is sent (`UnnoticedSlips` in
`agent/perturb.py`). Before, the model saw the typo in the tree and
corrected it, so B1 to B4 were each triggered 1 in 5 at most.

| Bug | Persona on buggy | Before | Detected given trigger | Clean alarms |
| --- | --- | --- | --- | --- |
| B1 `data_loss_on_error` | 2/5 | 1/5 | 2/2 | 0/5 |
| B2 `error_not_identified` | 1/5 | 1/5 | 1/1 | 0/5 |
| B3 `error_not_actionable` | 2/5 | 1/5 | 2/2 | 0/5 |
| B4 `duplicate_submission` | 1/5 | 1/5 | 1/1 | 0/5 |

The detectors catch every triggered slip with no false alarms; none of the
four reaches the 4/5 stability bar because the slip itself is rare (15%
typo rate per step). Raising the rate, or seeding a slip on the first
submit, is the next lever. These runs do not change the 26 of 41 headline.

## 2026-11-25-rescore

The same 23 Nov runs (same logs, same model replies, no new model call),
re-detected with two changes, using `agent.evaluate --rescore` and
`agent.compare --raw`:

- **Page-fact detectors report whether or not the persona finished.**
  `no_structure`, `unnamed_control`, `image_only_info`, `focus_not_visible`,
  `key_info_buried`, `cta_below_fold` and `headings_not_descriptive` read
  facts that are in the log either way; they used to stay silent when the
  model got through the page despite the bug. Severity still tells the two
  apart: 4 when the task was blocked, 2 when the persona finished with
  friction.
- **Counting is fixed.** A bug counts as detected when it is *found*
  (stable on the buggy page, quiet on the clean one). It is *attributed*
  only when the baseline ran and missed it, so smoke rows (no baseline)
  are never called attributed (`agent/metrics.py`).

| System | Seeded bugs detected |
| --- | --- |
| SimUX personas | **26 of 41** (was 22): B15, B23, B24, B25 now found |
| SimUX personas + its keyboard sweep | 28 of 41 |
| axe-core 4.10.2 | 5 of 41 |
| Single-prompt LLM | 5 of 41 |

Attributed (baseline ran and missed it): 2 of 12 (B7, B11; P1 to P3 only).
False alarms: still 1 in 84 clean-page runs (P2, `lost_location` on
upgrade-b). Still missed: B1 to B4 (P1's typo is corrected by the model
before submit), B8, B10, B16, B26, B27 and B34 (the behaviour never
happened in the run). `comparison/table.json` feeds the web Results page.

## 2026-11-23

Every run used `groq/openai/gpt-oss-120b` at temperature 0, from `main` with
PRs #78 to #80. Kept runs exclude provider and harness failures.

| Folder | Persona | Protocol | Runs kept |
| --- | --- | --- | --- |
| `p1-error_prone` | P1 | 5 seeds × 3 conditions, plus `triggered_buggy` for B1 to B4 | 110 |
| `p2-memoryless` | P2 | 5 seeds × 3 conditions | 45 |
| `p3-low_literacy` | P3 | 5 seeds × 3 conditions | 45 |
| `smoke/<persona>` | P4 to P14 | 1 seed, `persona_buggy` and `persona_clean` only | 48 |
| `comparison` | all | `agent.compare`: SimUX, keyboard sweep, axe-core 4.10.2, single-prompt LLM | |

### Headline

| System | Seeded bugs detected |
| --- | --- |
| SimUX personas | 22 of the 36 persona bugs found; 2 of 12 strictly attributed (P1 to P3) |
| SimUX keyboard sweep | 3 of 41 (SB-04, SB-05, B14) |
| axe-core 4.10.2 | 5 of 41 (SB-01 to SB-03, B15, B16) |
| Single-prompt LLM | 5 of 41 (SB-01 to SB-03, B6, B11) |

False alarms: 1 in about 84 clean-page runs (P2). Citation validity: 100%.

### Read these numbers with care

- **`comparison.md`'s "Detected" total for SimUX (18) counts only attributed
  bugs, and it counts the smoke rows as attributed although their baseline was
  not run.** Quote "found" for the smoke rows, and use the figures above.
- **Smoke rows are one run each**, so "1/1" or "0/1" is weak evidence.
- **B1 to B4** are caught whenever P1's mistake reaches them (1 of 1 each);
  in `triggered_buggy`, B4 is caught 5 of 5. Report found, attributed and
  caught-when-triggered side by side.
- **B5, B6, B9 and B12** are found but not attributed: the no-limits
  baseline hits them too, so any user would.
- **`smoke/slow_network`** was re-scored with the detector fix from #80
  (a retry under an error already on screen is not "silent").
- Most misses are runs where the model finished the task before reaching the
  bug (B8, B10, B23 to B27, B34). The detectors fire on every bug in the
  browser tests when the bug is reached.
