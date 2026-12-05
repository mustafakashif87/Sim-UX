# SimUX: Project Status

_Last updated: 5 Dec 2026. Repo `main` is at `7b59205` (PR #124)._

SimUX tests web pages with simulated users. An LLM agent drives a real browser
as one of 14 personas, each with a specific limit (typos, no memory, low
literacy, screen reader, keyboard only, slow network, and so on). Detectors read
the run's log and report usability and accessibility problems. Each finding says
what went wrong, where it is and what to change, ranked by severity.

**Deadline:** FYP-1 Final, week 16 (15–21 Dec 2026).

---

## 1. Where things are

| Part | Where |
| --- | --- |
| Code | github.com/mustafakashif87/Sim-UX (`main`) |
| Web app | https://sim-ux-tawny.vercel.app |
| API | https://simux-api.wonderfulsea-5cd0cfe6.centralindia.azurecontainerapps.io (`/health`, `/options`, `POST /runs`, `/runs/{id}`) |
| Test app (seeded bugs) | GitHub Pages, from `test-app/` |
| API image | `ghcr.io/mustafakashif87/sim-ux-api:latest` (CD pushes it on merge) |
| Evaluation results | `evaluation/` (one folder per date, headline tables in `evaluation/README.md`) |
| Persona spec | `docs/persona-design-spec.md`, `docs/persona-catalogue.md` |
| Demo pages | `examples/showcase/` (six pages in different UI styles, for paste-HTML checks) |
| Mid report (LaTeX) | `FYP 1/SimUX_Mid_Report` (built in WSL with `build.sh`) |

---

## 2. What is done

### System
- **Agent** (`agent/`): drives Playwright as a persona, logs every step, retries
  rate limits across a pool of up to 9 Groq keys per `.env`, stops a run after a
  time limit (`SIMUX_RUN_TIME_LIMIT`, default 600 s).
- **14 personas** (`personas/`), split into two groups:
  - *Human*: P1 error-prone, P2 memoryless, P8 skimmer, P9 interrupted, P11–P14
    (help seeker, habitual, power user, older adult).
  - *Condition*: P3 low literacy, P4 screen reader, P5 keyboard only,
    P6 touch imprecise, P7 low-vision zoom, P10 slow network.
  - Supervisor sign-off on all 14 is done (PA-07).
- **41 seeded bugs**: B1–B36 for personas plus SB-01–SB-05 for the scan, in the
  test app; buggy and clean version of each page.
- **Detectors and grounding** (`grounding/`): each finding carries `problem`,
  `fix`, `where`, a WCAG/Nielsen citation and a 1–4 severity. Page-fact
  detectors (unnamed controls, missing structure, focus not visible, etc.)
  report even when the persona finishes the task.
- **Rule scan** with severity per item, plus a keyboard sweep.
- **Own pages**: users can paste HTML (runs offline, sandboxed); URL input is
  behind `SIMUX_ALLOW_URLS=1`.
- **API** (`api/`, FastAPI) and **web front end** (`web/`, Vercel):
  pick personas, run a check, see a ranked results list per page.
- **GitHub Action** (`action.yml`) to run SimUX in CI.
- **CI/CD**: unit + e2e tests (420+), CI green on `main`.

### FYP-2 modules pulled forward
- **Module B, severity-ranked report**: done (PR #117).
- **Module A, remediation** (suggested fixes, Verified Resolution Rate):
  fixes are in findings; the verify-after-fix loop is not built.

### Evaluation (model: `groq/openai/gpt-oss-120b`, temperature 0)
Each persona runs 5 seeds × 3 conditions: persona on the buggy page, persona
on the clean page, baseline (no persona) on the buggy page.

- **Found** = the bug's signal shows on the buggy page and stays quiet on the
  clean page.
- **Attributed** = found, and the baseline missed it (the persona caused it).

**Comparison on all 41 seeded bugs, final 5-seed runs for every persona
(5 Dec, `evaluation/2026-12-05-comparison/`):**

| System | Seeded bugs detected (of 41) |
| --- | --- |
| SimUX personas | **30** |
| SimUX personas + keyboard sweep | **32** |
| axe-core 4.10.2 | 5 |
| Single-prompt LLM | 5 |

Missed by every system: B1–B4, B18 (B8 is found since the 5 Dec `lost_location` page-fact rule). False alarms: 1 in about 84 P1–P3
clean-page runs (P2) and 0 in 120 P4–P14 clean-page runs. Citation
validity: 100%.

**P4–P14 final 5-seed evaluation (356 of 360 runs; only 4 B35 baseline runs
missing, blocked by Groq's 8k request limit):** found **23 of 24** bugs (96%), attributed
**22 of 24** (B35 on 1 baseline seed), **0 findings in 120 clean-page runs**. Page-fact
bugs: found 10/10, attributed 9/10; behavioural bugs: found 13/14, attributed
13/14. Not found: B18 (triggers in 3 of 5 seeds). Not attributed: B14 (the
baseline stalls on the same `div` picker). Full table and caveats:
`evaluation/README.md`, folder `evaluation/2026-12-04-p4-p14-final/`.
Older folders `2026-12-03-p4-p14-full5seed` and `2026-12-04-p4-p14` ran on code
with known faults (fixed in PR #121): **do not quote them.**

---

## 3. What is left

| # | Task | Status / notes |
| --- | --- | --- |
| 1 | Deploy the latest API image to Azure | Done 5 Dec: new revision live; a scan on the hosted API returns the scan severity (#117). |
| 2 | W3C BAD external benchmark | Done 5 Dec (`evaluation/2026-12-05-w3c-bad/`). Scan: 22 of 110 W3C failures (axe 18), 0 false alarms. Personas: screen_reader 8 hits, 0 false alarms; low_vision_zoom 0 hits, 4 false alarms on 1.4.4 (its 320 px + 2× text setting is stricter than 1.4.4). Full-tree personas hit HTTP 413 on these pages. **Do not commit W3C page copies** (licence). |
| – | Statistics and ablation | Done 5 Dec: `evaluation/2026-12-05-statistics/` (Wilson CIs, McNemar p = 1.4e-06 vs axe, seed agreement 95%, cost per run) and `evaluation/2026-12-05-ablation/` (7 attributed bugs, one constraint off: every one 5/5 or 4/5 → 0/5). |
| 3 | Module A remediation loop | FYP-2 scope, not needed for FYP-1. Apply a fix, rerun, measure Verified Resolution Rate. B4, B1, B5 first. |
| 4 | Final report | Update the LaTeX report with the final numbers: comparison, statistics, ablation and W3C BAD are all in `evaluation/README.md`. |
| 5 | Release tag, backup demo, rehearsal | `v1.0` released 5 Dec (tag on `50ac3ed`). Left: backup video in case the hosted API is slow, and a rehearsal with `docs/demo-script.md`. |
| 6 | Cleanup | Done 5 Dec: only `main` remains (each PR deletes its branch on merge). |

---

## 4. How to run things

**Setup**
```bash
python -m venv .venv && .venv/Scripts/activate      # Windows Git Bash
pip install -e ".[dev,browser,api]"
playwright install chromium
cp .env.example .env    # add LLM_API_KEY, LLM_API_KEY_2 ... LLM_API_KEY_9
pytest                  # unit tests
```

**Groq keys:** the key pool reads at most 9 slots per `.env`
(`LLM_API_KEY` to `LLM_API_KEY_9`); `_10` and above are ignored. Keys from the
same Groq organisation share one daily quota. To check a key without spending
tokens: `GET https://api.groq.com/openai/v1/models`.

**Resume the final P4–P14 eval** (two Git Bash windows, outside Claude Code,
because the PC runs low on memory):
```bash
# window 1
simux-tools/run_full_split.sh simux-eval   screen_reader keyboard_only touch_imprecise low_vision_zoom skimmer
# window 2
simux-tools/run_full_split.sh simux-eval-2 interrupted slow_network help_seeker habitual power_user older_adult
```
Output goes to `eval-runs/final-<persona>/`, logs to
`simux-tools/final_split_1.out` and `final_split_2.out`. Check no old loop is
still running before starting (`eval-runs/run_evals-<worktree>.lock`).

**Compare with other tools:** `python -m agent.compare` (needs axe-core at
`simux-tools/axe-4.10.2/axe.min.js`).

**Rescore without new model calls:** `python -m agent.evaluate ... --rescore`
(needs the raw `runs/` logs, which are not in git).

---

## 5. Known limits (for the report)

- P1's typos B1–B3 rarely trigger: the model corrects its own typos.
- Strict attribution is low for P1–P3 (2 of 12): the baseline often hits the
  same bug.
- B14 is found but not attributed: the baseline also stalls on the `div`
  picker.
- Smoke rows (1 seed, no baseline) count as "found", never "attributed".
- The hosted API runs 2 checks at once (`SIMUX_WORKERS=2`); extra checks queue.
- Evaluation depends on the Groq free tier, so long runs stop at the daily
  token cap.

---

## 6. Links

- Plan: "SimUX FYP Completion Plan" (Claude Doc)
- Handoff: "SimUX Handoff 2: Results, Fixes and Quota" (Claude Doc)
- Full evaluation notes and caveats: `evaluation/README.md`
