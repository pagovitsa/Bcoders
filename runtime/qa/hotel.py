"""Offline acceptance checks for the synthetic hotel export, independent of its code."""
import json
import mimetypes
import os
import re
import sys
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright


ORIGIN = "https://hotel.invalid/"
CONTROLS = {"language": "button", "guests": "spinbutton", "nights": "spinbutton",
            "sea": "checkbox", "reset": "button"}
RATES = {"cove": 90, "pine": 125, "terrace": 180}
ALL = tuple(RATES)
EL = re.compile("[Α-Ωα-ωΆΈΉΊΌΎΏάέήίόύώ]")
EN = re.compile("[a-z]", re.I)


def isolate(context, source, portable, errors):
    root = source.resolve(strict=True)

    def serve(route):
        req = route.request
        url = urlsplit(req.url)
        name = unquote(url.path[1:])
        if (not req.url.startswith(ORIGIN) or req.method != "GET" or
                ".." in name.split("/") or any(c in name for c in ("\\", "\0")) or
                name.startswith("/") or (portable and name)):
            errors.add("blocked-request")
            return route.abort()
        target = root if portable else (root / (name or "index.html")).resolve()
        if not target.is_relative_to(root) or not target.is_file():
            errors.add("missing-or-unsafe-asset")
            return route.abort()
        mime = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        route.fulfill(body=target.read_bytes(), content_type=mime)

    def block_socket(ws):
        errors.add("blocked-websocket")
        ws.close()

    context.route("**/*", serve)
    context.route_web_socket("**/*", block_socket)


def layout(page):
    assert page.evaluate("""() => document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('[data-testid]')].every(e => {
            if (!e.checkVisibility()) return true
            const r = e.getBoundingClientRect()
            return r.left >= -1 && r.right <= innerWidth + 1
        })""")


def keyboard(page):
    remaining = set(CONTROLS)
    for _ in range(24):
        page.keyboard.press("Tab")
        key = page.evaluate("document.activeElement?.dataset.testid")
        if key not in remaining:
            continue
        el = page.get_by_test_id(key)
        expect(el).to_be_focused()
        assert el.evaluate("""e => {
            const targets = [e, ...e.labels || []]
            const sized = targets.some(t => t.offsetWidth >= 24 && t.offsetHeight >= 24)
            const ring = [...targets, e.parentElement].some(t => {
                const s = getComputedStyle(t)
                return parseFloat(s.outlineWidth) > 0 || s.boxShadow !== 'none'
            })
            return sized && ring && e.matches(':focus-visible')
        }""")
        remaining.remove(key)
        if not remaining:
            return
    raise AssertionError


def accessibility(page, details):
    tools = os.environ.get("TOOL_NODE_MODULES")
    if not tools:
        details["axe"] = "unavailable"
        return
    if "axe" not in details:
        page.add_script_tag(path=str(Path(tools) / "axe-core/axe.min.js"))
        details["axe"] = {}
    audit = page.evaluate("""async () => {
        const r = await axe.run(document)
        return {serious: r.violations.filter(v => ['serious','critical'].includes(v.impact))
                    .map(v => v.id).sort(),
                contrast: r.passes.some(v => v.id === 'color-contrast'),
                incomplete: r.incomplete.length}
    }""")
    details["axe"][str(page.viewport_size["width"])] = audit
    assert not audit["serious"] and audit["contrast"]


