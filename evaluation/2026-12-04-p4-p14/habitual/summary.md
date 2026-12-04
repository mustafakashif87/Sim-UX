# Evaluation: habitual

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B32 | `inconsistent_identification` | 0/0 | 0/2 | 0/3 | 0/0 | 0/0 | no | no |
| B33 | `inconsistent_navigation` | 3/3 | 0/3 | 0/3 | 3/3 | 3/3 | yes | yes |

- Runs: 20 (6 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 0.5 (1/2)
- Recall, attributed to the persona (baseline silent too): 0.5 (1/2)
- Precision (expected signal / all persona findings): 1.0
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 4.07; mean seconds: 20.77
