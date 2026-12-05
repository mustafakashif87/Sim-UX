# Statistics on the final evaluation (5 Dec 2026)

Computed by `stats.py` in this folder from the committed results; no model call.

## Detection on the 41 seeded bugs

| System | Detected | Exact McNemar vs SimUX (+ sweep) |
| --- | --- | --- |
| SimUX personas + keyboard sweep | 32/41 (78%, 95% CI 63–88%) | |
| SimUX personas | 30/41 (73%, 95% CI 58–84%) | |
| axe-core 4.10.2 | 5/41 (12%, 95% CI 5–26%) | 30 vs 3 discordant, p = 1.4e-06 |
| Single-prompt LLM | 5/41 (12%, 95% CI 5–26%) | 31 vs 4 discordant, p = 3.5e-06 |

## Persona protocol (14 personas, 5 seeds, 3 conditions)

- Runs kept: 556
- Bugs found (stable on buggy, silent on clean): 30/36 (83%, 95% CI 68–92%)
- Bugs attributed to the persona (baseline silent): 25/36 (69%, 95% CI 53–82%)
- Clean-page runs with any finding: 1/180 (1%, 95% CI 0–3%)

## Seed agreement

- Bug × condition cells with 5 kept seeds: 111; all 5 seeds agree (0/5 or 5/5): 105/111 (95%, 95% CI 89–97%)
- Persona on the buggy page, detections out of 5: 5/5: 29, 4/5: 1, 3/5: 1, 2/5: 0, 1/5: 4, 0/5: 1

## Cost per run (persona on buggy and clean pages)

| Persona | Runs | Mean steps | Mean seconds | Succeeded | Gave up | Step cap |
| --- | --- | --- | --- | --- | --- | --- |
| error_prone | 80 | 4.2 | 23 | 80 | 0 | 0 |
| memoryless | 30 | 8.6 | 25 | 25 | 1 | 4 |
| low_literacy | 30 | 5.1 | 28 | 26 | 0 | 4 |
| habitual | 20 | 4.9 | 35 | 20 | 0 | 0 |
| help_seeker | 20 | 11.2 | 89 | 15 | 0 | 5 |
| interrupted | 20 | 7.5 | 41 | 20 | 0 | 0 |
| keyboard_only | 20 | 16.1 | 127 | 15 | 0 | 5 |
| low_vision_zoom | 30 | 6.4 | 28 | 30 | 0 | 0 |
| older_adult | 10 | 13.4 | 106 | 6 | 0 | 4 |
| power_user | 20 | 3.8 | 25 | 15 | 0 | 5 |
| screen_reader | 30 | 9.4 | 111 | 24 | 2 | 4 |
| skimmer | 30 | 1.5 | 4 | 30 | 0 | 0 |
| slow_network | 20 | 4.0 | 23 | 20 | 0 | 0 |
| touch_imprecise | 20 | 5.1 | 38 | 20 | 0 | 0 |
