# Evaluation: older_adult

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B36 | `data_lost_on_timeout` | 3/4 | 0/2 | 0/4 | 4/4 | 3/4 | no | no |

- Runs: 28 (18 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 0.0 (0/1)
- Recall, attributed to the persona (baseline silent too): 0.0 (0/1)
- Precision (expected signal / all persona findings): 0.6
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 10.9; mean seconds: 83.62
