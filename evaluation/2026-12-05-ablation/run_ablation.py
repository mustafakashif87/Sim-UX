"""One persona with one harness constraint switched off: agent.evaluate as is,
with load_persona returning the ablated persona.

    python run_ablation.py <axis> --persona memoryless --bugs B7 --seeds 5 \
        --conditions persona_buggy --out ../eval-runs/ablation/memoryless-memory

Axes: perception, actions, memory, perturbation, environment. Each takes the
baseline's value (agent.persona.baseline), except memory, which keeps the
persona's step cap and only lifts the history window to it. Run from a
Sim-UX checkout (its .env holds the keys).
"""

import os
import sys

sys.path.insert(0, os.getcwd())
import agent.detectors.memoryless as memoryless  # noqa: E402
import agent.evaluate as evaluate  # noqa: E402
import agent.persona as P  # noqa: E402

AXES = ("perception", "actions", "memory", "perturbation", "environment")
real_load = P.load_persona


def ablate(persona: P.Persona, axis: str) -> P.Persona:
    data = persona.model_dump()
    if axis == "memory":
        steps = persona.memory.max_steps
        data["memory"] = {"history_turns": steps, "max_steps": steps}
    else:
        data[axis] = P.baseline(persona).model_dump()[axis]
    return P.Persona.model_validate(data)


if __name__ == "__main__":
    axis = sys.argv[1]
    assert axis in AXES, f"axis must be one of {AXES}"
    loader = lambda name: ablate(real_load(name), axis)  # noqa: E731
    evaluate.load_persona = loader
    memoryless.load_persona = loader
    # self-check: the axis changed and nothing else did
    p = real_load("memoryless")
    changed = {k for k, v in ablate(p, axis).model_dump().items() if v != p.model_dump()[k]}
    assert changed <= {axis}, changed
    sys.exit(evaluate.main(sys.argv[2:]))
