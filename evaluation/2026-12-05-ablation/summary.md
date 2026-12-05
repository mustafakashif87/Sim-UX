# Ablation: one constraint off at a time (5 Dec 2026)

Persona on the buggy page, 5 seeds, same model and prompt. The full persona's
numbers are from the final evaluation. A finding that disappears when one coded
constraint is switched off was caused by that constraint, not by the prompt
(every persona and the baseline get the same generic system prompt).

| Bug | Persona | Constraint switched off | Full persona | Constraint off | Triggered (off) |
| --- | --- | --- | --- | --- | --- |
| B16 | keyboard_only | actions: every browser action allowed (click, scroll, back) | 5/5 | **0/5** | 5/5 |
| B11 | low_literacy | perception: full accessibility tree instead of the persona's filter | 5/5 | **0/5** | 5/5 |
| B20 | low_vision_zoom | environment: desktop window, normal text, fast reliable network | 5/5 | **0/5** | 5/5 |
| B7 | memoryless | memory: history window lifted to the step cap | 5/5 | **0/5** | 5/5 |
| B13 | screen_reader | perception: full accessibility tree instead of the persona's filter | 5/5 | **0/5** | 5/5 |
| B28 | slow_network | environment: desktop window, normal text, fast reliable network | 5/5 | **0/5** | 5/5 |
| B19 | touch_imprecise | perturbation: no mistakes injected | 4/5 | **0/5** | 0/5 |
