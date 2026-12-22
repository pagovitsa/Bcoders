"""Recount the frozen blind decisions. Optionally compare a fresh Chromium replay."""
from collections import Counter
import json
import sys

from run import CLEAN, WITNESSES, read, score, validate

SAMPLES = ("given", "hidden")


def verdict(left, right):
    if all(set(left[s]) > set(right[s]) for s in SAMPLES):
        return "L"
    if all(set(right[s]) > set(left[s]) for s in SAMPLES):
        return "R"
    return "T"


def audit():
    answers, key = read("blind.json"), read("key.json")
    grades, reviews = read("results.json"), read("reviews.json")
    traces = grades["observations"]
    if sys.argv[1:]:
        with open(sys.argv[1], encoding="utf-8") as replay:
            current = json.load(replay)
        for sample in SAMPLES:
            assert current["observations"][sample] == traces[sample]
        assert current["scores"] == grades["scores"]
        print("Replay OK", current["observations"]["browser"])

    flows = set()
    for version, items in answers.values():
        validate(version, items)
        flows.update(items)
    for sample in SAMPLES:
        assert set(traces[sample]) == flows.union(WITNESSES.values())
        for flow, hits in traces[sample].items():
            assert set(hits) <= set(WITNESSES)
            assert all(1 <= step <= len(flow) for step in hits.values())
    scores = score(answers, traces)
    assert scores == grades["scores"]
    assert sorted({f for item in scores.values() for hits in item.values() for f in hits}) == reviews["codes"]
    assert sorted(c for pair in key.values() for c in pair.values()) == sorted(answers)
    assert len(key) == 4 and len(reviews["pairs"]) == 5
    totals = Counter()
    for i, pair in key.items():
        version = 1 if int(i) < 3 else 2
        for sample in SAMPLES:
            totals["max", sample] += len(WITNESSES) - (version == 1) - (sample == "given")
        for arm, code in pair.items():
            assert answers[code][0] == version
            for sample in SAMPLES:
                totals[arm, sample] += len(scores[code][sample])
        print(i, " / ".join(f"{c} {[len(scores[c][s]) for s in SAMPLES]}" for c in pair.values()))
    print("Totals", dict(totals))
    print(len(flows), "unique flows,", len(flows)*len(SAMPLES)*len(CLEAN), "clean observations")
    required = {frozenset(pair.values()) for pair in key.values()}
    for (a, b), first, reverse in zip(reviews["pairs"], reviews["first"], reviews["reversed"], strict=True):
        if a != b:
            required.remove(frozenset((a, b)))
        assert first == verdict(scores[a], scores[b])
        assert reverse == verdict(scores[b], scores[a])
    assert not required
    print("Both directions agree with strict inclusion for four pairs and the duplicate")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Assertions required")
    audit()
