"""Aggregate frozen browser outcomes and anonymous ratings for R02."""
import json
from pathlib import Path
from statistics import median
from itertools import combinations

ROOT = Path(__file__).resolve().parents[1] / "evidence"
KEY = {"T":"flint","M":"reed","S":"coral","K":"elm"}
GATES = {1, 3, 5, 6, 8, 10, 12, 13}


def data(file):
    return json.loads((ROOT / file).read_text(encoding="utf-8"))


def totals(juries):
    rows = {}
    for key, code in KEY.items():
        report = data(f"{code}/report.json")
        assert set(map(int, report["tests"])) == set(range(1,17))
        passed = {int(i) for i, status in report["tests"].items() if status == "ok"}
        ratings = [jury[key]["marks"] for jury in juries]
        assert all(len(row) == 6 and all(type(m) is int and 0 <= m <= 4 for m in row)
                   for row in ratings)
        marks = [median(column) for column in zip(*ratings)]
        rows[code] = dict(tests=len(passed), gates=len(passed & GATES), marks=marks,
                          design=sum(marks[:4]), idea=sum(marks[4:]) if 7 in passed else 0,
                          eligible=GATES <= passed and not report["external"])
    return rows


def decision(rows):
    group = [k for k, row in rows.items() if row["eligible"]]
    result = {"eligible":group}
    if not group:
        return {**result, "outcome":"none"}
    for field in ("tests", "design"):
        top = max(rows[k][field] for k in group)
        group = [k for k in group if top-rows[k][field] <= 1]
        result[field] = group
    best = max(rows[k]["idea"] for k in group)
    finalists = [k for k in group if best-rows[k]["idea"] < 2]
    return {**result, "innovation":finalists,
            "outcome":finalists[0] if len(finalists)==1 else "tie"}


def replay():
    juries = [data(f"jury{i}.json") for i in range(1,4)]
    for jury in juries:
        assert jury.keys() == KEY.keys()
        assert all(len(v["why"]) == 6 and v["risk"] for v in jury.values())
    rows = totals(juries)
    return dict(rows=rows, decision=decision(rows),
                pairs={f"{i+1}+{j+1}":decision(totals([juries[i],juries[j]]))
                       for i,j in combinations(range(3),2)})


if __name__=="__main__":
    print(json.dumps(replay(), indent=2, ensure_ascii=False))
