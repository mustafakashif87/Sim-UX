"""The rule scan (agent.scan) and explore mode on pasted HTML: real Chromium, no API key."""

import json
import threading

from agent.fake_model import FakeModel, click, give_up
from agent.run import EXPLORE_TEXT, execute_own
from agent.scan import same_origin_links, scan, wcag_criteria

BAD_PAGE = """<!doctype html><html><head><title></title></head><body>
<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
<form><input type="text" name="email" placeholder="Email"><button>Send</button></form>
<a href="/a">click here</a></body></html>"""

GOOD_PAGE = """<!doctype html><html lang="en"><head><title>Contact us</title></head><body>
<nav><a href="/">Home</a> <a href="/help">Help</a></nav><main><h1>Contact us</h1>
<form><label for="e">Email</label><input id="e" type="email" name="email">
<button>Send</button></form></main></body></html>"""


def in_thread(fn):
    """Sync Playwright refuses to start inside pytest's asyncio loop on some setups."""
    out = {}
    t = threading.Thread(target=lambda: out.update(value=fn()))
    t.start()
    t.join(120)
    return out["value"]


def test_scan_reports_wcag_and_nielsen_problems():
    (page,) = in_thread(lambda: scan(html=BAD_PAGE))["pages"]
    rules = {v["rule"]: v for v in page["axe"]}
    assert "WCAG 1.1.1" in rules["image-alt"]["criteria"]
    checks = {h["check"]: h["criterion"] for h in page["heuristics"]}
    assert checks["no_title"] == "Nielsen 1"
    assert checks["vague_link_text"] == "Nielsen 2"
    assert checks["placeholder_only_label"] == "Nielsen 6"
    assert checks["weak_input_type"] == "Nielsen 5"
    assert checks["no_help_near_form"] == "Nielsen 10"
    assert rules["image-alt"]["severity"] == 4  # axe impact critical
    assert {h["severity"] for h in page["heuristics"]} == {2}
    severities = [v["severity"] for v in page["axe"]]
    assert severities == sorted(severities, reverse=True)  # most severe first
    json.dumps(page)  # the API stores it as scan.json


def test_scan_is_quiet_on_a_clean_page():
    heard = []
    (page,) = in_thread(lambda: scan(html=GOOD_PAGE, on_page=heard.append))["pages"]
    assert heard == [page]  # the API's live progress hears each page
    assert page["axe"] == [] and page["heuristics"] == [] and page["keyboard"] == []


def test_explore_runs_with_no_task_and_no_goal(tmp_path):
    model = FakeModel([click("Send"), give_up()])
    result, _ = in_thread(lambda: execute_own(None, None, model, tmp_path, html=GOOD_PAGE))
    assert result.status == "gave_up" and result.meta["task"] == "explore"
    assert len(result.steps) == 2


def test_helpers():
    assert wcag_criteria(["wcag2a", "wcag111", "wcag1410", "best-practice"]) == [
        "WCAG 1.1.1",
        "WCAG 1.4.10",
    ]
    links = ["/b#x", "https://other.org/", "/b", "c", "mailto:a@b.c"]
    assert same_origin_links("http://h/a/", links) == ["http://h/b", "http://h/a/c"]
    assert "give up" in EXPLORE_TEXT
