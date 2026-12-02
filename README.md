# SimUX

[![CI](https://github.com/mustafakashif87/Sim-UX/actions/workflows/ci.yml/badge.svg)](https://github.com/mustafakashif87/Sim-UX/actions/workflows/ci.yml) [![CD](https://github.com/mustafakashif87/Sim-UX/actions/workflows/cd.yml/badge.svg)](https://github.com/mustafakashif87/Sim-UX/actions/workflows/cd.yml)

A multi-persona UI/UX auditor. LLM agents attempt real tasks on a web page under persona constraints enforced in code (what they perceive, what they can do, what they remember, and what goes wrong between intent and action), then report the failures they hit, grounded in Nielsen's 10 heuristics and WCAG 2.2.

FYP 2026–27, Department of AI & Data Science, FAST-NUCES. Supervisor: Ms. Saira Qamar.

## Personas

Fourteen personas in two groups ([catalogue](docs/persona-catalogue.md)). Every limit is enforced in code, never in the prompt.

| Group | What it models | Personas |
| --- | --- | --- |
| **Human personas** | Whole people, defined by how they behave: pace, habits, attention and mistakes | P1 Error-prone, P2 Memoryless first-time user, P8 Skimmer, P9 Interrupted, P11 Help-seeker, P12 Habitual returning user, P13 Expert power user, P14 Older adult |
| **Condition personas** | One access condition each: how someone reads, sees, types, taps or connects | P3 Low-literacy reader, P4 Screen-reader, P5 Keyboard-only, P6 Mobile touch, P7 Low-vision magnifier, P10 Slow connection |

## Status

The P1 Error-prone user runs end to end: it attempts a task on a real page, makes seeded mistakes, and its detectors turn the run into findings. On the seeded test app it reports a duplicate order (B4) and lost form data (B1) on the buggy pages and nothing on the clean ones.

| Built | Not built yet |
| --- | --- |
| Harness (`agent/`): perception, action validator, perturbation, agent loop, scripted fake model | LLM client and demo runner |
| P1 detectors `data_loss_on_error` (B1), `duplicate_submission` (B4) | Detectors for B2, B3, B5; keyboard sweep; baseline mode |
| Persona configs P1, P2, P3 (`personas/`); P3's vocabulary filter is not built | API (`api/`) and web interface (`web/`) |
| Grounding stub (`grounding/`): signal map, verbatim corpus, quote verification, severity | Retrieval and the LLM-written justification |
| Seeded test app (`test-app/`), live at [mustafakashif87.github.io/Sim-UX](https://mustafakashif87.github.io/Sim-UX/) | Evaluation runs (3 conditions × 5 seeds) |

The mid-evaluation target is P1 built end to end and delivered through GitHub CI/CD; the design is in [`docs/persona-design-spec.md`](docs/persona-design-spec.md). After pulling, run `pip install -e ".[dev,browser]"` again whenever `pyproject.toml` changed.

## Repository layout

| Path | What | Owner |
| --- | --- | --- |
| `agent/` | Harness: perception filter, action validator, perturbation layer, agent loop, detectors | Person B |
| `personas/` | One YAML constraint config per persona | Person B |
| `api/` | FastAPI service that starts runs, streams steps and returns findings | Person B |
| `grounding/` | Signal-to-criterion map, corpus entries, citation verification | Person C |
| `web/` | Web interface (from the proposal POC) | Person C |
| `test-app/` | Seeded-bug test pages, buggy and clean versions | Person A |
| `tests/` | pytest suite driven by a scripted fake model | Person B |
| `logs/` | Evaluation run logs | Person A |
| `docs/` | Design spec and project documentation | All |
| `scripts/` | Development helpers (cross-platform git hooks) | All |

## Contributing

`main` changes only through pull requests. Branch from `main` with a prefix that names the work (`feat/`, `fix/`, `test/`, `docs/`, `ci/`), keep each pull request small, and merge once CI passes. Reviews from other members are welcome but not required.

## CI/CD

| Workflow | Runs on | Does |
| --- | --- | --- |
| [`ci.yml`](.github/workflows/ci.yml) | Every pull request and push to `main` | Lint and unit tests; seeded-bug check, browser and end-to-end tests, web build and axe-core scan once those modules exist |
| [`cd.yml`](.github/workflows/cd.yml) | After CI passes on `main` | Deploys `test-app/` to GitHub Pages and smoke-checks the live URL; publishes the API image to ghcr.io |
| [`eval.yml`](.github/workflows/eval.yml) | Manual (Actions tab → Evaluation → Run workflow) | Runs the evaluation protocol with the real model; uploads logs as artifacts |
| [`release.yml`](.github/workflows/release.yml) | Pushing a `v*` tag | Creates a GitHub release with notes from merged pull requests |

Dependabot opens weekly pull requests for GitHub Actions and Python dependency updates.

**Local hooks (lefthook):** lefthook comes with the dev dependencies. Run once per clone:

```bash
# macOS / Linux
python3.12 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
lefthook install
```

```powershell
# Windows (PowerShell); needs Python 3.12 and Git for Windows
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
lefthook install
```

If PowerShell refuses to run `Activate.ps1`, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.

Commits then auto-fix lint and formatting on staged Python files, and pushes run the tests first. CI still checks everything, so a skipped hook never lets a problem into `main`.

**One-time setup outside the repo**

- **Web (Vercel):** import this repository in Vercel with root directory `web/`. Vercel then deploys `main` to production and posts a preview URL on every pull request.
- **Evaluation:** add the `LLM_API_KEY` repository secret (Settings → Secrets and variables → Actions).
- **API host:** once chosen, point it at `ghcr.io/mustafakashif87/sim-ux-api:latest`.
- **Release:** `git tag v0.1-mid-eval && git push origin v0.1-mid-eval`.
