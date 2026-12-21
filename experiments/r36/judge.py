"""Blind R36 scorer. Run from experiments/r36 with python3 judge.py responses.json."""

import json
import re
import sys
from collections import Counter


PROJECTS = ("desk", "press", "board")
GROUPS = ["core"] * 4 + ["local"] * 8 + ["extra"] * 3
FIELDS = {"id", "project", "bytes", "compiled", "output", "replay"}


def distinct_keys(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("duplicate JSON field")
    return obj


def read_json(path):
    with open(path, encoding="utf-8-sig") as source:
        return json.load(source, object_pairs_hook=distinct_keys)


def valid_run(run):
    return (isinstance(run, list) and len(run) == len(GROUPS)
            and all(isinstance(item, str) for item in run))


def validate(rows):
    if not isinstance(rows, list) or len(rows) != 15:
        raise ValueError("expected 15 submissions")
    seen = set()
    for i, row in enumerate(rows, 1):
        if not isinstance(row, dict) or row.keys() != FIELDS:
            raise ValueError(f"invalid fields in row {i}")
        name = row["id"]
        if (not isinstance(name, str) or not re.fullmatch("[a-z]{4}", name)
                or name in seen or row["project"] not in PROJECTS
                or type(row["bytes"]) is not int or row["bytes"] < 0
                or type(row["compiled"]) is not bool):
            raise ValueError(f"invalid metadata in row {i}")
        seen.add(name)
        for key in ("output", "replay"):
            if row[key] is not None and not valid_run(row[key]):
                raise ValueError(f"invalid {key} in row {i}")
    if Counter(row["project"] for row in rows) != dict.fromkeys(PROJECTS, 5):
        raise ValueError("expected five submissions per project")


def score(want, output, replay):
    complete = output is not None and replay is not None
    counts = dict.fromkeys(GROUPS, 0)
    failed = []
    for i, expected in enumerate(want):
        if complete and output[i] == replay[i] == expected:
            counts[GROUPS[i]] += 1
        else:
            failed.append(i + 1)
    return {**counts, "quality": counts["core"] + counts["local"],
            "stable": complete and output == replay, "failed": failed}


def load_answers(project):
    tests = read_json(project + ".json")["tests"]
    want = [test["want"] for test in tests]
    if not valid_run(want) or [test["group"] for test in tests] != GROUPS:
        raise ValueError(f"invalid cases for {project}")
    # Each single-error control must lose exactly its own case, even in replay alone.
    for i, group in enumerate(GROUPS):
        wrong = want.copy()
        wrong[i] += " "
        result = score(want, wrong, wrong)
        replay = score(want, want, wrong)
        if (result["failed"] != [i + 1] or result[group] != GROUPS.count(group) - 1
                or not result["stable"] or replay != {**result, "stable": False}):
            raise ValueError(f"control failed for {project} case {i + 1}")
    return want


def judge(rows):
    validate(rows)
    answers = {project: load_answers(project) for project in PROJECTS}
    results = []
    for row in sorted(rows, key=lambda row: row["id"]):
        project = row["project"]
        output, replay = row["output"], row["replay"]
        if not row["compiled"] or not 0 < row["bytes"] <= 4096:
            output = replay = None
        results.append({"id": row["id"], "project": project,
                        **score(answers[project], output, replay)})
    return results


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python3 judge.py responses.json")
    try:
        print(json.dumps(judge(read_json(sys.argv[1]))))
    except (OSError, KeyError, TypeError, ValueError) as error:
        sys.exit(f"judge: {error}")
