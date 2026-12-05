# Evaluation: low_vision_zoom

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B20 | `reflow_failure` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |
| B21 | `focus_obscured` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |
| B22 | `text_clipped` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |

- Runs: 48 (3 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 1.0 (3/3)
- Recall, attributed to the persona (baseline silent too): 1.0 (3/3)
- Precision (expected signal / all persona findings): 1.0
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 4.8; mean seconds: 20.49
