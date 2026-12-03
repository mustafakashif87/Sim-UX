"""Rule scan: crawl a site and check every page against WCAG and Nielsen, no model.

    python -m agent.scan --page order-a            # a test-app page
    python -m agent.scan --url https://example.org --max-pages 5

From the start page, follows same-origin links breadth first, up to
`max_pages` pages. On each page it runs three deterministic checks:

- axe-core (`agent/vendor/axe.min.js`, MPL-2.0): WCAG 2.2 A and AA rules, each
  violation with the success criteria axe tags it with.
- The keyboard sweep (`agent/keyboard_sweep.py`): keyboard traps and controls
  only a mouse can reach.
- Heuristic checks (`HEURISTICS_JS`): page facts that break one of Nielsen's
  heuristics, such as no page title, placeholder-only fields or vague links.
  Rules of thumb, not proof: each says what it saw so a person can judge it.

A persona run finds what only shows when someone uses the page (a lost value,
an error nobody explains); the scan finds what shows on the page as it loads.
The report puts both side by side.
"""

import argparse
import json
import re
import sys
from collections import deque
from collections.abc import Callable
from contextlib import nullcontext
from pathlib import Path
from urllib.parse import urldefrag, urljoin, urlsplit

from playwright.sync_api import Error as PlaywrightError
from playwright.sync_api import Page, sync_playwright

from agent.browser import settle
from agent.keyboard_sweep import sweep
from agent.run import OFFLINE, serve_html
from agent.tasks import check_public_url, serve

AXE_JS = Path(__file__).parent / "vendor" / "axe.min.js"
MAX_PAGES = 10
AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]
# axe tags a criterion as e.g. "wcag111" for 1.1.1 or "wcag1410" for 1.4.10.
_WCAG_TAG = re.compile(r"^wcag(\d)(\d)(\d{1,2})$")

KEYBOARD = {
    "keyboard_trap": (
        "WCAG 2.1.2",
        "Keyboard focus gets stuck: Tab cycles between these controls and never leaves.",
    ),
    "unreachable_control": (
        "WCAG 2.1.1",
        "These controls respond to a mouse click but cannot be reached with Tab.",
    ),
}

# Severity on Nielsen's 1-4 scale, as persona findings have it (grounding.severity):
# axe's impact maps across; a keyboard trap or an unreachable control blocks a
# keyboard user (4); a heuristic check is friction (2). Lists are most severe first.
AXE_SEVERITY = {"critical": 4, "serious": 3, "moderate": 2, "minor": 1}
KEYBOARD_SEVERITY = 4
HEURISTIC_SEVERITY = 2

