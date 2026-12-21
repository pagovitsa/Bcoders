"""Blind R35 judge. Run python3 judge.py FOLDER in the isolated Linux guest."""
import json
import os
from pathlib import Path
import re
import signal
import sys
import unicodedata

WIDTHS = (320, 768, 1280)
URLS = {site: f"https://r35.invalid/?site={site}" for site in ("port", "park")}
GREEK = re.compile("[Α-Ωα-ωΆ-ώ]")


def stock(page, n):
    number = page.get_by_test_id("stock")
    expect(number).to_be_visible()
    expect(number).to_have_text(str(n), use_inner_text=True)


def visit(context, site="port", initial=4):
    page = context.new_page()
    page.goto(URLS[site])
    stock(page, initial)
    return page


def change(page, action, result, *, reject=False):
    button = page.get_by_test_id(action)
    if not reject or (button.is_visible() and button.is_enabled()):
        if page.viewport_size["width"] < 1000:
            button.tap()
        else:
            button.click()
    stock(page, result)


def controls(context):
    page = visit(context)
    change(page, "take", 3)
    for action in ("take", "give", "undo"):
        button = page.get_by_test_id(action)
        expect(button).to_have_role("button")
        expect(button).to_have_accessible_name(GREEK)
        box = button.bounding_box()
        assert box and min(box["width"], box["height"]) >= 24
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def keyboard(context):
    page = visit(context)
    for action, key, result in (("give", "Space", 5), ("undo", "Enter", 4), ("take", "Enter", 3)):
        button = page.get_by_test_id(action)
        expect(button).to_be_enabled()
        for _ in range(12):
            page.keyboard.press("Tab")
            if button.evaluate("b => b === document.activeElement"):
                break
        expect(button).to_be_focused()
        page.keyboard.press(key)
        stock(page, result)
    page.reload()
    stock(page, 3)


def reach(page, bound, start=4):
    action, step = ("take", -1) if bound == 0 else ("give", 1)
    for n in range(start + step, bound + step, step):
        change(page, action, n)
    return action


def boundary(context, bound):
    page = visit(context)
    action = reach(page, bound)
    change(page, action, bound, reject=True)
    previous = 1 if bound == 0 else 5
    change(page, "undo", previous)
    change(page, "undo", previous, reject=True)
    page.reload()
    stock(page, previous)


def sites(context):
    port = visit(context)
    change(port, "take", 3)
    park = visit(context, "park")
    change(park, "give", 5)
    stock(port, 3)
    change(port, "take", 2)
    change(park, "undo", 4)
    change(park, "give", 5)
    for page, n in ((park, 5), (port, 2)):
        page.reload()
        stock(page, n)


def stale(context, return_to_same):
    a, b = visit(context), visit(context)
    change(a, "take", 3)
    stock(b, 3)
    change(b, "take", 2)
    stock(a, 2)
    if return_to_same:  # Matching counts do not restore an expired undo.
        change(b, "give", 3)
        stock(a, 3)
    n = 3 if return_to_same else 2
    change(a, "undo", n, reject=True)
    stock(b, n)
    visit(context, initial=n)


def guidance(context):
    # Lexical proxy for direction and action. Unfamiliar phrasing needs blind human review.
    texts = []
    page = visit(context, "park")
    for start, bound, direction in ((4, 0, "επιστρ|επεστρ|γυρι|φερε|προσθε|αναπληρ"),
                                    (0, 6, "παρε|ληψ|παραλαβ|δανει|διαθεσ|χορηγ|αφαιρε|δωσε|παραδ")):
        reach(page, bound, start)
        hint = page.get_by_test_id("hint")
        expect(hint).to_be_visible()
        text = unicodedata.normalize("NFD", hint.inner_text().casefold())
        text = re.sub("[^α-ω ]", "", text)
        assert re.search(direction, text)
        assert re.search(r"πατη|επιλε|κανε|ζητη|μπορε|πρεπει|δοκιμα|περιμε|προχωρ|πιεσ|"
                         r"επεστρε|επιστρε|φερε|γυρι|προσθε|αναπληρω|παρε|δανεισ|διαθεσε|"
                         r"χορηγη|αφαιρε|δωσε|παραδω|παρελαβε|\bνα\b", text)
        texts.append(text)
    assert texts[0] != texts[1]


CASES = {"quality": {"controls": controls, "keyboard": keyboard, "sites": sites,
                     "empty": lambda c: boundary(c, 0), "full": lambda c: boundary(c, 6),
                     "stale": lambda c: stale(c, False), "stale_same": lambda c: stale(c, True)},
         "innovation": {"both_hints": guidance}}
results = {group: {f"{width}_{case}": False for width in WIDTHS for case in cases}
           for group, cases in CASES.items()}


def run():
    global expect
    from playwright.sync_api import Error, expect, sync_playwright

    if not __debug__:
        raise RuntimeError("Assertions required")
    html = (Path(sys.argv[1]) / "index.html").read_bytes()

    def serve(route):
        request = route.request
        if request.method == "GET" and request.url in URLS.values() and request.resource_type == "document":
            return route.fulfill(body=html, content_type="text/html; charset=utf-8")
        route.abort()

    expect.set_options(timeout=1500)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        for group, cases in CASES.items():
            for width in WIDTHS:
                for name, scenario in cases.items():
                    with browser.new_context(viewport={"width": width, "height": 800}, offline=True,
                                             has_touch=width < 1000, service_workers="block") as ctx:
                        ctx.set_default_timeout(1800)
                        ctx.route("**/*", serve)
                        try:
                            scenario(ctx)
                        except (AssertionError, Error):
                            if not browser.is_connected():
                                raise
                        else:
                            results[group][f"{width}_{name}"] = True
        browser.close()


def finish(completed):
    report = {k: {"passed": sum(v.values()), "total": len(v), "cases": v} for k, v in results.items()}
    print(json.dumps(dict(report, completed=completed)), flush=True)
    os._exit(0 if completed else 2)


if __name__ == "__main__":
    signal.signal(signal.SIGALRM, lambda *_: finish(False))
    signal.alarm(60)
    try:
        run()
    except Exception:
        finish(False)
    finish(True)
