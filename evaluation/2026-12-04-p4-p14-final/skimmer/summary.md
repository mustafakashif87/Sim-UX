# Evaluation: skimmer

Model: groq/openai/gpt-oss-120b. Every run is counted; k/n per condition.

| Bug | Signal | Persona on buggy | Baseline on buggy | Persona on clean | Triggered | Detected given trigger | Stable | Attributed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B23 | `key_info_buried` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |
| B24 | `cta_below_fold` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |
| B25 | `headings_not_descriptive` | 5/5 | 0/5 | 0/5 | 5/5 | 5/5 | yes | yes |

- Runs: 47 (2 excluded: provider or harness failure)
- Recall, found (stable on buggy, silent on clean): 1.0 (3/3)
- Recall, attributed to the persona (baseline silent too): 1.0 (3/3)
- Precision (expected signal / all persona findings): 1.0
- False-positive rate (findings / clean runs): 0.0
- Citation validity (verified / generated quotes): 1.0
- Mean steps per run: 1.44; mean seconds: 3.96
