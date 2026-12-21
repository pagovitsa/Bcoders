"""Descriptive R20 differences, Z minus A. No rerating or change of rubric."""
import json
from pathlib import Path
from statistics import mean, median, pvariance

root = Path(__file__).resolve().parents[1] / "r20"
tasks = ("shelf", "kiln", "choir")
dimensions = ("clarity", "visual", "originality", "benefit")
metrics = dimensions + ("quality", "innovation", "total")


def read(name):
    return json.loads((root / name).read_text(encoding="utf-8"))


def scores(grades):
    clarity, visual, originality, benefit = grades
    # All twelve entries attained 48 and had an active extra. Check below.
    q, i = 48 + 4 * clarity + 3 * visual, 3 * (originality + benefit)
    return dict(zip(metrics, (*grades, q, i, q + i), strict=True))


def delta(a, z):
    return {m: z[m] - a[m] for m in metrics}


def summary(rows):
    out = {}
    for metric in metrics:
        values = [row[metric] for row in rows]
        out[metric] = dict(Z=sum(x > 0 for x in values), tied=values.count(0),
                           A=sum(x < 0 for x in values), mean=round(mean(values), 6))
    return out


registry = read("registry.json")
masks = {(r["kind"], r["round"], r["team"]): r["mask"] for r in registry}
assert len(masks) == len(registry) == len(set(masks.values())) == 30
pairs, raw, medians = [], [], []
ballots, per_app = {}, {}
for task in tasks:
    panel = [read(f"votes/{task}{j}.json") for j in (1, 2, 3)]
    orders = [read(f"order/{task}{j}.json") for j in (1, 2, 3)]
    expected = {mask for (kind, _, _), mask in masks.items() if kind == task}
    for vote, order in zip(panel, orders):
        assert set(vote) == set(order) == expected and len(order) == 10
    for n in (1, 2):
        a, z = [masks[task, n, team] for team in "AZ"]
        for mask in (a, z):
            ballots[mask] = [v[mask] for v in panel]
            columns = list(zip(*(v[:4] for v in ballots[mask]), strict=True))
            assert all(type(x) is int and 0 <= x <= 4 for col in columns for x in col)
            per_app[mask] = scores([median(col) for col in columns])
        judges = []
        for j, (vote, order) in enumerate(zip(panel, orders), 1):
            first = "Z" if order.index(z) < order.index(a) else "A"
            diff = delta(scores(vote[a][:4]), scores(vote[z][:4]))
            judges.append(dict(judge=f"{task}{j}", first=first, **diff))
        official = delta(per_app[a], per_app[z])
        split = [m for m in metrics if len({(d[m] > 0) - (d[m] < 0) for d in judges}) > 1]
        pairs.append(dict(task=task, round=n, A=a, Z=z, judges=judges,
                          sign_disagreement=split, official=official))
        raw.extend(judges)
        medians.append(official)

assert len(raw) == 18 and len(per_app) == 12
frozen = {r["mask"]: r for r in read("results.json")["rows"]}
for mask, score in per_app.items():
    row = frozen[mask]
    assert masks[row["kind"], row["round"], row["team"]] == mask
    assert row["active"] and row["accepted"] and row["mechanical"] == 48
    assert ballots[mask] == row["ballots"]
    assert [score[k] for k in metrics[-3:]] == [row["q"], row["i"], row["total"]]

ceiling = {}
for team in "AZ":
    votes = [v for pair in pairs for v in ballots[pair[team]]]
    ceiling[team] = {m: sum(v[k] == 4 for v in votes) for k, m in enumerate(dimensions)}

by_task = {}
for task in tasks:
    group = [p for p in pairs if p["task"] == task]
    by_task[task] = {
        m: dict(paired=mean(j[m] for p in group for j in p["judges"]),
                official=mean(p["official"][m] for p in group)) for m in metrics[-3:]
    }
variance = {m: {key: round(pvariance(t[m][key] for t in by_task.values()), 6)
                for key in ("paired", "official")} for m in metrics[-3:]}

print(json.dumps(dict(difference="Z - A", paired=summary(raw), official=summary(medians),
                      maximum_grades=ceiling, task_means=by_task, task_mean_variance=variance,
                      first_in_order={t: summary([j for j in raw if j["first"] == t])["total"]
                                      for t in "AZ"},
                      pairs=pairs), indent=2))