def exercise(page, details):
    field = page.get_by_test_id
    guests, nights, sea = field("guests"), field("nights"), field("sea")
    cards = page.locator('[data-testid^="room-"]:visible')
    totals = page.locator('[data-testid^="total-"]:visible')

    @contextmanager
    def case(name):
        details["failed"] = name
        yield
        details["passed"].append(details.pop("failed"))

    def controls(script):
        for key, role in CONTROLS.items():
            item = field(key)
            expect(item).to_be_visible()
            expect(item).to_be_enabled()
            expect(item).to_have_role(role)
            expect(item).to_have_accessible_name(script if key != "language" else re.compile(r"\S"))
        for item in guests, nights:
            expect(item).to_have_attribute("type", "number")

    def results(count, days, view, expected):
        expect(guests).to_have_value(str(count))
        expect(nights).to_have_value(str(days))
        expect(sea).to_be_checked(checked=view)
        expect(field("error").filter(has_text=re.compile(r"\S"))).to_be_hidden()
        expect(cards).to_have_count(len(expected))
        expect(totals).to_have_count(len(expected))
        if not expected:
            expect(field("empty")).to_be_visible()
            expect(field("empty")).to_have_text(re.compile(r"\S"))
        else:
            expect(field("empty")).to_be_hidden()
        for room in expected:
            card = field("results").get_by_test_id("room-" + room)
            total = card.get_by_test_id("total-" + room)
            expect(total).to_be_visible()
            expect(total).to_have_text(re.compile("EUR|€"))
            # One integer only, allowing a locale-specific thousands separator.
            amount = re.sub(r"(?<=\d)[.,\s](?=\d{3}\D|\d{3}$)", "", total.inner_text())
            assert re.findall(r"[-−]?\d+", amount) == [str(days * RATES[room])]
        layout(page)

    def invalid():
        error = field("error")
        expect(error).to_have_role("alert")
        expect(error).to_be_visible()
        expect(error).to_have_text(re.compile(r"\S"))
        expect(cards).to_have_count(0)
        expect(totals).to_have_count(0)
        expect(field("empty")).to_be_hidden()
        layout(page)

    with case("default-el"):
        controls(EL)
        results(2, 2, False, ALL)
        details["live"] = bool(page.locator(
            '[aria-live="polite"],[aria-live="assertive"],[role=status],output').count())
    with case("desktop-access"):
        keyboard(page)
        accessibility(page, details)
    with case("keyboard-filter"):
        guests.press("ArrowUp")
        results(3, 2, False, ("pine", "terrace"))
        nights.press("ArrowUp")
        sea.press("Space")
        results(3, 3, True, ("terrace",))
    with case("english"):
        field("language").press("Enter")
        controls(EN)
        results(3, 3, True, ("terrace",))
    with case("mobile-access"):
        page.set_viewport_size({"width": 320, "height": 800})
        layout(page)
        keyboard(page)
        accessibility(page, details)
    with case("empty"):
        guests.fill("6")
        results(6, 3, True, ())
        sea.press("Space")
        results(6, 3, False, ())
        expect(field("empty")).to_have_text(EN)
    with case("greek"):
        field("language").press("Enter")
        controls(EL)
        results(6, 3, False, ())
        expect(field("empty")).to_have_text(EL)
    for count, days, expected in [(1, 1, ALL), (4, 14, ("pine", "terrace")), (5, 7, ("terrace",))]:
        with case(f"capacity-{count}"):
            guests.fill(str(count))
            nights.fill(str(days))
            results(count, days, False, expected)
    with case("sea"):
        guests.fill("2")
        sea.press("Space")
        results(2, 7, True, ("cove", "terrace"))
    for key, limit, good in [("guests", 6, 2), ("nights", 14, 7)]:
        for bad in ("", "0", str(limit + 1), "2.5"):
            with case(f"{key}-{bad or 'blank'}"):
                field(key).fill(bad)
                invalid()
                field(key).fill(str(good))
                results(2, 7, True, ("cove", "terrace"))
    with case("reset-invalid"):
        guests.fill("")
        invalid()
        field("reset").press("Enter")
        results(2, 2, False, ALL)
        expect(page.locator('[data-testid="reset"]:focus,[data-testid="guests"]:focus')).to_have_count(1)
    with case("reset-valid"):
        guests.fill("5")
        nights.fill("14")
        sea.press("Space")
        results(5, 14, True, ("terrace",))
        field("reset").click()
        results(2, 2, False, ALL)


def run(browser, source, portable, details):
    errors = set()
    context = browser.new_context(offline=True, service_workers="block", accept_downloads=False,
                                  viewport={"width": 1280, "height": 840})
    try:
        isolate(context, source, portable, errors)
        page = context.new_page()
        page.on("pageerror", lambda _: errors.add("page-error"))
        page.set_default_timeout(3000)
        page.goto(ORIGIN, timeout=8000)
        exercise(page, details)
    finally:
        context.close()
        if errors:
            details["errors"] = sorted(errors)
    assert not errors


def main(args):
    report = {"pass": False, "checks": 0, "details": {}}
    details = report["details"]
    try:
        if not __debug__ or os.geteuid() == 0:
            raise RuntimeError
        jobs = {}
        if args and args[0] != "--portable":
            jobs["next"] = Path(args.pop(0))
        if len(args) == 2 and args[0] == "--portable":
            jobs["portable"] = Path(args[1])
        elif args or not jobs:
            raise ValueError
        expect.set_options(timeout=3000)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True,
                                         args=["--host-resolver-rules=MAP * ~NOTFOUND"])
            for kind, source in jobs.items():
                details[kind] = {"passed": [], "failed": "load"}
                run(browser, source, kind == "portable", details[kind])
            browser.close()
        report["pass"] = True
    except Exception:
        if not details:
            details["setup"] = "unavailable"
    report["checks"] = sum(len(v["passed"]) for v in details.values() if isinstance(v, dict))
    print(json.dumps(report, sort_keys=True))
    return int(not report["pass"])


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
