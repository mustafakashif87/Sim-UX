# Evaluation: keyboard_only

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B16 | `focus_order_illogical` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |
| B17 | `focus_not_visible` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |

- Runs: 38 (8 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 1.0 (2/2)
- Recall, attributed to the persona (baseline silent too): 1.0 (2/2)
- Precision (expected signal / all persona findings): 0.909
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 11.7; mean seconds: 88.9