# Each check returns the elements (as a person would name them) that break it.
# `when` is a page-level condition: an empty list means it passed.
HEURISTICS_JS = r"""() => {
  const name = (el) => (el.getAttribute('aria-label') || (el.labels && el.labels[0] &&
    el.labels[0].innerText) || el.innerText || el.getAttribute('placeholder') ||
    el.getAttribute('name') || el.id || el.tagName.toLowerCase()).trim().slice(0, 60);
  const visible = (el) => {
    const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const fields = [...document.querySelectorAll('input, textarea, select')].filter((el) =>
    visible(el) && !['hidden', 'submit', 'button', 'reset', 'image'].includes(el.type));
  const labelled = (el) => (el.labels && el.labels.length) || el.getAttribute('aria-label') ||
    el.getAttribute('aria-labelledby') || el.getAttribute('title');
  const links = [...document.querySelectorAll('a[href]')].filter(visible);
  const controls = [...document.querySelectorAll('a[href], button, [role=button], [role=link]')];
  const out = {};

  out.no_title = document.title.trim() ? [] : ['<title>'];
  const vague = /^(click here|here|read more|more|learn more|this|link|go)$/i;
  out.vague_link_text = links.filter((a) => vague.test(a.innerText.trim())).map(name);
  const home = links.some((a) => { try { return new URL(a.href).pathname === '/' ||
    /^(home|back|start)/i.test(a.innerText.trim()); } catch { return false; } });
  const nav = document.querySelector('nav, [role=navigation]');
  out.no_way_out = (nav || home) ? [] : ['the whole page'];
  const byText = {};
  links.forEach((a) => { const t = a.innerText.trim().toLowerCase();
    if (t) (byText[t] = byText[t] || new Set()).add(a.href.split('#')[0]); });
  out.same_name_different_place = Object.entries(byText)
    .filter(([, s]) => s.size > 1).map(([t]) => t);
  const kinds = {
    email: /e-?mail/i, tel: /phone|mobile|tel\b/i, number: /\b(age|quantity|qty)\b/i };
  out.weak_input_type = fields.filter((el) => el.type === 'text' && Object.entries(kinds).some(
    ([, re]) => re.test([el.name, el.id, el.getAttribute('autocomplete'), el.placeholder,
      ...(el.labels ? [...el.labels].map((l) => l.innerText) : [])].join(' ')))).map(name);
  out.placeholder_only_label = fields.filter((el) => !labelled(el) && el.placeholder).map(name);
  out.wall_of_text = [...document.querySelectorAll('p, li, td')].filter((el) =>
    visible(el) && el.innerText.split(/\s+/).length > 120)
    .map((el) => el.innerText.slice(0, 50) + '…');
  const hasForm = fields.length > 0;
  const help = controls.some((el) => /help|faq|support|contact|question/i.test(
    (el.innerText || el.getAttribute('aria-label') || '')));
  out.no_help_near_form = hasForm && !help ? ['the form'] : [];
  out.links = links.map((a) => a.href);
  return out;
}"""

# id -> (Nielsen heuristic, title, what to change)
HEURISTICS = {
    "no_title": (
        "Nielsen 1",
        "The page has no title",
        "Give every page a <title> that says where the user is (also WCAG 2.4.2).",
    ),
    "vague_link_text": (
        "Nielsen 2",
        "Links say 'click here' or 'read more'",
        "Name each link by where it goes, in the user's words (also WCAG 2.4.4).",
    ),
    "no_way_out": (
        "Nielsen 3",
        "No navigation and no link home",
        "Add a navigation menu or a clear link back to the start.",
    ),
    "same_name_different_place": (
        "Nielsen 4",
        "Links with the same name go to different places",
        "Give links that go to different places different names.",
    ),
    "weak_input_type": (
        "Nielsen 5",
        "Email or phone fields accept any text",
        "Use type=email, type=tel or type=number so the browser prevents wrong input.",
    ),
    "placeholder_only_label": (
        "Nielsen 6",
        "Fields are labelled only by placeholder text",
        "Add a visible label: the placeholder disappears as soon as the user types.",
    ),
    "wall_of_text": (
        "Nielsen 8",
        "Long blocks of text",
        "Break text over 120 words into short paragraphs or a list.",
    ),
    "no_help_near_form": (
        "Nielsen 10",
        "A form with no help or contact link",
        "Link to help, an FAQ or a contact near the form.",
    ),
}


def wcag_criteria(tags: list[str]) -> list[str]:
    """axe tags to criterion IDs as the corpus writes them: wcag1410 -> WCAG 1.4.10."""
    out = []
    for tag in tags:
        m = _WCAG_TAG.match(tag)
        if m:
            out.append(f"WCAG {m[1]}.{m[2]}.{m[3]}")
    return out


def same_origin_links(base: str, hrefs: list[str]) -> list[str]:
    """Links on `base`'s origin, without fragments, in page order, each once."""
    origin = urlsplit(base)[:2]
    seen: dict[str, None] = {}
    for href in hrefs:
        url = urldefrag(urljoin(base, href))[0]
        if urlsplit(url)[:2] == origin and url != base:
            seen.setdefault(url)
    return list(seen)


