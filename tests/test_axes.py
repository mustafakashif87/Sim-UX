"""Extension axes (persona catalogue, build steps 1 and 2): schema, the
geometry filters, and the new action rules. Pure: Views are built by hand."""

import pytest
from pydantic import ValidationError

from agent.actions import ActionPolicy, validate
from agent.contracts import Action
from agent.perception import (
    Box,
    RefTarget,
    View,
    apply_filters,
    assign_refs,
    parse_snapshot,
    render,
    walk,
)
from agent.persona import Environment, Persona, baseline, load_persona

TREE = """- heading "Shoes" [level=1]
- paragraph: Pick a size from the list below to see stock in your nearest shop today.
- button "Add to basket"
- contentinfo:
  - link "Terms\""""


def parsed():
    nodes = parse_snapshot(TREE)
    assign_refs(nodes)
    return nodes


def view_with(nodes, boxes, **kw):
    by_ref = {n.ref: n for n in walk(nodes) if n.ref}
    return View(
        viewport=Box(0, 0, 320, 256),
        boxes={id(by_ref[r]): Box(*b) for r, b in boxes.items()},
        **kw,
    )


class TestViewportOnly:
    def test_off_screen_nodes_are_dropped(self):
        nodes = parsed()
        # heading and paragraph on screen; button and footer below the fold
        view = view_with(
            nodes,
            {"e1": (0, 0, 300, 30), "e2": (0, 40, 300, 60), "e3": (0, 600, 100, 40),
             "e4": (0, 900, 320, 40), "e5": (0, 910, 50, 20)},
        )  # fmt: skip
        out = render(apply_filters(nodes, ["viewport_only"], view))
        assert "Shoes" in out and "Pick a size" in out
        assert "Add to basket" not in out and "Terms" not in out

    def test_needs_geometry(self):
        with pytest.raises(ValueError, match="needs page geometry"):
            apply_filters(parsed(), ["viewport_only"])


def test_skim_text_cuts_text_not_names():
    out = render(apply_filters(parsed(), ["skim_text"], View(Box(0, 0, 1, 1), skim_max_words=4)))
    assert "Pick a size from …" in out
    assert 'heading "Shoes"' in out and 'button "Add to basket"' in out


class TestLinearWindow:
    def test_window_from_the_top(self):
        nodes = parsed()
        view = view_with(nodes, {"e1": (0, 0, 300, 30)}, window_nodes=2)
        out = render(apply_filters(nodes, ["linear_window"], view))
        assert "Shoes" in out and "Pick a size" in out and "Add to basket" not in out

    def test_window_follows_focus_and_rotor_lists_headings(self):
        nodes = parsed()
        view = view_with(nodes, {}, window_nodes=2, focused_ref="e5", rotor=("headings",))
        out = render(apply_filters(nodes, ["linear_window"], view))
        assert 'heading "Shoes"' in out  # from the rotor
        assert "Terms" in out and "Pick a size" not in out


class TestActions:
    refs = {"e1": RefTarget("generic", None, 0, 0), "e2": RefTarget("button", "Go", 0, 0)}

    def test_interactive_roles_only(self):
        policy = ActionPolicy(frozenset({"click"}), frozenset(), interactive_roles_only=True)
        div = Action(thought="", action="click", ref="e1")
        assert "cannot be operated" in validate(div, policy, self.refs)
        assert validate(Action(thought="", action="click", ref="e2"), policy, self.refs) is None

    def test_type_focused_only(self):
        policy = ActionPolicy(frozenset({"type"}), frozenset(), type_focused_only=True)
        typing = Action(thought="", action="type", ref="e2", text="x")
        assert "has focus" in validate(typing, policy, self.refs, focused_ref="e1")
        assert validate(typing, policy, self.refs, focused_ref="e2") is None


class TestSchema:
    @pytest.mark.parametrize(
        "pid", ["screen_reader", "keyboard_only", "low_vision_zoom", "skimmer"]
    )
    def test_extension_configs_load_and_need_evidence(self, pid):
        p = load_persona(pid)
        assert p.needs_evidence
        b = baseline(p)
        assert b.perception.filters == ["full_tree"]
        assert not b.actions.interactive_roles_only and not b.actions.type_focused_only
        assert b.environment == Environment()  # an ordinary world
        assert b.needs_evidence  # the same evidence as the persona

    def test_core_personas_log_no_extra_evidence(self):
        for pid in ("error_prone", "memoryless", "low_literacy"):
            assert not load_persona(pid).needs_evidence

    def test_unknown_device_rejected(self):
        data = load_persona("skimmer").model_dump()
        data["environment"]["device"] = "Nokia 3310"
        with pytest.raises(ValidationError, match="unknown device"):
            Persona.model_validate(data)


