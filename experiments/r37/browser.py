"""R37: compare hydrated UI with Node output and the alternative with the oracle."""
import json
from contextlib import ExitStack
import mimetypes
import re
import sys
import zipfile
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright


START = (0, 0, 0)
CHANGED = (2, 1, 2)
GREEK = re.compile("[Α-Ωα-ωΆΈΉΊΌΎΏάέήίόύώ]")


def index(x):
    a, b, c = x
    return 9 * a + 3 * b + c


def alternative(x, outcomes):
    for i, current in enumerate(x):
        for value in range(3):
            target = x[:i] + (value,) + x[i + 1:]
            if value != current and outcomes[index(target)] != outcomes[index(x)]:
                return i, target
    return None


def check_state(page, x, answer):
    for i, value in enumerate(x):
        expect(page.get_by_test_id(f"f{i}")).to_have_value(str(value))
    result = page.get_by_test_id("answer")
    expect(result).to_be_visible()
    expect(result).to_have_attribute("aria-live", "polite")
    expect(result).to_have_text(answer)
    overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    if overflow > 0:
        raise AssertionError(f"horizontal overflow {overflow}px at {x}")


def tab_to(page, control):
    for _ in range(20):
        if control.evaluate("el => el === document.activeElement"):
            return
        page.keyboard.press("Tab")
    raise AssertionError(f"Tab could not reach {control}")


def native_button(page, name):
    button = page.get_by_test_id(name)
    expect(button).to_be_visible()
    expect(button).to_be_enabled()
    expect(button).to_have_js_property("tagName", "BUTTON")
    expect(button).to_have_role("button")
    expect(button).to_have_accessible_name(GREEK)
    return button


def activate(page, button, touch):
    if touch:
        button.tap()
    else:
        tab_to(page, button)
        page.keyboard.press("Enter")


def check_ui(page, touch, case, output):
    expect(page.locator("h1")).to_have_count(1)
    expect(page.locator("h1")).to_be_visible()
    expect(page.locator("h1")).to_have_text(case["title"])
    fields = page.locator("select")
    expect(fields).to_have_count(3)
    check_state(page, START, output[0])
    for i, field in enumerate(case["fields"]):
        control = fields.nth(i)
        expect(control).to_have_attribute("data-testid", f"f{i}")
        expect(control).to_be_visible()
        expect(control).to_have_role("combobox")
        expect(control).to_have_accessible_name(field["label"])
        options = control.evaluate("el => Array.from(el.options, o => [o.value, o.label])")
        if options != [[str(j), label] for j, label in enumerate(field["options"])]:
            raise AssertionError(f"f{i} options {options}")
        if touch:
            # Native picker is outside the page. Verify tap actionability first.
            control.tap(trial=True)
            control.select_option(str(CHANGED[i]))
        else:
            tab_to(page, control)
            page.keyboard.press("End" if CHANGED[i] == 2 else "ArrowDown")
        x = CHANGED[:i + 1] + START[i + 1:]
        check_state(page, x, output[index(x)])
    activate(page, native_button(page, "reset"), touch)
    check_state(page, START, output[0])


def check_alternative(page, touch, case, outcomes, x):
    for i, value in enumerate(x):
        field = page.get_by_test_id(f"f{i}")
        if value:
            field.select_option(str(value))
        expect(field).to_have_value(str(value))
    change = alternative(x, outcomes)
    if change is None:
        expect(page.get_by_test_id("alternative")).to_have_count(0)
        return
    i, target = change
    expected = case["outputs"][outcomes[index(target)]]
    button = native_button(page, "alternative")
    for label in (case["fields"][i]["options"][target[i]], expected):
        expect(button).to_contain_text(label)
        expect(button).to_have_accessible_name(re.compile(re.escape(label)))
    activate(page, button, touch)
    check_state(page, target, expected)


def describe(exc):
    return f"{type(exc).__name__} {' '.join(str(exc).split())[:450]}"


def run_width(browser, site, case, outcomes, row, report, width):
    touch = width == 320
    ident = row["id"]
    origin = f"https://{ident}.invalid/"
    entry = f"{ident}/index.html"

    def serve(route):
        request = route.request
        path = unquote(urlsplit(request.url).path[1:])
        if path == f"{ident}/":
            path = entry
        if (request.method == "GET" and request.url.startswith(origin)
                and (path == entry or path.startswith("_next/")) and path in site.NameToInfo):
            mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
            return route.fulfill(body=site.read(path), content_type=mime)
        route.abort()

    with browser.new_context(offline=True, service_workers="block", has_touch=touch,
                             viewport={"width": width, "height": 820}) as ctx:
        ctx.set_default_timeout(2000)
        ctx.route("**/*", serve)
        for metric, x in (("ui", None), ("extra", START), ("extra", CHANGED)):
            errors = []
            page = ctx.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            try:
                page.goto(origin + ident + "/", timeout=10000)
                page.locator('html[data-ready="yes"]').wait_for(state="attached", timeout=5000)
                if metric == "ui":
                    if not touch:
                        page.screenshot(path=f"shots/{ident}.png", full_page=True, animations="disabled")
                    check_ui(page, touch, case, row["output"])
                else:
                    check_alternative(page, touch, case, outcomes, x)
            except Exception as exc:
                errors.append(describe(exc))
            finally:
                page.close()
            if errors:
                report["errors"].append(f"{width} {metric} {x} " + " | ".join(errors)[:800])
            else:
                report[metric] += 1


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def main(project):
    rows = [r for r in read("responses.json") if r["project"] == project]
    reports = [dict(id=r["id"], project=project, ui=0, extra=0, errors=[]) for r in rows]
    try:
        case = read(f"cases/{project}.json")
        outcomes = read("oracle.json")[project]["outcomes"]
        Path("shots").mkdir(exist_ok=True)
        expect.set_options(timeout=1200)
        with ExitStack() as stack, sync_playwright() as pw:
            bundle = f"builds/{project}.zip"
            shared = stack.enter_context(zipfile.ZipFile(bundle)) if zipfile.is_zipfile(bundle) else None
            browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
            for row, report in zip(rows, reports):
                ident = row["id"]
                if not re.fullmatch("[a-z]{5}", ident) or not row["compiled"]:
                    report["errors"].append("invalid ID or compilation failed")
                    continue
                site = shared
                individual = f"builds/{ident}.zip"
                if site is None and zipfile.is_zipfile(individual):
                    site = stack.enter_context(zipfile.ZipFile(individual))
                if site is None or f"{ident}/index.html" not in site.NameToInfo:
                    report["errors"].append("invalid ID, compilation failed or missing static export")
                    continue
                for width in (320, 1280):
                    try:
                        run_width(browser, site, case, outcomes, row, report, width)
                    except Exception as exc:
                        report["errors"].append(f"{width} {describe(exc)}")
            browser.close()
    except Exception as exc:
        for report in reports:
            report["errors"].append("infrastructure " + describe(exc))
    return reports


if __name__ == "__main__":
    print(json.dumps(main(sys.argv[1]), ensure_ascii=False))
