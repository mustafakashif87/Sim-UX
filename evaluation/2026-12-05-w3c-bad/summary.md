# W3C BAD benchmark, rule scan (5 Dec 2026)

SimUX's rule scan (`agent.scan`: axe-core 4.10.2, keyboard sweep, heuristics; no model) on W3C's
Before and After Demonstration, the 8 live pages at w3.org/WAI/demos/bad/ (never copied).
Ground truth: W3C's own per-page WCAG 2.0 reports, 110 page-criterion failures on the 4 "before"
pages. A hit is a criterion SimUX reports on a "before" page that W3C fails there; anything
reported on an "after" page is a false alarm (WCAG 2.1/2.2-only criteria excluded: the demo
predates them). Persona runs were not done: see the README.

| System | W3C failures found (of 110) | False alarms on the fixed pages |
| --- | --- | --- |
| axe-core | 18 | 0 |
| SimUX scan | 22 | 0 |
