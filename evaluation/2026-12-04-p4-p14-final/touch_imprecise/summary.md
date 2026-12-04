# Evaluation: touch_imprecise

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B18 | `mis_tap_consequence` | 2/3 | 0/3 | 0/3 | 2/3 | 2/2 | no | no |
| B19 | `target_too_small` | 1/2 | 0/2 | 0/2 | 1/2 | 1/1 | no | no |

- Runs: 32 (17 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 0.0 (0/2)
- Recall, attributed to the persona (baseline silent too): 0.0 (0/2)
- Precision (expected signal / all persona findings): 0.5
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 3.33; mean seconds: 13.3
