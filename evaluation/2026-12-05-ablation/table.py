"""Ablation table: each attributed bug with one harness constraint switched
off, against the same persona with every constraint on (no model call).

    python evaluation/2026-12-05-ablation/table.py   # writes summary.md beside it

Reads the ablation runs.csv files in this folder (<persona>-<bug>-no-<axis>/)
and the committed final results for the full persona.
"""

import csv
from pathlib import Path

HERE = Path(__file__).resolve().parent
EVAL = HERE.parent
FULL = {
    "memoryless": EVAL / "2026-12-05-b8-rescore/p2-memoryless",
    "low_literacy": EVAL / "2026-11-25-rescore/p3-low_literacy",
}
EXCLUDED = {"aborted_provider", "crashed"}
WHAT = {
    "memory": "history window lifted to the step cap",
    "perception": "full accessibility tree instead of the persona's filter",
    "actions": "every browser action allowed (click, scroll, back)",
    "perturbation": "no mistakes injected",
    "environment": "desktop window, normal text, fast reliable network",
}


def rate(folder: Path, bug: str, condition: str = "persona_buggy") -> tuple[int, int, int]:
    rows = [
        r
        for r in csv.DictReader((folder / "runs.csv").open(encoding="utf-8"))
        if r["bug"] == bug and r["condition"] == condition and r["status"] not in EXCLUDED
    ]
    return (
        sum(int(r["detected"]) for r in rows),
        sum(int(r["triggered"] or 0) for r in rows),
        len(rows),
    )


def main() -> None:
    lines = [
        "# Ablation: one constraint off at a time (5 Dec 2026)",
        "",
        "Persona on the buggy page, 5 seeds, same model and prompt. The full persona's",
        "numbers are from the final evaluation. A finding that disappears when one coded",
        "constraint is switched off was caused by that constraint, not by the prompt",
        "(every persona and the baseline get the same generic system prompt).",
        "",
        "| Bug | Persona | Constraint switched off | Full persona | Constraint off "
        "| Triggered (off) |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for folder in sorted(p for p in HERE.iterdir() if p.is_dir() and "-no-" in p.name):
        persona_bug, axis = folder.name.split("-no-")
        persona, bug = persona_bug.rsplit("-", 1)
        full_dir = FULL.get(persona, EVAL / "2026-12-04-p4-p14-final" / persona)
        fk, _, fn = rate(full_dir, bug)
        k, t, n = rate(folder, bug)
        lines.append(
            f"| {bug} | {persona} | {axis}: {WHAT[axis]} | {fk}/{fn} | **{k}/{n}** | {t}/{n} |"
        )
    (HERE / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
