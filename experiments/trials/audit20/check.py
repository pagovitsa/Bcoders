"""Reconstruct the frozen R20 score from ballots and observations. Print JSON only."""
import ast
from fractions import Fraction as F
from hashlib import sha256
from itertools import combinations, product
import json
from pathlib import Path
from statistics import mean, median

ROOT = Path(__file__).resolve().parents[1] / "r20"
TEAMS = ("A", "E", "G", "ST", "Z")
TASKS = ("shelf", "kiln", "choir")
ROUNDS, SLOTS = (1, 2), (1, 2, 3)
WEIGHTS = dict(valid=24, invalid=12, reset=4, access=4, layout=4)
# Extract only the published fixed inputs. Do not execute the examiner or its oracle.
CASES = next(ast.literal_eval(stmt.value)
             for stmt in ast.parse((ROOT / "exam/verify.py").read_text()).body
             if isinstance(stmt, ast.Assign) and getattr(stmt.targets[0], "id", None) == "CASES")


def load(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def check_observations(kind, data):
    """Recheck the recorded arithmetic, including recoveries and both resets."""
    valid, bad, resets = data["cases"], data["invalid_cases"], data["resets"]
    checks = data["checks"]
    assert not data["errors"] and data["numeric"] and data["live"]
    assert (len(valid), len(bad), len(resets), len(checks)) == (11, 8, 2, 10)
    assert [r["width"] for r in valid[:3]] == [1152, 360, 320]
    expected_inputs = CASES[kind] + [CASES[kind][0]] * 2 + [CASES[kind][-1]] * 8
    for r, inputs in zip(valid + resets + [b["recovery"] for b in bad], expected_inputs, strict=True):
        x, y, z = F(r["x"]), F(r["y"]), r["z"]
        assert (x, y, z) == (F(inputs[0]), F(inputs[1]), bool(inputs[2]))
        if kind == "shelf":
            n, remainder = divmod(x * (9 if z else 10), y)
        else:
            capacity = y - z
            n = -(-x // capacity)
            remainder = x % n if kind == "choir" else n * capacity - x
        assert [r["main"], r["secondary"]] == r["expected"] == [str(n), str(remainder)]
        assert r["ok"] and not r["error"]
    for r in bad:
        assert r[r["field"]] == r["bad"] and r["error"] and r["ok"]
        assert not any(r[k] for k in ("main", "secondary", "extra", "stale"))
    assert not data["stale"] and not data["stale_any"]
    # The final Space observation is stored only as flags, outside the 11 valid cases.
    if data["primary_failure"]:
        assert not checks["space"]
    active = all(r["extra"] for r in valid) and len({r["extra"] for r in valid if r["z"]}) > 1
    layout = sum(r["fits"] and r["scroll"] <= r["width"] for r in valid[:3])
    rates = {k: F(sum(r["ok"] for r in rows), len(rows))
             for k, rows in (("valid", valid), ("invalid", bad), ("reset", resets))}
    rates.update(access=F(sum(checks.values()), 10), layout=F(layout, 3))
    assert data["extra"] == active and all(data[k] == float(v) for k, v in rates.items())
    return rates


def grade(row, omit=None):
    votes = [v[:4] for j, v in enumerate(row["ballots"], 1) if j != omit]
    clarity, visual, novelty, benefit = (F(median(col)) for col in zip(*votes))
    q = row["mechanical"] + 4 * clarity + 3 * visual
    i = 3 * (novelty + benefit) if row["active"] else F(0)
    return dict(q=q, i=i, total=q + i)


def read_rows():
    rows = load("registry.json")
    assert len(rows) == len({r["id"] for r in rows}) == len({r["mask"] for r in rows}) == 30
    assert {(r["team"], r["kind"], r["round"]) for r in rows} == set(product(TEAMS, TASKS, ROUNDS))
    ballots = {}
    for task, slot in product(TASKS, SLOTS):
        order = load(f"order/{task}{slot}.json")
        votes = load(f"votes/{task}{slot}.json")
        assert list(votes) == order and set(order) == {r["mask"] for r in rows if r["kind"] == task}
        for vote in votes.values():
            assert len(vote) == 5 and all(type(n) is int and 0 <= n <= 4 for n in vote[:4])
            assert 0 < len(vote[-1].split()) <= 40
        ballots[task, slot] = votes

    budgets = []
    changes = load("changes.json")
    for r in rows:
        name, kind, mask = r["id"], r["kind"], r["mask"]
        packet = load(f"packets/{name}.json")
        review = load(f"reviews/{r['team']}{r['round']}.json")
        assert len(review) == 3
        advice = review[name]
        assert packet["task"] == kind and advice == (ROOT / f"advice/{name}.md").read_text().strip()
        src = (ROOT / f"apps/{name}.tsx").read_text()
        resource = load(f"evidence/{name}/resources.json")
        assert sha256(src.encode()).hexdigest() == resource["sourceSha256"] != changes[name]["originalSha256"]
        assert len(src) == resource["chars"] == changes[name]["finalChars"]
        budgets.append((len(packet["brief"].split()), len(advice), changes[name]["originalChars"], len(src)))
        assert all(0 < used <= cap for used, cap in zip(budgets[-1], (90, 900, 10500, 10500)))

        report = load(f"evidence/{name}/report.json")
        assert set(report) == {"next", "portable"} and report["next"] == report["portable"]
        sample = [{k: case[k] for k in ("x", "y", "z", "main", "secondary", "extra")}
                  for case in report["next"]["cases"][:4]]
        assert load(f"blind/{mask}/jury.json") == dict(kind=kind, cases=sample)
        rates = [check_observations(kind, d) for d in report.values()]
        points = {k: weight * mean(rate[k] for rate in rates) for k, weight in WEIGHTS.items()}
        r.update(objective=points, mechanical=sum(points.values()), resources=resource,
                 ballots=[ballots[kind, j][mask] for j in SLOTS],
                 accepted=all(not d["primary_failure"] and not d["stale"] for d in report.values()),
                 active=all(d["extra"] for d in report.values()))
        r.update(grade(r))
    return rows, dict(zip(("briefWords", "adviceChars", "originalChars", "finalChars"),
                          ([min(vals), max(vals)] for vals in zip(*budgets))))


def rank(rows, weight=76, omit=None):
    board = []
    for team in TEAMS:
        entries = [r for r in rows if r["team"] == team]
        marks = [grade(r, (omit or {}).get(r["kind"])) for r in entries]
        q, i = (mean(m[k] for m in marks) for k in ("q", "i"))
        board.append(dict(team=team, q=q, i=i, total=q * weight / 76 + i * (100 - weight) / 24,
                          accepted=sum(r["accepted"] for r in entries), count=len(entries)))
    return sorted(board, key=lambda mark: -mark["total"])


def totals(board):
    return {entry["team"]: entry["total"] for entry in board}


def compare(actual, saved, path="R20"):
    if isinstance(actual, dict):
        assert actual.keys() == saved.keys(), path
        for k, v in actual.items():
            compare(v, saved[k], f"{path}.{k}")
    elif isinstance(actual, list):
        assert len(actual) == len(saved), path
        for j, v in enumerate(actual):
            compare(v, saved[j], f"{path}[{j}]")
    elif isinstance(actual, F):
        assert abs(float(actual) - saved) <= (5e-9 if path.endswith(".margin") else 5e-10), path
    else:
        assert actual == saved, path


def audit():
    rows, limits = read_rows()
    full = rank(rows)
    rounds = [rank([r for r in rows if r["round"] == n]) for n in ROUNDS]
    tasks = {k: rank([r for r in rows if r["kind"] != k]) for k in TASKS}
    singles = {f"{k}{j}": rank(rows, omit={k: j}) for k, j in product(TASKS, SLOTS)}
    triples = {"".join(map(str, js)): rank(rows, omit=dict(zip(TASKS, js))) for js in product(SLOTS, repeat=3)}
    slots = [triples[str(j) * 3] for j in SLOTS]
    weights = {str(w): rank(rows, weight=w) for w in (65, 85)}
    scores = totals(full)
    margin = scores["Z"] - max(v for t, v in scores.items() if t != "Z")
    def z_leads(boards):
        return all(b[0]["team"] == "Z" and b[0]["total"] > b[1]["total"] for b in boards)

    criteria = dict(all_accepted=all(r["accepted"] for r in rows if r["team"] == "Z"),
                    lead_ge_2=margin >= 2, both_repeats=z_leads(rounds),
                    drop_task=z_leads(tasks.values()), drop_judge=z_leads(singles.values()))
    pairs = {f"{k}{n}": totals(rank([r for r in rows if r["kind"] == k and r["round"] == n]))
             for n, k in product(ROUNDS, TASKS)}
    differences = {f"{a}-{b}": [s[a] - s[b] for s in pairs.values()] for a, b in combinations(TEAMS, 2)}
    cross = {}
    for a, b in combinations(full, 2):
        dq, di = (a["q"] - b["q"]) / 76, (a["i"] - b["i"]) / 24
        if dq * di < 0:
            cross[a["team"] + "-" + b["team"]] = 100 * di / (di - dq)

    reconstructed = dict(ranking=full, rows=rows, rounds=rounds, omit_task=list(tasks.values()),
                         omit_judge=slots, alternative=weights, margin=margin,
                         criteria=criteria, superior=all(criteria.values()))
    compare(reconstructed, load("results.json"))
    static = load(f"evidence/{rows[0]['id']}/report.json")["next"]
    for r in static["cases"]:
        r["extra"] = "fixed"
    static["extra"] = 0
    check_observations(rows[0]["kind"], static)
    assert grade(dict(rows[0], active=static["extra"]))["i"] == 0 < rows[0]["i"]
    try:
        compare(full, [dict(full[0], total=float(full[0]["total"]) + 0.01), *full[1:]])
    except AssertionError as mismatch:
        assert str(mismatch) == "R20[0].total"
    else:
        raise AssertionError("altered score passed")
    return dict(ranking=full, marginZ=margin, criteriaZ=criteria, superiorZ=all(criteria.values()),
                rejected=[r["id"] for r in rows if not r["accepted"]],
                active=sum(r["active"] for r in rows), ranges=limits, rounds=list(map(totals, rounds)),
                weights={k: totals(b) for k, b in weights.items()}, equalAtQualityPercent=cross,
                pairs=pairs, pairedDeltas=differences, omitTask={k: totals(b) for k, b in tasks.items()},
                omitOne={k: totals(b) for k, b in singles.items()}, taskOrder=TASKS,
                omitOnePerTask={k: totals(b) for k, b in triples.items()},
                controls=["static extra lost innovation", "altered total rejected"])


if __name__ == "__main__":
    print(json.dumps(audit(), indent=2, default=lambda f: round(float(f), 9)))
