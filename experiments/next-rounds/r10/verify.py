"""Run with python verify.py path/to/showcase/index.html. Print JSON to stdout."""
import hashlib
import json
import platform
import re
import sys
from importlib.metadata import version
from pathlib import Path

from playwright.sync_api import Error, expect, sync_playwright


ACTIVITIES = [
    ("Προβολές", "Μικρού μήκους", "χρόνος"),
    ("Εκθέματα", "Λευκή αίθουσα", "χώρος"),
    ("Ηχογράφηση", "Δεύτερη λήψη", "ώρες"),
]
SIZES = [(320, 640), (390, 844), (721, 800), (1366, 768)]

OVERFLOW = """() => {
    const root = document.documentElement, width = root.clientWidth
    const problems = new Set()
    if (root.scrollWidth > width + 1) problems.add('document')
    const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    while (walker.nextNode()) {
        const node = walker.currentNode
        if (!node.textContent.trim()) continue
        range.selectNodeContents(node)
        for (const rect of range.getClientRects()) {
            if (rect.left < -1 || rect.right > width + 1) problems.add(node.parentElement.tagName)
            for (let el = node.parentElement; el && el !== document.body; el = el.parentElement) {
                const css = getComputedStyle(el), box = el.getBoundingClientRect()
                if ((css.overflowX !== 'visible' && (rect.left < box.left-1 || rect.right > box.right+1)) ||
                    (css.overflowY !== 'visible' && (rect.top < box.top-1 || rect.bottom > box.bottom+1)))
                    problems.add(el.tagName)
            }
        }
    }
    return [...problems]
}"""


def journey(page, activity, result):
    def tab(control, key="Tab"):
        page.keyboard.press(key)
        expect(control).to_be_focused()
        expect(control).to_be_in_viewport()
        expect(control).to_have_css("outline-style", "solid")
        expect(control).to_have_css("outline-width", re.compile(r"[1-9]\d*px"))

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    nav = page.get_by_role("navigation", name="Δραστηριότητα")
    ideas = page.get_by_role("complementary")
    slider = page.get_by_role("slider")
    name, title, unit = activity
    expect(nav.get_by_role("button")).to_have_count(3)
    expect(ideas.get_by_role("button")).to_have_count(2)
    for label, _, _ in ACTIVITIES:
        tab(button(label))
        if label == name:
            page.keyboard.press("Enter")
            expect(button(label)).to_have_attribute("aria-pressed", "true")
            expect(nav.get_by_role("button", pressed=True)).to_have_count(1)
            expect(page.get_by_role("heading", level=1)).to_have_text(title)
    tab(slider)
    expect(ideas.locator('[aria-live="polite"]')).to_have_count(2)

    def check(limit, idea="Α"):
        expect(slider).to_have_value(str(limit))
        expect(slider).to_have_accessible_name(f"Διαθέσιμο όριο · {unit} {limit}")
        expect(button(f"Ιδέα {idea}")).to_have_attribute("aria-pressed", "true")
        expect(ideas.get_by_role("button", pressed=True)).to_have_count(1)
        expect(page.get_by_test_id("tip")).to_have_text(re.compile(r"\S"))
        used = page.get_by_test_id("used")
        expect(used).to_have_text(re.compile(fr"^\d+/{limit}$"))
        cost = int(used.inner_text().split("/")[0])
        if cost > limit or (limit and not cost):
            raise AssertionError(f"Unexpected usage {cost}/{limit}")
        expect(page.get_by_test_id("score")).to_have_text(re.compile(r"^[1-9]\d*$") if limit else "0")
        issues = page.evaluate(OVERFLOW)
        if issues:
            result["failures"].append([name, limit, idea, issues])
        result["states"] += 1

    check(10)
    for key, limit in [("Home", 0), ("End", 16), ("ArrowLeft", 15)]:
        page.keyboard.press(key)
        check(limit)
    tab(button("Ιδέα Α"))
    tab(button("Ιδέα Β"))
    page.keyboard.press("Space")
    check(15, "Β")
    tab(button("Ιδέα Α"), "Shift+Tab")
    page.keyboard.press("Enter")
    check(15)


def run(browser, source):
    rows = []
    for width, height in SIZES:
        row = dict(size=f"{width}x{height}", states=0, failures=[])
        rows.append(row)
        for activity in ACTIVITIES:
            with browser.new_context(viewport=dict(width=width, height=height), offline=True) as context:
                page = context.new_page()
                page.on("pageerror", lambda e: row["failures"].append([activity[0], e.name]))
                page.goto(source.as_uri())
                try:
                    journey(page, activity, row)
                    if activity == ACTIVITIES[0]:
                        page.add_style_tag(content="h1 {width:8px; overflow:hidden; white-space:nowrap}")
                        row["clipped_heading_detected"] = "H1" in page.evaluate(OVERFLOW)
                except (AssertionError, Error) as exc:
                    row["failures"].append([activity[0], str(exc).splitlines()[0]])
    return dict(version=browser.version, rows=rows)


def main(source):
    report = dict(sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
                  os=platform.freedesktop_os_release()["PRETTY_NAME"],
                  python=platform.python_version(), playwright=version("playwright"))
    with sync_playwright() as pw:
        for engine in (pw.chromium, pw.firefox, pw.webkit):
            if not Path(engine.executable_path).is_file():
                report[engine.name] = "unavailable"
                continue
            options = dict(channel="chromium", chromium_sandbox=True) if engine == pw.chromium else {}
            with engine.launch(**options) as browser:
                report[engine.name] = run(browser, source)
    print(json.dumps(report, indent=2, ensure_ascii=False))
    rows = [r for engine in report.values() if isinstance(engine, dict) for r in engine["rows"]]
    return int(not rows or any(r["failures"] or r["states"] != 18 or
                               not r.get("clipped_heading_detected") for r in rows))


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]).resolve(strict=True)))
