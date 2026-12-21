"""R18 v1. Synthetic recommendations only."""
import json


OPTIONS = ("reuse", "team", "pilot")
DEFAULT = dict(budget=10, demand=3, evidence=2, independent=True,
               cost=[3, 6, 9], quality=[6, 7, 9])
CASES = [
    ("pilot", {}),
    ("pause", dict(demand=2)),
    ("pause", dict(evidence=1)),
    ("pilot", dict(budget=9)),
    ("pause", dict(budget=8)),
    ("reuse", dict(quality=[8, 9, 10])),
    ("team", dict(quality=[8, 10, 10])),
    ("team", dict(quality=[7, 8, 10])),
    ("team", dict(quality=[9, 9, 10], cost=[6, 3, 8])),
    ("reuse", dict(quality=[10, 8, 10], cost=[6, 3, 8])),
    ("reuse", dict(quality=[8, 8, 10], cost=[5, 5, 5])),
    ("pause", dict(quality=[7, 7, 7])),
    ("pause", dict(independent=False)),
    ("pause", dict(evidence=0, quality=[10, 10, 10])),
    ("pause", dict(demand=0, quality=[10, 10, 10])),
    ("reuse", dict(quality=[8, 10, 10], budget=3)),
]


def choose(case, prefer_quality):
    if type(case) is not dict or case.keys() != DEFAULT.keys() or case["independent"] is not True:
        return "pause"
    if any(type(case[k]) is not int or case[k] < 1 for k in ("budget", "demand", "evidence")):
        return "pause"
    cost, quality = case["cost"], case["quality"]
    if any(type(v) is not list or len(v) != 3 for v in (cost, quality)):
        return "pause"
    if any(type(x) is not int or x <= 0 for x in cost):
        return "pause"
    if any(type(x) is not int or not 0 <= x <= 10 for x in quality):
        return "pause"

    eligible = [i for i in range(3) if cost[i] <= case["budget"] and quality[i] >= 8]
    existing = [i for i in eligible if i < 2]
    if existing:
        if prefer_quality and len(existing) == 2 and abs(quality[0] - quality[1]) >= 2:
            return OPTIONS[max(existing, key=quality.__getitem__)]
        return OPTIONS[min(existing, key=cost.__getitem__)]
    if 2 in eligible and case["demand"] >= 3 and case["evidence"] >= 2:
        return "pilot"
    return "pause"


def decide(case):
    return choose(case, True)


def control(case):
    return choose(case, False)


def measure():
    rows = []
    summary = {}
    for name, method in (("control", control), ("gm", decide)):
        matches = missed = unsafe = units = checks = 0
        for i, (expected, changes) in enumerate(CASES):
            case = DEFAULT | changes
            actual = method(case)
            if name == "control":
                rows.append(dict(id=f"{i + 1:02}", expected=expected))
            rows[i][name] = actual
            matches += actual == expected
            missed += actual == "pause" and expected != "pause"
            unsafe += actual != "pause" and expected == "pause"
            if actual != "pause":
                pos = OPTIONS.index(actual)
                units += case["cost"][pos]
                checks += case["quality"][pos]
        summary[name] = dict(matches=matches, missed=missed, unsafe=unsafe,
                             proposed_units=units, proposed_checks=checks)

    assert summary["gm"]["matches"] == len(CASES)
    assert summary["control"]["unsafe"] == 0
    expected, changes = CASES[12]
    bypass = decide(DEFAULT | changes | {"independent": True})
    assert bypass != expected
    return dict(rows=rows, summary=summary, independence_bypassed_13=bypass)


if __name__ == "__main__":
    print(json.dumps(measure(), indent=2))
