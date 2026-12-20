"""Recompute R01 from frozen packets, worker outputs and independent ratings."""
from itertools import combinations
import json

from packet import ARMS, BOARDS, packet, tasks, visible
from review import evidence, load, review_order


def idea_count(labels, juries, votes):
    passed = [i for i in labels if sum(j[i][0] == "111" for j in juries) >= votes]
    same = [[a, b] for a, b in combinations(passed, 2)
            if sum(j[a][1] == j[b][1] for j in juries) >= 2]
    distinct = len(passed) - (2 if len(same) == 3 else int(bool(same)))
    return distinct, passed, same


def score(audit_file="check.json"):
    data = load("submissions.json")
    audit = load(audit_file)
    juries = [load(f"jury{n}.json") for n in (1, 2, 3)]
    roster = dict(tasks())
    assert data.keys() == roster.keys()
    labels = {key: label for group in review_order().values() for label, key in group.items()}
    for jury in juries:
        assert set(jury) == set(labels.values())
        for bits, family, reason in jury.values():
            assert len(bits) == 3 and set(bits) <= set("01") and family and reason
    all_refs = set()
    rows = {}
    for board, spec in BOARDS.items():
        truth = set(map(tuple, spec["truth"]))
        critical = set(map(tuple, spec["critical"]))
        rows[board] = {}
        for arm in ARMS:
            team = [k for k, (b, a, _) in roster.items() if (b, a) == (board, arm)]
            assert len(team) == 3
            reports, good = [], set()
            cards = chars = seconds = 0
            for key in team:
                scope = visible(*roster[key])
                cards += len(scope)
                chars += len(packet(*roster[key]))
                seconds += data[key]["seconds_estimate"]
                for pos, (a, b, text) in enumerate(evidence(data[key]), 1):
                    assert {a, b} <= set(scope)
                    ref = f"{labels[key]}.{pos}"
                    all_refs.add(ref)
                    reports.append((a, b))
                    if text and (a, b) in truth and ref not in audit["invalid"]:
                        good.add((a, b))
            bogus = sorted(set(reports) - good)
            names = [labels[k] for k in team]
            unique, passed, matches = idea_count(names, juries, 2)
            unanimous = idea_count(names, juries, 3)[0]
            rows[board][arm] = dict(
                TP=len(good), FN=len(truth - good), FP=len(bogus), Q=len(good)-len(bogus),
                critical=len(good & critical), repeats=len(reports)-len(set(reports)),
                I=unique, unanimous=unanimous, cards=cards, prompt_chars=chars,
                estimated_seconds=seconds, missed=sorted(truth - good),
                critical_missed=sorted(critical - good), false_alarms=bogus,
                labels=names, passed=passed, equivalent=matches)
    assert set(audit["invalid"]) <= all_refs and audit["checked"] == len(all_refs)
    return rows


def summary(rows, innovation="I"):
    sums = {}
    for arm in ARMS:
        total = {field: sum(row[arm][field] for row in rows.values())
                 for field, value in next(iter(rows.values()))[arm].items()
                 if type(value) is int}
        total["F1"] = round(2 * total["TP"] / (2 * total["TP"] + total["FP"] + total["FN"]), 4)
        sums[arm] = total
    valid = [a for a in ARMS if sums[a]["critical"] == len(rows) * 3]
    if not valid:
        return sums, "no_eligible_team"
    best = max(sums[a]["Q"] for a in valid)
    band = [a for a in valid if best - sums[a]["Q"] <= 1]
    if len(band) == 1:
        return sums, band[0]
    for a in band:
        if all(sums[a][innovation] - sums[b][innovation] >= 2
               and sum(row[a][innovation] > row[b][innovation] for row in rows.values()) >= 2
               for b in band if b != a):
            return sums, a
    return sums, "inconclusive"


def replay():
    rows = score()
    totals, selected = summary(rows)
    leave_out = {k: summary({b: row for b, row in rows.items() if b != k})[1] for k in rows}
    return dict(by_board=rows, totals=totals, selected=selected, omit=leave_out,
                unanimous_selection=summary(rows, "unanimous")[1])


if __name__ == "__main__":
    print(json.dumps(replay(), indent=2))
