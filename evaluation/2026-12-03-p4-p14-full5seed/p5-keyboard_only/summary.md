# Evaluation: keyboard_only

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B16 | `focus_order_illogical` | 4/4 | 0/5 | 0/5 | 4/4 | 4/4 | yes | yes |
| B17 | `focus_not_visible` | 0/0 | 0/5 | 0/3 | 0/0 | 0/0 | no | no |

- Runs: 30 (8 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 0.5 (1/2)
- Recall, attributed to the persona (baseline silent too): 0.5 (1/2)
- Precision (expected signal / all persona findings): 1.0
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 7.23; mean seconds: 47.78
