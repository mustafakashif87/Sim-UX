# Evaluation: interrupted

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B26 | `timeout_no_warning` | 5/5 | 5/5 | 0/5 | 5/5 | 5/5 | yes | no |
| B27 | `state_lost_on_reload` | 5/5 | 5/5 | 0/5 | 5/5 | 5/5 | yes | no |

- Runs: 39 (9 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 1.0 (2/2)
- Recall, attributed to the persona (baseline silent too): 0.0 (0/2)
- Precision (expected signal / all persona findings): 0.5
- False-positive rate (findings / clean runs): 0.5
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 8.27; mean seconds: 5503.56
