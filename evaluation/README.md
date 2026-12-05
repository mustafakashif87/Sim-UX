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

## 2026-12-05-comparison

The comparison table on all 41 seeded bugs (`agent.compare`, live), now with
the final 5-seed runs for every persona: P1 to P3 from `2026-11-25-rescore`
(B1 to B4 from `2026-11-25-p1-slips`, the newer run), P4 to P14 from
`2026-12-04-p4-p14-final`. axe-core 4.10.2 and the keyboard sweep (with the
#126 fix) ran on every buggy and clean page; the single-prompt LLM reused
the 23 Nov replies for every page whose tree had not changed (one new reply).
P2 is the B8 rescore below (`2026-12-05-b8-rescore`).
A system detects a bug only when its finding shows on the buggy page and not
on the clean one. `table.json` is copied to `web/src/data/evaluation.json`.

| System | Seeded bugs detected (of 41) | 25 Nov |
| --- | --- | --- |
| SimUX personas | **30** | 26 |
| SimUX personas + its keyboard sweep | **32** | 28 |
| axe-core 4.10.2 | 5 | 5 |
| Single-prompt LLM | 5 | 5 |

- 29 bugs are found only by SimUX (personas or sweep). The other systems
  find 4 that the personas miss: B10 (single prompt) and SB-01 to SB-03
  (axe rules; SimUX's rule scan runs axe too, so the full product finds them).
- New since 25 Nov: B16, B26, B27 and B34 (the final P4 to P14 runs) and B8
  (the `lost_location` page fact).
- Missed by every system: B1 to B4 (P1's typo slips trigger in at most 2 of
  5 runs) and B18 (P6's mis-tap triggers in 3 of 5).

## 2026-12-05-b8-rescore

P2's 23 Nov runs re-detected (`--rescore`, same logs, no model call) after a
change to `lost_location` (`agent/detectors/memoryless.py`). It used to fire
only when the persona went round in circles (a screen seen 3 times), which
never happens on B8's short wizard, so B8 was missed in every run although
its single `<title>` was logged at each step. Now it also reports the page
fact behind WCAG 2.4.2: one title over 3 or more screens of the flow, so the
title cannot say which step this is. Like the other page-fact detectors it
counts only when the persona's own limit is in play: its memory (history
window) is shorter than those screens, which holds for P2 (0 turns) and not
for the baseline (every step). Clean pages share a title over at most 2
screens (the last step and its confirmation).

| Bug | Persona on buggy | Baseline on buggy | Persona on clean | Attributed |
| --- | --- | --- | --- | --- |
| B7 `recall_required` | 5/5 | 0/5 | 0/5 | yes |
| B8 `lost_location` | **5/5** (was 0/5) | 0/5 | 0/5 | **yes** |
| B9 `no_progress_indicator` | 5/5 | 5/5 | 0/5 | no |

The one P2 clean-page alarm (upgrade-b, seed 5, the circling rule) is
unchanged.

## 2026-12-04-p4-p14-final

The final P4 to P14 evaluation (5 seeds × 3 conditions, from `main` at
cb2a514, `groq/openai/gpt-oss-120b`), on the code from `fix/persona-quality`
(PR #121). Run on 4 and 5 Dec 2026 into `eval-runs/final-<persona>`
(`evaluation/run_evals_full_p4_p14.sh`). Runs a provider cut short (HTTP 429
or 413) are listed in `runs.csv` as `aborted_provider`, excluded from every
rate and rerun. **356 of 360 runs kept: complete except 4 baseline runs of
B35** (power_user), which no retry can finish (see below).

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
| power_user (P13) | human | 26/30 | B34, B35 | B34, B35 (baseline 1 of 5 seeds) |
| older_adult (P14) | human | 15/15 | B36 | B36 |

**Headline (24 bugs B13 to B36):** found 23 of 24 (96%), attributed to the
persona 22 of 24 (B35 on 1 baseline seed). Every found bug was found in 5 of 5 seeds,
except B19 (4 of 5). **0 findings of any kind in 120 clean-page runs**, not
only the bug's own signal. Citation validity 100%.

**Page fact or behaviour.** A page-fact detector reads something on the page
that the persona's limit brings into play (structure, names, the focus
indicator, layout under zoom, buried text, the call to action, headings; see
`agent/detectors/extension.py`); a behavioural one needs the step history
(timing, reloads, network, help-seeking, habits, taps, Enter, keyboard order).

| Kind | Bugs | Found | Attributed |
| --- | --- | --- | --- |
| Page fact | B13, B14, B15, B17, B20, B21, B22, B23, B24, B25 | 10/10 | 9/10 (not B14) |
| Behaviour | B16, B18, B19, B26 to B36 | 13/14 (not B18) | 13/14 (not B18) |

Misses and caveats:

- **B14** (`non_semantic_control`) is found but not attributed: the baseline
  also stalls on the `div` size picker, which is missing from the
  accessibility tree, so the page fact shows without the persona.
- **B18** (`mis_tap_consequence`) is caught every time it triggers (3 of 3)
  but triggers in only 3 of 5 seeds: P6's Fitts-law mis-tap lands on the
  wrong control only some of the time, below the 4/5 stability bar.
- **B35** (`no_bulk_action`): persona 5/5, clean 0/5, baseline silent in the
  only seed that finished (1 of 5), so attributed on one baseline seed. With
  no persona the model has full memory and twice the steps, and wanders the
  bulk-edit page. On seeds 1, 3 and 4 that path reaches step 20 with a
  request over Groq's 8,000 tokens-per-minute limit (HTTP 413) every time:
  seed 1 hit it 3 times out of 3, seeds 3 and 4 once each; seed 2 took a
  shorter path and finished in 21 steps; seed 5 never got past the 429s. The
  model runs at temperature 0, so retries follow the same path, and no
  number of keys gets past a per-request limit. The run logs keep every
  attempt. A larger-context provider tier would be needed to finish them.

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

## 2026-12-05-w3c-bad

External benchmark: SimUX's rule scan on W3C's Before and After Demonstration (BAD), scored
against W3C's own per-page WCAG 2.0 reports (110 page-criterion failures on the 4 inaccessible
pages). Pages scanned live; no W3C page copies are committed.

| System | W3C failures found (of 110) | False alarms on the 4 fixed pages |
| --- | --- | --- |
| axe-core 4.10.2 | 18 | 0 |
| SimUX rule scan (axe + keyboard sweep + heuristics) | **22** | 0 |

- The 4 extra hits are WCAG 2.1.1 (keyboard) on every inaccessible page, from the keyboard
  sweep: links that blur themselves on focus. The benchmark first exposed a sweep bug
  (href-less anchors counted as a trap), fixed in #126 before these numbers.
- Per-page hits and criteria are in `scores.json`.
- Low coverage is expected: most W3C failures (headings, captions, form labels' wording,
  reading order) need judgment; SimUX's signals cite only 11 of the 29 criteria W3C fails.
- **Persona runs** (`persona_runs.jsonl`): screen_reader and low_vision_zoom on all 8 pages,
  explore mode, seed 1, 240 s per run.

  | Persona | W3C failures found | False alarms (fixed pages) |
  | --- | --- | --- |
  | screen_reader | 8: 1.1.1 and 4.1.2 on every "before" page | **0** |
  | low_vision_zoom | 0 | 4: 1.4.4 (`text_clipped`) on every "after" page |

  screen_reader tells the two versions apart: `unnamed_control` and `image_only_info` on every
  inaccessible page, nothing on 3 of the 4 fixed ones. (Its `status_not_announced` on the fixed
  survey cites 4.1.3, WCAG 2.1, outside W3C's report.) The 8 hits are criteria the scan already
  finds, so scan + personas stays at 22/110: the personas confirm them by behaviour but add no
  new W3C criterion. low_vision_zoom's 1.4.4 alarms are a real limitation: its setting (320 px
  window and 2× text) is a reflow stress test, stricter than 1.4.4's 200 % zoom, and W3C's
  fixed-width pages clip there. Its `reflow_failure` (1.4.10) and `focus_obscured` (2.4.11) are
  2.1/2.2 criteria and are not scored.
- The skimmer ran on all 8 pages: no finding on the 6 it completed (its signals need a task
  with key information, and these runs explore); the inaccessible tickets and survey pages
  failed with HTTP 413 (request too large), their smaller fixed versions ran. keyboard_only, which
  sees the full tree, failed with HTTP 413 at step 1 on the home and news pages.

## 2026-12-05-statistics

Uncertainty, seed agreement and cost for the final results, computed by
`stats.py` in the folder from the committed results (no model call). The
headline numbers with 95% Wilson intervals:

| Measure | Result |
| --- | --- |
| SimUX (+ sweep) on the 41 seeded bugs | 32/41, 78% (63–88%) |
| axe-core, single-prompt LLM | 5/41 each, 12% (5–26%) |
| SimUX vs axe-core, exact McNemar | 30 vs 3 discordant bugs, p = 1.4e-06 |
| Persona bugs found (14 personas) | 30/36, 83% (68–92%) |
| Attributed to the persona | 25/36, 69% (53–82%) |
| Clean-page runs with any finding | 1/180, 0.6% (0–3%) |
| Bug × condition cells where all 5 seeds agree | 105/111, 95% (89–97%) |

The intervals are wide because 41 bugs and 5 seeds are small samples; the
gap to axe-core and the single prompt is still far outside them. The cost
table (steps and seconds per run, per persona) is in `summary.md`.

## 2026-12-05-ablation

Is a finding caused by the persona's coded constraints, or by the model
playing a role? There is no role text to remove: every persona and the
baseline get the same generic system prompt (`agent/llm.py`), so a persona
differs only in its harness config. The ablation switches off one constraint
at a time (`run_ablation.py` in the folder: the persona as configured, with
one axis set to the baseline's value) and reruns the persona on the buggy
page, 5 seeds, same model. `table.py` builds `summary.md`.

| Bug | Persona | Constraint switched off | Full persona | Constraint off |
| --- | --- | --- | --- | --- |
| B7 | P2 memoryless | memory (history window lifted to the step cap) | 5/5 | **0/5** |
| B11 | P3 low_literacy | perception (full tree, no vocabulary filter) | 5/5 | **0/5** |
| B13 | P4 screen_reader | perception (full tree, no linear window) | 5/5 | **0/5** |
| B16 | P5 keyboard_only | actions (click, scroll and back allowed) | 5/5 | **0/5** |
| B19 | P6 touch_imprecise | perturbation (no mis-taps) | 4/5 | **0/5** |
| B20 | P7 low_vision_zoom | environment (desktop window, normal text) | 5/5 | **0/5** |
| B28 | P10 slow_network | environment (fast, reliable network) | 5/5 | **0/5** |

Every finding disappears when its one constraint is off, with the rest of
the persona unchanged: the constraint, enforced in code, is what finds the
bug. In 6 of 7 the bug was still on the path (triggered 5/5) and the persona
simply was not hurt by it, e.g. P5 clicked past the illogical focus order,
P2 remembered the reference. B19's trigger is the mis-tap itself, so it
cannot happen without the perturbation. Aborted runs (Groq quota) were
rerun and are excluded, as in the main protocol.
