# Evaluation: help_seeker

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B30 | `help_unreachable` | 4/4 | 0/3 | 0/3 | 4/4 | 4/4 | yes | yes |
| B31 | `help_inconsistent` | 3/3 | 0/3 | 0/3 | 3/3 | 3/3 | yes | yes |

- Runs: 31 (12 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 1.0 (2/2)
- Recall, attributed to the persona (baseline silent too): 1.0 (2/2)
- Precision (expected signal / all persona findings): 1.0
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 11.63; mean seconds: 132.44
