# Evaluation: slow_network

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B28 | `no_loading_feedback` | 5/5 | 5/5 | 0/4 | 5/5 | 5/5 | yes | no |
| B29 | `network_failure_silent` | 1/5 | 1/5 | 0/5 | 5/5 | 1/5 | no | no |

- Runs: 37 (8 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 0.5 (1/2)
- Recall, attributed to the persona (baseline silent too): 0.0 (0/2)
- Precision (expected signal / all persona findings): 0.6
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 2.83; mean seconds: 10.46
