"""Deterministic anonymous views and prefixed IDs for the review panels."""
import json
from random import Random
import sys
from packet import BOARDS, ROOT, tasks


def load(file):
    return json.loads((ROOT / file).read_text(encoding="utf-8"))


def trim(text, words):
    return " ".join(text.split()[:words])


def evidence(row):
    return [(min(a, b), max(a, b), trim(w, 30)) for a, b, w in row["pairs"][:3]]


def review_order():
    ordered = {}
    for board in BOARDS:
        keys = [k for k, (b, _, _) in tasks() if b == board]
        Random(754 + len(ordered)).shuffle(keys)
        ordered[board] = {f"{board[0]}{n}": k for n, k in enumerate(keys, 1)}
    return ordered


def render(kind):
    data = load("submissions.json")
    rng = Random(kind)
    if kind == "check":
        print("Validate the concrete witness for each ticket pair against the cards. A contradiction must depend on BOTH cards and describe a genuine conflict. Do not penalize style or minor paraphrases. Return JSON with keys checked (integer number inspected), invalid (object mapping each failed reference to its reason), notes (string). Use IDs like s3.2 for the second finding of s3.")
    else:
        print("Blind review. For every idea score each test independently as 1 or 0. First: useful capability NEW within this project, beyond merely repairing card defects. Second: concrete feasible mechanism from listed data that respects constraints. Third: specific example input with a testable observable benefit. Do not infer missing data or implementation. Give a short reason (<=15 English words). Group equivalent capabilities within a project with an identical family label even if sample numbers or wording differ. Distinct actions or user outcomes are different families. Return only one JSON object with every ID present, e.g. {\"s3\":[\"111\",\"family-name\",\"reason\"]}.")
    boards = list(review_order().items())
    rng.shuffle(boards)
    for board, mapping in boards:
        spec = BOARDS[board]
        print("\n" + spec["goal"])
        for i, card in enumerate(spec["cards"], 1):
            print(i, card)
        rows = list(mapping.items())
        rng.shuffle(rows)
        for label, key in rows:
            if kind == "check":
                for pos, (a, b, text) in enumerate(evidence(data[key]), 1):
                    print(f"{label}.{pos}", a, b, text)
            else:
                print(label, trim(data[key]["idea"], 60))


if __name__ == "__main__":
    assert sys.argv[1] in ("check", "jury1", "jury2", "jury3")
    render(sys.argv[1])