class TestMisTap:
    refs = {
        "e1": RefTarget("button", "Increase quantity", 0, 0),
        "e2": RefTarget("button", "Remove item", 0, 0),
        "e3": RefTarget("button", "Go to checkout", 0, 0),
        "e4": RefTarget("paragraph", None, 0, 0),
    }
    click_plus = Action(thought="", action="click", ref="e1")

    def perturber(self, sigma=1000.0, cap=1.0):
        from agent.persona import Perturbation
        from agent.perturb import Perturber

        config = Perturbation(mis_tap_sigma_px=sigma, mis_tap_cap=cap, mis_tap_reach_px=12)
        return Perturber(config, seed=1)

    def test_lands_on_the_nearest_neighbour(self):
        # "+" at 58..74, "Remove" 4 px to its right, checkout 4 px below but farther off-centre
        boxes = {"e1": [58, 208, 16, 16], "e2": [78, 208, 16, 16], "e3": [25, 228, 150, 44]}
        out = self.perturber().apply(self.click_plus, self.refs, boxes)
        assert out.perturbation == "mis_tap" and out.executed.ref == "e2"

    def test_misses_when_nothing_is_in_reach(self):
        boxes = {"e1": [0, 0, 44, 44], "e2": [100, 0, 44, 44]}
        out = self.perturber().apply(self.click_plus, self.refs, boxes)
        assert out.perturbation == "mis_tap" and out.executed is None and out.times == 0

    def test_ignores_non_interactive_neighbours(self):
        boxes = {"e1": [0, 0, 16, 16], "e4": [18, 0, 16, 16]}
        assert self.perturber().apply(self.click_plus, self.refs, boxes).executed is None

    def test_rate_follows_ffitts_law(self):
        # sigma 9 px (1.5 mm on an iPhone 13): the guideline 44 px target is
        # missed ~3% of the time, B18's 16 px icon ~61%, B19's 18 px rows ~32%
        p = self.perturber(sigma=9, cap=0.7)

        def rate(w, h, perturber=p):
            return perturber._mis_tap_rate(self.click_plus, {"e1": [0, 0, w, h]})

        assert rate(44, 44) == pytest.approx(0.029, abs=1e-3)
        assert rate(16, 16) == pytest.approx(0.608, abs=1e-3)
        assert rate(390, 18) == pytest.approx(0.317, abs=1e-3)
        assert rate(2, 2) == 0.7  # the cap
        assert rate(2, 2, self.perturber(sigma=0)) == 0

    def test_no_boxes_no_mis_tap(self):
        out = self.perturber().apply(self.click_plus, self.refs, None)
        assert out.perturbation is None


class TestEnterSubmit:
    """P13's accelerator: a submit click with focus in a text field is done
    as Enter there, once per run."""

    refs = {
        "e1": RefTarget("textbox", "Title", 0, 0),
        "e2": RefTarget("button", "Add", 0, 0),
        "e3": RefTarget("link", "Help", 0, 0),
    }
    click_add = Action(thought="", action="click", ref="e2")

    def perturber(self):
        from agent.persona import Perturbation
        from agent.perturb import Perturber

        return Perturber(Perturbation(enter_submit_rate=1.0), seed=1)

    def test_presses_enter_in_the_focused_field_once(self):
        p = self.perturber()
        out = p.apply(self.click_add, self.refs, focused="e1")
        assert out.perturbation == "enter_submit"
        assert out.executed.action == "press" and out.executed.key == "Enter"
        assert out.executed.ref == "e1"
        again = p.apply(self.click_add, self.refs, focused="e1")  # Enter did nothing
        assert again.perturbation is None and again.executed == self.click_add

    def test_only_from_a_text_field_to_a_button(self):
        p = self.perturber()
        assert p.apply(self.click_add, self.refs, focused=None).perturbation is None
        assert p.apply(self.click_add, self.refs, focused="e2").perturbation is None
        link = Action(thought="", action="click", ref="e3")
        assert p.apply(link, self.refs, focused="e1").perturbation is None
