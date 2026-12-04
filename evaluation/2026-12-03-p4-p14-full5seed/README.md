# P4-P14 full 5-seed evaluation (2026-12-03)

> **Superseded; do not quote these numbers.** These runs used the persona
> code from before PR #121, which fixed faults that made several rows
> misleading (see `evaluation/README.md`, section 2026-12-04-p4-p14). The
> current results are in `evaluation/2026-12-04-p4-p14-final/`.

The full evaluation protocol (--seeds 5, no --conditions override, matching
P1-P3's existing runs) for the 11 extension personas, closing the gap the
2026-11-25-rescore snapshot flagged: those personas had only run a 1-seed
smoke pass until now.

Produced by `evaluation/run_evals_full_p4_p14.sh`. Real-model runs
(groq/openai/gpt-oss-120b), 7 rotating keys. Raw logs and llm-cache stay
local (not committed), per the convention in `evaluation/README.md`.

## Completion status

Two personas reached full completion; the rest plateaued short of it after
13 passes (four of them with zero further progress across the last four
passes in a row):

| Persona | Kept / target |
| --- | --- |
| p8-skimmer | 45/45 (complete) |
| p9-interrupted | 30/30 (complete) |
| p7-low_vision_zoom | 44/45 |
| p6-touch_imprecise | 29/30 |
| p10-slow_network | 29/30 |
| p12-habitual | 28/30 |
| p4-screen_reader | 35/45 |
| p13-power_user | 25/30 |
| p5-keyboard_only | 22/30 |
| p14-older_adult | 10/15 |
| p11-help_seeker | 7/30 |

## Why it plateaued: a real model-reliability limitation, not quota

Every persona's remaining gap traces to the same repeatable failure mode,
confirmed on four separate persona/page combinations (`size-a.html` for
screen_reader, `appointment-a.html` for older_adult, `claim-a.html`/
`claim-b.html` for help_seeker, `cart-a.html` for touch_imprecise): Groq's
`openai/gpt-oss-120b` consistently returns `HTTP 400: Failed to
validate/generate JSON` on these specific pages, not a rate limit. This
repeats identically across many retries and several passes, so it will not
clear with more attempts. This belongs in Current Limitations as a model
reliability caveat distinct from SimUX's own detection capability.

## B16/B26/B27 fix verification

B16 is P5 `keyboard_only`'s bug (`focus_order_illogical`) and B26/B27 are P9
`interrupted`'s bugs (`timeout_no_warning`, `state_lost_on_reload`) — the
three bugs the 27 Nov PRs (#84) fixed. `p9-interrupted` completed in full
(30/30) under the current code, and `p5-keyboard_only` ran 22 of its 30
target runs before plateauing on an unrelated page (`filters-a.html`'s
remaining attempts hit the same JSON-failure pattern, not a regression in
the fix itself). See each persona's `runs.csv` for the per-run detail.

## Reading the numbers

Each persona's `metrics.json`/`summary.md` is `agent.evaluate`'s own output,
unedited. Some headline `recall` figures here look lower than the
2026-11-25 smoke pass's first signal for the same persona; that is expected
with a fuller 5-seed sample (and, for `interrupted`, reflects the baseline
condition sharing the same signal on an unconstrained run, not a detection
failure specific to the persona) — read the per-bug table in each
`summary.md` before quoting a single number.
