"""Recount R37 from the original case rules and both recorded runs."""
import json
import re
from collections import Counter
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROJECTS = [f"{i:02}" for i in range(1, 11)]
ARMS = "BCDEF"


def check(ok, where):
    if not ok:
        raise ValueError(where)


def unique_keys(pairs):
    obj = dict(pairs)
    check(len(obj) == len(pairs), "duplicate JSON key")
    return obj


def read(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8-sig"), object_pairs_hook=unique_keys)


def indexed(name):
    rows = read(name)
    index = {row["id"]: row for row in rows}
    check(len(rows) == len(index) == 50, name)
    return index


def answers(case):
    # Fill all slots backwards so higher-priority rules overwrite later ones.
    outputs = case["outputs"]
    expected = [outputs[0]] * 27
    for rule in reversed(case["rules"]):
        axes = rule["if"]
        check(len(axes) == 3 and all(set(axis) <= {0, 1, 2} for axis in axes), "rule axes")
        check(0 <= rule["out"] < len(outputs), "rule output")
        for a, b, c in product(*axes):
            expected[9 * a + 3 * b + c] = outputs[rule["out"]]
    return expected


def verify_packet(key, row, case, rank):
    q = (int(row["project"]) - 1) % 3
    query = case["queries"][q]
    check(type(row["queryIndex"]) is int and row["queryIndex"] == q, f"{key} query index")
    check(query["lang"] == ("el", "en", "gl")[q], f"{key} language")
    text = {note["id"]: note["text"] for note in case["notes"]}
    check(len(text) == len(case["notes"]), f"{key} note ids")
    ids = rank["ids"]
    check(isinstance(ids, list) and len(ids) == len(set(ids)) <= 3, f"{key} notes")
    notes = [text[i] for i in ids]
    size = len("\n".join(notes).encode("utf-8"))
    check(type(rank["size"]) is int and size == rank["size"] <= 1100, f"{key} note bytes")
    packet = {field: case[field] for field in ("title", "brief", "fields", "outputs")}
    packet.update(query=query["text"], notes=notes)
    check(read(f"packets/{key}.json") == packet, f"{key} packet")


def recount(key, expected, response, score):
    size = (ROOT / "submissions" / f"{key}.tsx").stat().st_size
    check(type(response["bytes"]) is int and size == response["bytes"], f"{key} bytes")
    check(type(response["compiled"]) is bool, f"{key} compiled")
    first, second = response["output"], response["replay"]
    passed = set()
    stable = False
    if response["compiled"] and size <= 7500:
        for run in (first, second):
            check(isinstance(run, list) and len(run) == 27, f"{key} missing answers")
        stable = first == second
        passed = {i for i in range(27) if first[i] == expected[i] == second[i]}
    failed = sorted(set(range(27)) - passed)
    check(score["stable"] is stable, f"{key} stability")
    check(type(score["score"]) is int and score["score"] == len(passed), f"{key} score")
    check(score["failed"] == failed and all(type(i) is int for i in score["failed"]), f"{key} failures")
    return passed


def main():
    mapping = indexed("mapping.json")
    check(all(re.fullmatch("[a-z]{5}", key) for key in mapping), "pseudonyms")
    slots = {(r["project"], r["arm"]): key for key, r in mapping.items()}
    check(set(slots) == set(product(PROJECTS, ARMS)), "project/arm coverage")
    waves = Counter(row["wave"] for row in mapping.values())
    check(waves == Counter(i // 3 + 1 for i in range(50)), "waves")
    cases = {p: read(f"cases/{p}.json") for p in PROJECTS}
    ranking = read("ranking.json")
    for (p, arm), key in slots.items():
        q = (int(p) - 1) % 3
        verify_packet(key, mapping[key], cases[p], ranking[f"{p}-{q}"][arm])

    responses, scores, browser = map(indexed, ("responses.json", "scores.json", "browser.json"))
    for rows in (responses, scores, browser):
        check(rows.keys() == mapping.keys(), "missing or unknown submission")
        for key, row in rows.items():
            check(row["project"] == mapping[key]["project"], f"{key} project")

    totals = {arm: dict(total=0, perfect=0, gainN=0, lossN=0, ui=0, extra=0) for arm in ARMS}
    for p in reversed(PROJECTS):
        expected = answers(cases[p])
        passed = {}
        for arm in reversed(ARMS):
            key = slots[p, arm]
            passed[arm] = recount(key, expected, responses[key], scores[key])
            for field, cap in (("ui", 2), ("extra", 4)):
                value = browser[key][field]
                check(type(value) is int and 0 <= value <= cap, f"{key} {field}")
                totals[arm][field] += value
        for arm, hits in passed.items():
            totals[arm]["total"] += len(hits)
            totals[arm]["perfect"] += len(hits) == 27
            totals[arm]["gainN"] += len(hits - passed["B"])
            totals[arm]["lossN"] += len(passed["B"] - hits)

    published = read("results.json")["summary"]
    check(set(published) == set(ARMS), "summary arms")
    for arm, fields in totals.items():
        for field, expected in fields.items():
            value = published[arm][field]
            check(type(value) is int and value == expected, f"{arm} {field} expected {expected}")
    print(json.dumps({"checked": len(mapping), "summary": totals}, separators=(",", ":")))


if __name__ == "__main__":
    main()
