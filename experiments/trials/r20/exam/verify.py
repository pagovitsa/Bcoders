"""R20. Run ~/browser/bin/python verify.py APPDIR LOGDIR shelf|kiln|choir."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote

from playwright.sync_api import Error, sync_playwright


LIMITS = {"shelf": ((40, 600), (5, 120)), "kiln": ((1, 900), (2, 80)),
          "choir": ((3, 240), (2, 24))}
# First row is the untouched UI. Rows 1–3 change one quantity at a time.
CASES = {
    "shelf": [(237, 32, 0), (237, 32, 1), (240, 32, 1), (240, 27, 1),
              (40, 120, 1), (40, 5, 0), (600, 5, 1), (600, 120, 0),
              (119, 17, 1), (201, 101, 0), ("43.0", 37, 1)],
    "kiln": [(73, 24, 0), (73, 24, 1), (69, 24, 1), (69, 23, 1),
             (1, 80, 1), (1, 2, 0), (900, 2, 1), (900, 80, 0),
             (48, 24, 0), (25, 26, 1), ("47.0", 17, 1)],
    "choir": [(37, 8, 0), (37, 8, 1), (36, 8, 1), (36, 9, 1),
              (3, 24, 1), (3, 2, 0), (240, 2, 1), (240, 24, 0),
              (23, 6, 0), (59, 12, 1), ("41.0", 7, 1)],
}
ORIGIN = "http://127.0.0.1:18020/"
METRICS = ("valid", "invalid", "reset", "access", "layout", "extra")


def oracle(kind, x, y, z):
    x = int(float(x))
    if kind == "shelf":
        a, b = divmod(x * (10 - z), y)
    else:
        capacity = y - z
        a = (x + capacity - 1) // capacity
        b = a * capacity - x if kind == "kiln" else x % a
    return str(a), str(b)


# Capture all outputs together at the next paint, even if a stale value survives.
SNAPSHOT = """() => new Promise(resolve => requestAnimationFrame(() => {
    const find = id => document.querySelector('[data-testid="' + id + '"]')
    const shown = el => el?.checkVisibility({opacityProperty:true,visibilityProperty:true})
    const text = id => shown(find(id)) ? find(id).innerText.trim() : ''
    const fits = id => {
        const el = find(id)
        if (!shown(el)) return false
        const rect = el.getBoundingClientRect()
        return rect.left >= -1 && rect.right <= innerWidth+1 && rect.width>0 && rect.height>0
    }
    resolve({x:find('x').value, y:find('y').value, z:find('z').checked,
             main:text('main'), secondary:text('secondary'), extra:text('extra'),
             error:text('error'), width:innerWidth, scroll:document.documentElement.scrollWidth,
             fits:['x','y','z','reset','main','secondary'].every(fits)})
}))"""


def measure(page, kind, output, report):
    field = page.get_by_test_id
    cases = CASES[kind]
    limits = LIMITS[kind]
    field("x").wait_for(state="visible")
    checks = report["checks"]
    greek = re.compile("[Α-Ωα-ωΆΈΉΊΌΎΏάέήίόύώϊϋ]")
    controls = {"x": "spinbutton", "y": "spinbutton", "z": "checkbox", "reset": "button"}
    for key, role in controls.items():
        control = field(key)
        checks["name_" + key] = bool(control.and_(page.get_by_role(role, name=greek)).count()
                                     and control.is_visible() and control.is_enabled())
    report["numeric"] = all(field(k).evaluate(
        "e => [e.type, Number(e.min), Number(e.max), Number(e.step || 1)]"
    ) == ["number", lo, hi, 1] for k, (lo, hi) in zip("xy", limits))
    report["live"] = page.locator('[aria-live="polite"],[aria-live="assertive"],[role=status],output').count() > 0

    def observe(values):
        state = page.evaluate(SNAPSHOT)
        expected = oracle(kind, *values)
        state["expected"] = expected
        state["ok"] = (all(state[k] and float(state[k]) == float(v) for k, v in zip("xy", values))
                       and state["z"] == bool(values[2]) and not state["error"]
                       and (state["main"], state["secondary"]) == expected)
        report["primary_failure"] |= state["main"] != expected[0]
        return state

    def enter(values):
        for key, value in zip("xy", values):
            field(key).fill(str(value))
        if field("z").is_checked() != bool(values[2]):
            field("z").press("Space")

    rows = report["cases"]
    for i, values in enumerate(cases):
        if i in (1, 2):
            page.set_viewport_size({"width": 360 if i == 1 else 320, "height": 800})
        if i:
            enter(values)
        rows.append(observe(values))
        if output and i < 2:
            page.screenshot(path=output / ("desktop.png", "phone.png")[i], full_page=True,
                            animations="disabled")
    report["valid"] = sum(row["ok"] for row in rows) / len(cases)
    report["layout"] = sum(r["fits"] and r["scroll"] <= r["width"] for r in rows[:3]) / 3
    report["extra"] = int(all(r["extra"] for r in rows) and
                          len({r["extra"] for r in rows if r["z"]}) > 1)

    invalid = report["invalid_cases"]
    for key, (lo, hi), good in zip("xy", limits, cases[-1]):
        for bad in ("", str(lo - 1), str(hi + 1), str(lo + 0.5)):
            field(key).fill(bad)
            state = page.evaluate(SNAPSHOT)
            stale = any(state[k] for k in ("main", "secondary", "extra"))
            report["stale"] |= bool(state["main"])
            report["stale_any"] |= stale
            field(key).fill(str(good))
            recovery = observe(cases[-1])
            ok = not stale and bool(state["error"]) and recovery["ok"]
            invalid.append(dict(state, field=key, bad=bad, stale=stale, recovery=recovery, ok=ok))
    report["invalid"] = sum(row["ok"] for row in invalid) / len(invalid)

    resets = report["resets"]
    for bad in (False, True):
        enter(cases[-1])
        if bad:
            field("x").fill("")
            field("reset").press("Enter")
        else:
            field("reset").click()
        resets.append(observe(cases[0]))
    report["reset"] = sum(r["ok"] for r in resets) / 2
    checks["enter"] = resets[1]["ok"]
    reached = set()
    for _ in range(16):
        page.keyboard.press("Tab")
        reached.add(page.evaluate("() => document.activeElement?.dataset.testid"))
        if reached.issuperset(controls):
            break
    for key in controls:
        checks["tab_" + key] = key in reached
    enter(cases[0])
    field("z").press("Space")
    checks["space"] = observe(cases[1])["ok"]
    report["access"] = sum(checks.values()) / len(checks)


def run(browser, root, kind, *, portable=False, output=None):
    report = dict.fromkeys(METRICS, 0)
    report.update(primary_failure=False, stale=False, stale_any=False, errors=[],
                  checks={}, cases=[], invalid_cases=[], resets=[])
    root = root.resolve()

    def serve(route):
        url = route.request.url
        if url.startswith(ORIGIN):
            name = unquote(url[len(ORIGIN):].split("?")[0]) or "index.html"
            target = (root / name).resolve()
            if target.is_relative_to(root) and target.is_file() and (not portable or name == "index.html"):
                return route.fulfill(path=target)
            return route.fulfill(status=404)
        report["errors"].append("blocked external request")
        route.abort()

    context = browser.new_context(viewport={"width": 1152, "height": 850}, service_workers="block")
    context.route("**/*", serve)
    context.route_web_socket("**/*", lambda ws: ws.close())
    page = context.new_page()
    page.on("pageerror", lambda e: report["errors"].append(str(e)[:250]))
    page.set_default_timeout(2000)
    try:
        page.goto(ORIGIN, timeout=8000)
        if page.locator('script[src*="_next"]').count():
            page.wait_for_function("""() => Object.keys(document.querySelector('[data-testid="x"]') || {})
                .some(k => k.startsWith('__reactProps'))""", timeout=8000)
        measure(page, kind, output, report)
    except Error as error:
        report["errors"].append(str(error)[:250])
        report["primary_failure"] = True
    finally:
        context.close()
    return report


def verify(browser, app, output, kind):
    output.mkdir(parents=True, exist_ok=True)
    report = {"next": run(browser, app / "out", kind, output=output),
              "portable": run(browser, app, kind, portable=True)}
    jury = {"kind": kind, "cases": [{k: row[k] for k in ("x", "y", "z", "main", "secondary", "extra")}
                                    for row in report["next"]["cases"][:4]]}
    for name, data in [("report", report), ("jury", jury)]:
        (output / (name + ".json")).write_text(json.dumps(data, ensure_ascii=False, indent=2))
    return report


if __name__ == "__main__":
    app, output, kind = sys.argv[1:]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        result = verify(browser, Path(app), Path(output), kind)
        browser.close()
    print(json.dumps({v: {m: r[m] for m in METRICS} for v, r in result.items()}))
