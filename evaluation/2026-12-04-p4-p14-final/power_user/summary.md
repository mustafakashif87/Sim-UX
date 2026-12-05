# Evaluation: power_user

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B34 | `no_enter_submit` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |
| B35 | `no_bulk_action` | 5/5 | 0/1 | 0/5 | 5/5 | 5/5 | yes | yes |

- Runs: 26 (0 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 1.0 (2/2)
- Recall, attributed to the persona (baseline silent too): 1.0 (2/2)
- Precision (expected signal / all persona findings): 0.667
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 4.31; mean seconds: 53.27
