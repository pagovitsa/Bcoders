"""Reproduce the internal pilot. No remote URLs or model credentials."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("sample", choices=("primary", "stress"))
HERE = ROOT / parser.parse_args().sample
SAMPLES = json.loads((HERE / "cases.json").read_text(encoding="utf-8"))
DETECT = (ROOT / "detectors.js").read_text(encoding="utf-8")
METHODS = ("A", "B", "C")


def measure(browser, screenshots=False):
    results = []
    context = browser.new_context(device_scale_factor=1, locale="el-GR", service_workers="block")
    context.route("**/*", lambda route: route.abort())
    try:
        page = context.new_page()
        for i, sample in enumerate(SAMPLES, 1):
            page.set_viewport_size({"width": sample["width"], "height": 520})
            page.set_content(sample["html"], wait_until="load")
            page.evaluate("() => document.fonts.ready.then(() => true)")
            assert page.locator("[data-qa-text]").count() > 0
            values = page.evaluate(DETECT)
            assert set(values) == set(METHODS) and all(type(v) is bool for v in values.values())
            assert (not values["A"] or values["B"]) and (not values["B"] or values["C"])
            results.append(values)
            if screenshots:
                page.screenshot(path=str(HERE / "screens" / f"{i:02}.png"), animations="disabled")
    finally:
        context.close()
    return results


def decide(repeats):
    baseline = {i for i, case in enumerate(SAMPLES) if case["bad"] and repeats[0][i]["A"]}
    scores = {}
    for method in METHODS:
        found = {i for i, case in enumerate(SAMPLES) if case["bad"] and repeats[0][i][method]}
        false_alarms = sum(not s["bad"] and row[method] for s, row in zip(SAMPLES, repeats[0]))
        stable = all(all(a[method] == b[method] for a, b in zip(repeats[0], run)) for run in repeats[1:])
        scores[method] = dict(found=len(found), false_alarms=false_alarms, stable=stable,
            eligible=stable and not false_alarms and baseline <= found and len(found - baseline) >= 2)
    eligible = [m for m in METHODS if scores[m]["eligible"]]
    return scores, max(eligible, key=lambda m: scores[m]["found"], default=None)


def main():
    assert len(SAMPLES) == len({row["id"] for row in SAMPLES})
    assert {type(row["bad"]) for row in SAMPLES} == {bool}
    assert {row["bad"] for row in SAMPLES} == {True, False}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        version = browser.version
        runs = [measure(browser, screenshots=(r == 0)) for r in range(3)]
        browser.close()
    scores, winner = decide(runs)
    data = dict(chromium=version, total=len(SAMPLES), defects=sum(c["bad"] for c in SAMPLES),
                scores=scores, pilot=winner, runs=runs,
                cases=[{k: row[k] for k in ("id", "title", "width", "bad")} for row in SAMPLES])
    (HERE / "results.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k:v for k,v in data.items() if k not in ("runs","cases")}, indent=2))


if __name__ == "__main__":
    main()