def check_page(page: Page) -> dict:
    """axe-core, the keyboard sweep and the heuristic checks on the page as it is."""
    page.add_script_tag(path=str(AXE_JS))
    result = page.evaluate(
        "(tags) => window.axe.run(document, {runOnly: {type: 'tag', values: tags}})", AXE_TAGS
    )
    axe = [
        {
            "rule": v["id"],
            "impact": v.get("impact"),
            "severity": AXE_SEVERITY.get(v.get("impact"), 1),
            "help": v["help"],
            "help_url": v["helpUrl"],
            "criteria": wcag_criteria(v["tags"]),
            "elements": [
                ", ".join(n["target"]) if isinstance(n["target"], list) else str(n["target"])
                for n in v["nodes"][:5]
            ],
            "count": len(v["nodes"]),
        }
        for v in result["violations"]
    ]
    axe.sort(key=lambda v: -v["severity"])
    facts = page.evaluate(HEURISTICS_JS)
    links = facts.pop("links")
    heuristics = [
        {
            "check": check,
            "criterion": crit,
            "title": title,
            "fix": fix,
            "severity": HEURISTIC_SEVERITY,
            "elements": facts[check][:5],
            "count": len(facts[check]),
        }
        for check, (crit, title, fix) in HEURISTICS.items()
        if facts.get(check)
    ]
    keyboard = [
        {
            "check": issue.signal,
            "criterion": KEYBOARD[issue.signal][0],
            "title": KEYBOARD[issue.signal][1],
            "severity": KEYBOARD_SEVERITY,
            "elements": issue.labels[:5],
        }
        for issue in sweep(page)
    ]
    return {
        "title": page.title(),
        "axe": axe,
        "heuristics": heuristics,
        "keyboard": keyboard,
        "links": links,
    }


def crawl(
    page: Page, start: str, max_pages: int = 5, on_page: Callable[[dict], None] | None = None
) -> list[dict]:
    """Breadth first from `start` over same-origin links; one result per page
    that loaded. A page that fails to load is listed with its error.
    `on_page` hears each result as it is made (the API's live progress)."""
    max_pages = max(1, min(max_pages, MAX_PAGES))
    queue, seen, pages = deque([start]), {start}, []

    def add(entry: dict) -> None:
        pages.append(entry)
        if on_page:
            on_page(entry)

    while queue and len(pages) < max_pages:
        url = queue.popleft()
        try:
            response = page.goto(url)
            settle(page)
            if response is not None and not response.ok:
                add({"url": url, "error": f"HTTP {response.status}"})
                continue
            checked = check_page(page)
        except PlaywrightError as e:
            add({"url": url, "error": str(e).splitlines()[0]})
            continue
        for link in same_origin_links(page.url, checked.pop("links")):
            if link not in seen:
                seen.add(link)
                queue.append(link)
        add({"url": url, **checked})
    return pages


def scan(
    page_name: str | None = None,
    html: str | None = None,
    url: str | None = None,
    max_pages: int = 5,
    on_page: Callable[[dict], None] | None = None,
) -> dict:
    """Scan a test-app page, pasted `html` (offline, one page) or a public `url`."""
    if sum(x is not None for x in (page_name, html, url)) != 1:
        raise ValueError("give exactly one of page_name, html and url")
    if page_name is not None:
        source = serve()
    elif html is not None:
        source = serve_html(html)
        max_pages = 1  # pasted HTML is one page; its links lead nowhere
    else:
        source = nullcontext(check_public_url(url))
    with source as where, sync_playwright() as pw:
        start = f"{where}{page_name}.html" if page_name is not None else where
        browser = pw.chromium.launch(proxy=OFFLINE if html is not None else None)
        try:
            pages = crawl(browser.new_page(), start, max_pages, on_page)
        finally:
            browser.close()
    return {"start": page_name or ("your page" if html is not None else url), "pages": pages}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    where = parser.add_mutually_exclusive_group(required=True)
    where.add_argument("--page", help="a test-app page, e.g. order-a")
    where.add_argument("--url", help="a public page URL")
    parser.add_argument("--max-pages", type=int, default=5)
    args = parser.parse_args(argv)
    result = scan(page_name=args.page, url=args.url, max_pages=args.max_pages)
    json.dump(result, sys.stdout, indent=2)
    print()
    return 0


if __name__ == "__main__":
    sys.exit(main())
