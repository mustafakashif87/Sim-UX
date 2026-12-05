"""Statistics over the final evaluation, from committed results only (no model).

    python evaluation/2026-12-05-statistics/stats.py   # writes summary.md beside it

- 95% Wilson intervals for recall and the false-alarm rate (5 seeds and 41 bugs
  are small samples; the interval says how much the point estimate could move).
- Exact McNemar test, SimUX vs each other system on the same 41 bugs.
- Seed agreement: how often all 5 seeds of a bug and condition agree.
- Cost per run: steps, seconds and status, per persona.
"""

import csv
import json
import math
from collections import Counter
from pathlib import Path

EVAL = Path(__file__).resolve().parent.parent
FOLDERS = [
    EVAL / "2026-11-25-rescore/p1-error_prone",
    EVAL / "2026-12-05-b8-rescore/p2-memoryless",
    EVAL / "2026-11-25-rescore/p3-low_literacy",
    *sorted((EVAL / "2026-12-04-p4-p14-final").iterdir()),
]
EXCLUDED = {"aborted_provider", "crashed"}


def wilson(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    if n == 0:
        return (0.0, 0.0)
    p = k / n
    centre = (p + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return (max(0.0, centre - half), min(1.0, centre + half))


def mcnemar_exact(b: int, c: int) -> float:
    """Two-sided exact p-value: b, c are the discordant pairs."""
    n = b + c
    if n == 0:
        return 1.0
    tail = sum(math.comb(n, i) for i in range(min(b, c) + 1)) / 2**n
    return min(1.0, 2 * tail)


def pct(k: int, n: int) -> str:
    lo, hi = wilson(k, n)
    return f"{k}/{n} ({100 * k / n:.0f}%, 95% CI {100 * lo:.0f}–{100 * hi:.0f}%)"


def main() -> None:
    assert wilson(5, 5)[0] > 0.56 and wilson(0, 10)[1] < 0.31  # known values
    assert abs(mcnemar_exact(0, 6) - 0.03125) < 1e-9

    out = ["# Statistics on the final evaluation (5 Dec 2026)", ""]
    out += ["Computed by `stats.py` in this folder from the committed results; no model call.", ""]

    # Comparison on all 41 seeded bugs
    table = json.loads((EVAL / "2026-12-05-comparison/table.json").read_text("utf-8"))
    n = len(table)
    simux = [r["detected"]["simux"] or r["detected"]["keyboard_sweep"] for r in table]
    out += ["## Detection on the 41 seeded bugs", ""]
    out += ["| System | Detected | Exact McNemar vs SimUX (+ sweep) |", "| --- | --- | --- |"]
    out.append(f"| SimUX personas + keyboard sweep | {pct(sum(simux), n)} | |")
    out.append(f"| SimUX personas | {pct(sum(r['detected']['simux'] for r in table), n)} | |")
    for system, label in (("axe", "axe-core 4.10.2"), ("single_prompt", "Single-prompt LLM")):
        other = [r["detected"][system] for r in table]
        b = sum(s and not o for s, o in zip(simux, other, strict=True))
        c = sum(o and not s for s, o in zip(simux, other, strict=True))
        p = mcnemar_exact(b, c)
        out.append(f"| {label} | {pct(sum(other), n)} | {b} vs {c} discordant, p = {p:.1e} |")
    out.append("")

    # Per persona
    rows_all = []
    per = []
    for folder in FOLDERS:
        rows = [
            r
            for r in csv.DictReader((folder / "runs.csv").open(encoding="utf-8"))
            if r["status"] not in EXCLUDED
        ]
        m = json.loads((folder / "metrics.json").read_text("utf-8"))["summary"]
        rows_all += rows
        clean = [r for r in rows if r["condition"] == "persona_clean"]
        persona_runs = [r for r in rows if r["condition"] != "baseline_buggy"]
        per.append((rows[0]["persona"], m, clean, persona_runs))

    found = sum(m["found_bugs"] for _, m, _, _ in per)
    attributed = sum(m["attributed_bugs"] for _, m, _, _ in per)
    bugs = sum(m["bugs"] for _, m, _, _ in per)
    clean = [r for _, _, c, _ in per for r in c]
    alarms = sum(1 for r in clean if r["signals"])
    out += ["## Persona protocol (14 personas, 5 seeds, 3 conditions)", ""]
    out.append(f"- Runs kept: {len(rows_all)}")
    out.append(f"- Bugs found (stable on buggy, silent on clean): {pct(found, bugs)}")
    out.append(f"- Bugs attributed to the persona (baseline silent): {pct(attributed, bugs)}")
    out.append(f"- Clean-page runs with any finding: {pct(alarms, len(clean))}")
    out.append("")

    # Seed agreement
    by_cell: dict[tuple, list[int]] = {}
    for r in rows_all:
        by_cell.setdefault((r["persona"], r["bug"], r["condition"]), []).append(int(r["detected"]))
    full = {k: v for k, v in by_cell.items() if len(v) == 5}
    unanimous = sum(1 for v in full.values() if sum(v) in (0, 5))
    dist = Counter(sum(v) for k, v in full.items() if k[2] == "persona_buggy")
    out += ["## Seed agreement", ""]
    out.append(
        f"- Bug × condition cells with 5 kept seeds: {len(full)}; all 5 seeds agree "
        f"(0/5 or 5/5): {pct(unanimous, len(full))}"
    )
    out.append(
        "- Persona on the buggy page, detections out of 5: "
        + ", ".join(f"{k}/5: {dist.get(k, 0)}" for k in range(5, -1, -1))
    )
    out.append("")

    # Cost
    out += ["## Cost per run (persona on buggy and clean pages)", ""]
    out += [
        "| Persona | Runs | Mean steps | Mean seconds | Succeeded | Gave up | Step cap |",
        "| --- | --- | --- | --- | --- | --- | --- |",
    ]
    for name, _, _, runs in per:
        status = Counter(r["status"] for r in runs)
        steps = sum(int(r["steps"]) for r in runs) / len(runs)
        secs = sum(float(r["seconds"] or 0) for r in runs) / len(runs)
        out.append(
            f"| {name} | {len(runs)} | {steps:.1f} | {secs:.0f} | {status['succeeded']} | "
            f"{status['gave_up']} | {status['step_cap']} |"
        )
    out.append("")
    (Path(__file__).parent / "summary.md").write_text("\n".join(out), encoding="utf-8")


if __name__ == "__main__":
    main()
