"""Reconstruct the archived R14 ranking and vary one input at a time."""
import json
import re
from pathlib import Path
from statistics import mean, median

root = Path(__file__).resolve().parents[1] / "r14"
projects = ("print", "light", "ferry")


def read(name):
    return json.loads((root / (name + ".json")).read_bytes())


def machine(report):
    valid, invalid, resets = (report[k] for k in ("cases", "invalid_cases", "resets"))
    checks = report["checks"]
    assert (len(valid), len(invalid), len(resets), len(checks)) == (8, 8, 2, 8)
    assert not (report["errors"] or report["primary_failure"] or report["stale"])
    for row in valid + resets + [r["recovery"] for r in invalid]:
        assert [row["main"], row["secondary"]] == row["expected"] and not row["error"]
    for row in invalid:
        assert row[row["field"]] == row["bad"] and row["error"]
        assert not any(row[k] for k in ("main", "secondary", "extra"))
    extras = {r["extra"] for r in valid if re.search(r"\d", r["extra"]) and re.search("[Α-ωΆ-Ώ]", r["extra"])}
    assert len(extras) >= 2 and report["dynamic"]
    assert [r["width"] for r in valid[:3]] == [1152, 360, 320]
    points = sum(w * mean(r["ok"] for r in rows) for w, rows in ((24, valid), (12, invalid), (4, resets)))
    return points + 4 * mean(checks.values()) + 4 * mean(r["scroll"] <= r["width"] for r in valid[:3])


teams, aliases = read("teams"), read("aliases")
apps = [a for group in teams.values() for a in group]
assert len(teams) == 4 and len(apps) == len(set(apps)) == len(set(aliases.values())) == 12
assert set(apps) == set(aliases)
jury = [read(f"votes/{i}") for i in range(3)]
for ballot in jury:
    assert set(ballot) == set(aliases.values())
    for row in ballot.values():
        assert len(row["scores"]) == 4 and all(type(v) is int and 0 <= v <= 4 for v in row["scores"])

scores, choices = {}, {}
bids = {name: read("bids/" + name) for name in ("sun", "sky")}
for team, group in teams.items():
    choices[team] = {}
    for task, app in zip(projects, group, strict=True):
        packet = read("packets/" + app)
        assert packet["task"] == task
        idea = {key: packet[key] for key in ("idea", "demo")}
        choice, = [name for name, bid in bids.items() if bid[task] == idea]
        choices[team][task] = choice
        report = read(f"evidence/{app}/report")
        blind = read(f"blind/{aliases[app]}/jury")
        assert blind["kind"] == task and len(blind["cases"]) == 3
        for shown, raw in zip(blind["cases"], report["next"]["cases"][:3]):
            assert all(shown[k] == raw[k] for k in ("main", "secondary", "extra"))
        scores[app] = machine(report["next"])
        assert scores[app] == machine(report["portable"]) == 48


def components(app, excluded):
    ballots = [b[aliases[app]]["scores"] for i, b in enumerate(jury) if i != excluded]
    clarity, design, novelty, value = map(median, zip(*ballots))
    return scores[app] + 4 * clarity + 3 * design, 3 * (novelty + value)


def ranking(excluded=None, omitted=None, weight=76):
    totals = {}
    for team, group in teams.items():
        rows = [components(app, excluded) for task, app in zip(projects, group) if task != omitted]
        totals[team] = round(mean(q * weight / 76 + i * (100 - weight) / 24 for q, i in rows), 4)
    return dict(sorted(totals.items(), key=lambda item: (-item[1], item[0])))


base = ranking()
without = {task: ranking(omitted=task) for task in projects}
by_judge = {i: ranking(excluded=i) for i in range(3)}
weighted = {w: ranking(weight=w) for w in (65, 85)}

# Compare only after reconstruction. These assertions apply to this fixed archive.
published = read("results")
assert len(published["apps"]) == 12 and {r["id"] for r in published["apps"]} == set(apps)
for row in published["apps"]:
    assert components(row["id"], None) == (row["quality"], row["innovation"])
    assert row["accepted"] and row["total"] == row["quality"] + row["innovation"]
for team, score in base.items():
    row = published["board"][team]
    assert score == row["total"] and row["accepted"] == 3
    assert row["without"] == {p: without[p][team] for p in projects}

print(json.dumps(dict(base=base, without_judge=by_judge, without_project=without,
                      quality_weight=weighted, bids=choices), indent=2))
