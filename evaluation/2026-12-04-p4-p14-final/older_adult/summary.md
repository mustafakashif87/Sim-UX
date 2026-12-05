# Evaluation: older_adult

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B36 | `data_lost_on_timeout` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |

- Runs: 18 (3 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 1.0 (1/1)
- Recall, attributed to the persona (baseline silent too): 1.0 (1/1)
- Precision (expected signal / all persona findings): 0.556
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 10.27; mean seconds: 76.55
