"""Blind R37 scorer. Run from r37 with python3 judge.py responses.json."""
import json
import re
import sys
from collections import Counter
from itertools import product
from pathlib import Path


PROJECTS = [f"{i:02}" for i in range(1, 11)]
INPUTS = list(product(range(3), repeat=3))
ALL_FAILED = list(range(len(INPUTS)))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def labels(values, count):
    return (isinstance(values, list) and len(values) == count
            and all(isinstance(s, str) and s.strip() for s in values)
            and len(set(values)) == count)


def score(row, expected):
    a, b = row["output"], row["replay"]
    if (row["compiled"] is not True or type(row["bytes"]) is not int
            or not 0 < row["bytes"] <= 7500
            or any(not isinstance(v, list) or len(v) != len(INPUTS)
                   or not all(isinstance(s, str) for s in v) for v in (a, b))):
        return 0, False, ALL_FAILED
    # Replay is already restored to input order. Both runs must agree with the oracle.
    failed = [i for i, answer in enumerate(expected) if not a[i] == answer == b[i]]
    return len(INPUTS) - len(failed), a == b, failed


def oracle(project):
    case = json.loads(Path(f"cases/{project}.json").read_text(encoding="utf-8"))
    fields, outputs, rules = case["fields"], case["outputs"], case["rules"]
    require(labels([f["label"] for f in fields], 3)
            and all(labels(f["options"], 3) for f in fields)
            and labels(outputs, 4), f"{project}: invalid labels")
    require(len(rules) == 3 and all(type(r["out"]) is int for r in rules)
            and {r["out"] for r in rules} == {1, 2, 3}, f"{project}: invalid outcomes")
    for rule in rules:
        require(len(rule["if"]) == 3 and all(
            isinstance(axis, list) and axis
            and all(type(i) is int and i in range(3) for i in axis)
            and len(set(axis)) == len(axis) for axis in rule["if"]
        ), f"{project}: invalid condition")

    def answers(ordered):
        table = {}
        for rule in ordered:
            for x in product(*rule["if"]):
                table.setdefault(x, outputs[rule["out"]])
        return [table.get(x, outputs[0]) for x in INPUTS]

    expected = answers(rules)
    require(all(expected.count(s) >= 3 for s in outputs)
            and answers(reversed(rules)) != expected, f"{project}: coverage or priority")
    good = dict(compiled=True, bytes=7500, output=expected, replay=expected)
    require(score(good, expected) == (27, True, []), f"{project}: positive control")
    require(score(dict(good, bytes=7501), expected) == (0, False, ALL_FAILED),
            f"{project}: size control")
    for i, rule in enumerate(rules):
        mutant = answers(rules[:i] + rules[i + 1:])
        lost = [j for j, s in enumerate(expected) if s == outputs[rule["out"]]]
        for first in (expected, mutant):
            result = score(dict(good, output=first, replay=mutant), expected)
            require(result == (27 - len(lost), first == mutant, lost),
                    f"{project}: missing rule {i} escaped")
    return expected


def main(path):
    rows = json.loads(Path(path).read_text(encoding="utf-8"))
    require(isinstance(rows, list) and len(rows) == 50, "Expected 50 responses")
    for row in rows:
        require(set(row) == {"id", "project", "compiled", "bytes", "output", "replay"}
                and re.fullmatch("[a-z]{5}", row["id"]), "Invalid blind response")
    require(len({r["id"] for r in rows}) == 50, "Duplicate ID")
    require(Counter(r["project"] for r in rows) == dict.fromkeys(PROJECTS, 5),
            "Expected five responses per project")
    keys = {p: oracle(p) for p in PROJECTS}
    results = []
    for row in sorted(rows, key=lambda r: r["id"]):
        points, stable, failed = score(row, keys[row["project"]])
        results.append(dict(id=row["id"], project=row["project"], score=points,
                            stable=stable, failed=failed))
    print(json.dumps(results))


if __name__ == "__main__":
    main(sys.argv[1])
