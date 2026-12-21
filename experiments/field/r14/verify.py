"""R14 | ~/browser/bin/python verify.py APP OUTPUT {print,light,ferry}"""
import json
import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import Error, sync_playwright


CASES = {
    "print": [(14, 8, 0), (17, 11, 1), (24, 3, 0), (1, 40, 0),
              (64, 40, 1), (8, 1, 1), (9, 7, 0), ("2.0", 3, 1)],
    "light": [(1050, 75, 0), (1351, 53, 1), (1380, 60, 0), (0, 1, 0),
              (1439, 180, 1), (1201, 112, 1), (1438, 1, 0), ("2.0", 3, 1)],
    "ferry": [(37, 12, 0), (7, 5, 1), (33, 6, 1), (0, 30, 0),
              (90, 1, 1), (8, 1, 1), (9, 1, 1), ("2.0", 3, 0)],
}
LIMITS = {"print": [(1, 64), (1, 40)], "light": [(0, 1439), (1, 180)],
          "ferry": [(0, 90), (1, 30)]}
GREEK = re.compile("[Α-ωΆ-Ώ]")


def oracle(kind, x, y, z):
    x = int(float(x))
    if kind == "light":
        days, minutes = divmod(x + y + z * (15 + y), 1440)
        return f"{minutes // 60:02}:{minutes % 60:02}", str(days)
    if kind == "print":
        pages = 4 + z * 4
        blanks = -x % pages
        return str((x + blanks) // pages * y), str(blanks * y)
    left = max(0, x - 8 * z)
    spare = -left % y
    return str((left + spare) // y), str(spare)


# Read all displayed values in one frame, including any previous result left visible.
SNAPSHOT = """() => new Promise(resolve => requestAnimationFrame(() => {
    const find = id => document.querySelector('[data-testid="' + id + '"]')
    const visible = el => el?.checkVisibility({opacityProperty:true,visibilityProperty:true})
    const text = id => visible(find(id)) ? find(id).innerText.trim() : ''
    resolve({x:find('x').value, y:find('y').value, z:find('z').checked,
             main:text('main'), secondary:text('secondary'), extra:text('extra'),
             error:text('error'), width:innerWidth, scroll:document.documentElement.scrollWidth})
}))"""


def measure(page, kind, output, report):
    field = page.get_by_test_id
    field("x").wait_for(state="visible")
    cases = CASES[kind]
    limits = LIMITS[kind]
    labels = report["labels"] = {}
    checks = report["checks"] = {}
    for key, role in zip("x y z reset".split(), ("spinbutton", "spinbutton", "checkbox", "button")):
        control = field(key)
        labels[key] = control.aria_snapshot()
        checks[key] = bool(control.and_(page.get_by_role(role, name=GREEK)).count()
                           and control.is_visible() and control.evaluate("e => e.tabIndex >= 0"))
    checks["limits"] = all(field(key).evaluate("e => [e.type, e.min, e.max]") ==
                           ["number", str(lo), str(hi)] for key, (lo, hi) in zip("xy", limits))
    checks["title"] = page.locator("h1:visible").count() == 1
    checks["live"] = page.locator('[aria-live="polite"]:visible, [role=status]:visible').count() > 0

    def observe(values):
        state = page.evaluate(SNAPSHOT)
        expected = oracle(kind, *values)
        numbers = [float(state[k]) if state[k] else None for k in "xy"]
        state["expected"] = expected
        state["ok"] = (numbers == [float(values[0]), values[1]] and state["z"] == bool(values[2])
                       and (state["main"], state["secondary"]) == expected and not state["error"])
        if state["main"] != expected[0]:
            report["primary_failure"] = True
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
        state = observe(values)
        rows.append(state)
        if i == 1:
            checks["space"] = state["z"] and field("z").evaluate("e => e === document.activeElement")
        if output and i < 2:
            page.screenshot(path=output / ("desktop.png", "phone.png")[i],
                            full_page=True, animations="disabled")
    report["valid"] = sum(row["ok"] for row in rows) / len(cases)
    report["dynamic"] = len({row["extra"] for row in rows if GREEK.search(row["extra"])
                             and re.search(r"\d", row["extra"])}) >= 2
    report["layout"] = sum(row["scroll"] <= row["width"] for row in rows[:3]) / 3

    invalid = report["invalid_cases"] = []
    for key, (lo, hi), good in zip("xy", limits, cases[-1]):
        for bad in ("", str(lo - 1), str(hi + 1), "2.5"):
            field(key).fill(bad)
            state = page.evaluate(SNAPSHOT)
            stale = any(state[k] for k in ("main", "secondary", "extra"))
            report["stale"] |= stale
            field(key).fill(str(good))
            recovery = observe(cases[-1])
            ok = state[key] == bad and not stale and bool(GREEK.search(state["error"])) and recovery["ok"]
            invalid.append(dict(state, field=key, bad=bad, stale=stale, recovery=recovery, ok=ok))
    report["invalid"] = sum(row["ok"] for row in invalid) / len(invalid)

    resets = report["resets"] = []
    for bad in (False, True):
        enter(cases[1])
        if bad:
            field("x").fill("")
            field("reset").press("Enter")
        else:
            field("reset").click()
        resets.append(observe(cases[0]))
    report["reset"] = sum(row["ok"] for row in resets) / 2
    report["access"] = sum(checks.values()) / len(checks)


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(browser, root, kind, output):
    report = dict(valid=0, invalid=0, reset=0, access=0, layout=0, dynamic=False,
                  primary_failure=False, stale=False, errors=[], cases=[])
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=root)) as server:
        Thread(target=server.serve_forever, args=(0.05,), daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
        context = browser.new_context(viewport={"width": 1152, "height": 850}, service_workers="block")
        context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(url)
                      else route.abort())
        page = context.new_page()
        page.on("pageerror", lambda error: report["errors"].append(str(error)[:250]))
        page.set_default_timeout(2000)
        try:
            page.goto(url, timeout=8000)
            # Both React builds must finish hydration before the first interaction.
            if page.locator('script[src*="_next"]').count():
                page.wait_for_function("""() => Object.keys(document.querySelector('[data-testid="x"]') || {})
                    .some(k => k.startsWith('__reactProps'))""", timeout=8000)
            measure(page, kind, output, report)
        except Error as error:
            report["errors"].append(str(error)[:250])
            report["primary_failure"] = True
        finally:
            context.close()
            server.shutdown()
    return report


if __name__ == "__main__":
    app, output, kind = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        report = {"next": run(chromium, app / "out", kind, output),
                  "portable": run(chromium, app, kind, None)}
        chromium.close()
    jury = [{"x": x, "y": y, "z": bool(z), **{k: row[k] for k in ("main", "secondary", "extra")}}
            for (x, y, z), row in zip(CASES[kind][:3], report["next"]["cases"])]
    for name, data in [("report", report), ("jury", {"kind": kind, "cases": jury})]:
        (output / (name + ".json")).write_text(json.dumps(data, ensure_ascii=False, indent=2))
