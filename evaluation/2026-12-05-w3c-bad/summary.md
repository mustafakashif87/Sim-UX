# W3C BAD benchmark (5 Dec 2026)

SimUX on W3C's Before and After Demonstration, the 8 live pages at w3.org/WAI/demos/bad/ (never
copied). Ground truth: W3C's own per-page WCAG 2.0 reports, 110 page-criterion failures on the 4
"before" pages. A hit is a criterion SimUX reports on a "before" page that W3C fails there;
anything reported on an "after" page is a false alarm, except WCAG 2.1/2.2-only criteria (1.4.10,
2.4.11, 4.1.3 and others), which the demo predates and W3C never assessed.

Rule scan: `agent.scan` (axe-core 4.10.2, keyboard sweep, heuristics; no model). Personas: one
explore run per page (no task), seed 1, gpt-oss-120b at temperature 0, each run capped at 240 s
(`time_cap`: scored on the steps it took). `aborted_provider` rows are HTTP 413: one request
over Groq's free-tier 8,000 tokens, not runnable there. Per-run rows: `persona_runs.jsonl`.
Discussion: `evaluation/README.md`.

| System | W3C failures found (of 110) | False alarms on the fixed pages |
| System | W3C failures found (of 110) | False alarms on the fixed pages |
| --- | --- | --- |
| axe-core | 18 | 0 |
| SimUX scan | 22 | 0 |
| SimUX personas | 8 | 4 (home:1.4.4, news:1.4.4, survey:1.4.4, tickets:1.4.4) |
| SimUX scan + personas | 22 | 4 (home:1.4.4, news:1.4.4, survey:1.4.4, tickets:1.4.4) |

| Persona | Page | Version | Status | Steps | Signals |
| --- | --- | --- | --- | --- | --- |
| low_vision_zoom | home | after | step_cap | 25 | focus_obscured, reflow_failure, text_clipped |
| low_vision_zoom | home | before | step_cap | 25 | reflow_failure, text_clipped |
| low_vision_zoom | news | after | step_cap | 25 | reflow_failure, text_clipped |
| low_vision_zoom | news | before | step_cap | 25 | reflow_failure, text_clipped |
| low_vision_zoom | survey | after | step_cap | 25 | reflow_failure, text_clipped |
| low_vision_zoom | survey | before | time_cap | 16 | reflow_failure, text_clipped |
| low_vision_zoom | tickets | after | step_cap | 25 | reflow_failure, text_clipped |
| low_vision_zoom | tickets | before | step_cap | 25 | reflow_failure, text_clipped |
| screen_reader | home | after | time_cap | 15 | - |
| screen_reader | home | before | time_cap | 21 | image_only_info, status_not_announced, unnamed_control |
| screen_reader | news | after | time_cap | 17 | - |
| screen_reader | news | before | time_cap | 16 | image_only_info, unnamed_control |
| screen_reader | survey | after | time_cap | 16 | status_not_announced |
| screen_reader | survey | before | time_cap | 15 | image_only_info, unnamed_control |
| screen_reader | tickets | after | time_cap | 16 | - |
| screen_reader | tickets | before | time_cap | 17 | image_only_info, unnamed_control |
| skimmer | home | after | time_cap | 6 | - |
| skimmer | home | before | time_cap | 6 | - |
| skimmer | news | after | time_cap | 9 | - |
| skimmer | news | before | time_cap | 6 | - |
| skimmer | survey | after | time_cap | 8 | - |
| skimmer | survey | before | aborted_provider | 2 | - |
| skimmer | tickets | after | time_cap | 7 | - |
| skimmer | tickets | before | aborted_provider | 2 | - |
