"""Compare each R18 policy with its separate frozen expectations."""
import json
import runpy
from pathlib import Path

here = Path(__file__).resolve().parent
data = json.loads((here / "cases.json").read_text(encoding="utf-8"))
policy = runpy.run_path(str(here.parent / "r18" / "run.py"))
options = ("reuse", "team", "pilot")
rows = {}
totals = {}
errors = []
for name, fn, column in (("gm", "decide", 2), ("control", "control", 3)):
    units = checks = active = 0
    for row in data["cases"]:
        key, patch = row[:2]
        case = data["base"] | patch
        if "-" in case:
            del case[case.pop("-")]
        actual = policy[fn](case)
        if actual != row[column]:
            errors.append([key, name, row[column], actual])
        rows.setdefault(key, {})[name] = actual
        if actual != "pause":
            i = options.index(actual)
            active += 1
            units += case["cost"][i]
            checks += case["quality"][i]
    totals[name] = dict(active=active, units=units, checks=checks)

assert len(rows) == len(data["cases"]) == 35
disagreements = [k for k, r in rows.items() if r["gm"] != r["control"]]
result = dict(totals=totals, disagreements=disagreements, errors=errors, rows=rows)
print(json.dumps(result, indent=2))
if errors:
    raise SystemExit(1)
