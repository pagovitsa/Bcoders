"""Post-hoc R14 probes. Run with the directory containing the four app folders."""
import hashlib
import json
import re
import sys
from importlib.metadata import version
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


CASES = [(1439, 1, 0), (1421, 1, 1), (1050, 75, 0), (1260, 180, 0), (1430, 30, 1)]


def finish(x, y, z):
    return x + (1 + z) * y + 15 * z


def clock(minutes):
    return f"{minutes // 60 % 24:02d}:{minutes % 60:02d}"


def enter(page, x, y, z):
    field = page.get_by_test_id
    field("x").fill(str(x))
    field("y").fill(str(y))
    field("z").set_checked(bool(z))
    end = finish(x, y, z)
    expect(field("main")).to_have_text(clock(end))
    expect(field("secondary")).to_have_text(str(end // 1440))
    expect(field("extra")).to_be_visible()
    return field("extra").inner_text()


def probe(browser, path, x, y, z):
    page = browser.new_page(offline=True, locale="el-GR")
    page.goto(path.as_uri())
    tip = enter(page, x, y, z)
    actions = {}
    # Interpret each instruction separately, always from the initial schedule.
    start = re.search(r"(?:νωρίτερα, στις|ξεκινήσεις έως τις) (\d\d):(\d\d)", tip)
    if start:
        new_x = 60 * int(start[1]) + int(start[2])
        assert new_x == 1439 - finish(0, y, z)
        enter(page, new_x, y, z)
        actions["start_only"] = {"x": new_x, "end": "23:59"}
    slack = re.search(r"Έχεις (\d+) λεπτ[άό] για παράταση συνολικά", tip)
    if slack:
        delta = int(slack[1])
        assert delta == 1439 - finish(x, y, z)
        actions["total_extension"] = {"minutes": delta, "divisible": delta % (1 + z) == 0}
        if delta % (1 + z) == 0:
            target = y + delta // (1 + z)
            page.get_by_test_id("x").fill(str(x))
            page.get_by_test_id("y").fill(str(target))
            expect(page.get_by_test_id("error")).to_be_visible()
            actions["total_extension"]["rejected_y"] = target
    if not start:
        candidates = [m for m in range(1, 181) if finish(x, m, z) <= 1439]
        target = max(candidates)
        assert f"{target} λεπ" in tip and clock(finish(x, target, z)) in tip
        if target != y:
            assert f"κατά {abs(target - y)} λεπ" in tip
        enter(page, x, target, z)
        actions["duration_only"] = {"y": target, "end": clock(finish(x, target, z))}
    page.close()
    return {"tip": tip, "actions": actions}


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
    apps = {name: Path(sys.argv[1]).resolve() / name / "index.html"
            for name in ("reed", "pine", "wave", "iris")}
    results = {"chromium": browser.version, "playwright": version("playwright"),
               "sha256": {k: hashlib.sha256(v.read_bytes()).hexdigest() for k, v in apps.items()},
               "cases": []}
    for x, y, z in CASES:
        end = finish(x, y, z)
        results["cases"].append({
            "x": x, "y": y, "z": z, "end": clock(end), "day": end // 1440,
            "slack": 1439 - end,
            "observations": {k: probe(browser, path, x, y, z) for k, path in apps.items()},
        })
    browser.close()
    print(json.dumps(results, ensure_ascii=False, indent=2))
