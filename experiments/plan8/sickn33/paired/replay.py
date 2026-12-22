"""Replay fixed answers in the original browser harness with no access to the arm key."""
import hashlib
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'skills'))
from run import HERE as SOURCE, SOURCES, measure, read, score, sync_playwright

hashes = {f: hashlib.sha256((SOURCE / f).read_text(encoding="utf-8").encode()).hexdigest()
          for f in SOURCES}
if hashes != read("freeze.json"):
    raise RuntimeError("Frozen experiment or fixture has changed")
answers = json.loads((HERE / "blind.json").read_text())
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
    try:
        traces = measure(browser, answers)
    finally:
        browser.close()
result = {"scores": score(answers, traces), "observations": traces}
print(json.dumps(result, indent=2))
