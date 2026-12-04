# Evaluation: screen_reader

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B13 | `status_not_announced` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |
| B14 | `non_semantic_control` | 0/0 | 0/0 | 0/5 | 0/0 | 0/0 | no | no |
| B15 | `no_structure` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |

- Runs: 40 (5 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 0.667 (2/3)
- Recall, attributed to the persona (baseline silent too): 0.667 (2/3)
- Precision (expected signal / all persona findings): 1.0
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 4.94; mean seconds: 50.79
