# Evaluation: help_seeker

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B30 | `help_unreachable` | 0/0 | 0/0 | 0/1 | 0/0 | 0/0 | no | no |
| B31 | `help_inconsistent` | 2/2 | 0/2 | 0/2 | 2/2 | 2/2 | yes | yes |

- Runs: 14 (7 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 0.5 (1/2)
- Recall, attributed to the persona (baseline silent too): 0.5 (1/2)
- Precision (expected signal / all persona findings): 1.0
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 5.57; mean seconds: 34.71
