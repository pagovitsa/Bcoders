"""Reproduce the anonymous browser measurements, one clean context per unique flow."""
import hashlib
import json
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from oracle import expected

HERE = Path(__file__).resolve().parent
SOURCES = ("protocol.md", "oracle.py", "hidden.json", "scene.html", "run.py",
           "../qa/repairs.json", "../../r40/packages/bc-role-38/SKILL.md")
WITNESSES = {"query": "qr", "technician": "ar", "status": "sr", "clear": "qxr",
             "twice": "qrr", "swap": "abr", "empty": "dbr", "message": "dbr",
             "count": "qr", "rows": "qr", "fixed": "qar"}
CLEAN = ("clean", "session")
CASES = [*CLEAN, *WITNESSES]


def read(path):
    return json.loads((HERE / path).read_text(encoding="utf-8"))


def run_flow(browser, data, html, flow):
    """Both clean witnesses and all single faults use separate storage keys."""
    context = browser.new_context(service_workers="block")
    try:
        page = context.new_page()
        url = "https://repairs.invalid/"
        page.route("**/*", lambda route: route.fulfill(content_type="text/html", body=html)
                   if route.request.url == url else route.abort())
        page.goto(url)
        first = {}
        for step, key in enumerate(flow, 1):
            if key == "r":
                page.reload()
            else:
                page.get_by_role("button", name=key, exact=True).click()
            outputs = page.locator("main pre").all_inner_texts()
            wanted = expected(data, flow[:step])
            for name, actual in zip(CASES, outputs, strict=True):
                if json.loads(actual) != wanted:
                    first.setdefault(name, step)
        return first
    finally:
        context.close()


def validate(version, flows):
    valid = set("qdabxr" if version == 1 else "qdabsxr")
    if not (version in (1, 2) and type(flows) is list and len(flows) == 3 and
            all(type(f) is str and 2 <= len(f) <= 6 and "r" in f and set(f) <= valid
                for f in flows) and len(set(flows)) == 3):
        raise ValueError((version, flows))


def measure(browser, submissions):
    tests = set(WITNESSES.values())
    for version, flows in submissions.values():
        validate(version, flows)
        tests.update(flows)
    output = {"browser": browser.version}
    samples = {"given": read("../qa/repairs.json")["given"], "hidden": read("hidden.json")}
    template = (HERE / "scene.html").read_text(encoding="utf-8")
    for sample, data in samples.items():
        html = template.replace("__DATA__", json.dumps(data)).replace("__CASES__", json.dumps(CASES))
        traces = {f: run_flow(browser, data, html, f) for f in sorted(tests)}
        for name, witness in WITNESSES.items():
            applicable = name != "fixed" or sample == "hidden"
            if (name in traces[witness]) != applicable:
                raise RuntimeError((name, sample, witness))
        for flow, failures in traces.items():
            if set(failures).intersection(CLEAN) or (sample == "given" and "fixed" in failures):
                raise RuntimeError((sample, flow, failures))
        output[sample] = traces
    return output


def score(submissions, results):
    scores = {}
    for code, (version, flows) in submissions.items():
        scores[code] = {}
        for sample in ("given", "hidden"):
            hits = set().union(*(results[sample][flow] for flow in flows))
            if version == 1:
                hits.discard("status")
            scores[code][sample] = sorted(hits)
    return scores


def main():
    preflight = sys.argv[1:] == ["--preflight"]
    if not preflight and sys.argv[1:]:
        raise SystemExit("use --preflight or no arguments")
    hashes = {f: hashlib.sha256((HERE / f).read_text(encoding="utf-8").encode()).hexdigest()
              for f in SOURCES}
    if not preflight and hashes != read("freeze.json"):
        raise RuntimeError("Frozen experiment or fixture has changed")
    submissions = {} if preflight else read("blind.json")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        try:
            actual = measure(browser, submissions)
        finally:
            browser.close()
    if preflight:
        print(json.dumps(hashes, indent=2))
    else:
        print(json.dumps({"scores": score(submissions, actual), "observations": actual}, indent=2))


if __name__ == "__main__":
    main()
