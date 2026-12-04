# Evaluation: help_seeker

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B30 | `help_unreachable` | 2/2 | 0/0 | 0/5 | 2/2 | 2/2 | yes | no |
| B31 | `help_inconsistent` | 5/5 | 0/4 | 0/5 | 5/5 | 5/5 | yes | yes |

- Runs: 27 (6 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 1.0 (2/2)
- Recall, attributed to the persona (baseline silent too): 0.5 (1/2)
- Precision (expected signal / all persona findings): 1.0
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 7.67; mean seconds: 53.73
