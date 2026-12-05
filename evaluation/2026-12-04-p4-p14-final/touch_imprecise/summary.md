# Evaluation: touch_imprecise

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B18 | `mis_tap_consequence` | 3/5 | 0/5 | 0/5 | 3/5 | 3/3 | no | no |
| B19 | `target_too_small` | 4/5 | 0/5 | 0/5 | 4/5 | 4/4 | yes | yes |

- Runs: 39 (9 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 0.5 (1/2)
- Recall, attributed to the persona (baseline silent too): 0.5 (1/2)
- Precision (expected signal / all persona findings): 0.5
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 4.07; mean seconds: 27.18
