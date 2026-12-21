"""Recalculate paired comparisons from the recorded R07–R09 results."""
import json
from collections import Counter
from pathlib import Path
from statistics import mean

root = Path(__file__).resolve().parent


def read(name):
    return json.loads((root / name).read_text(encoding="utf-8"))


def selection():
    data = read("r07/results.json")
    scores = {(r["round"], r["project"], r["code"]): r["score"]
              for r in read("../repeats/evidence/results.json")["rows"]}
    pairs = [(r, p) for r in "123" for p in ("mix", "moon", "front")]

    def series(code):
        return [scores[r, p, code] for r, p in pairs]

    assert data["historicalPairs"] == [list(v) for v in zip(series("B"), series("D"))]
    ab = [a - b for a, b in zip(series("A"), series("B"))]
    cd = [c - d for c, d in zip(series("C"), series("D"))]
    text, demo = [data["methods"][m]["old"]["margins"] for m in "PD"]
    assert len(text) == len(demo) == len(pairs)
    wins = [a - b for a, b in zip(text, demo)]
    return {
        "A_minus_B": ab, "C_minus_D": cd,
        "F_minus_E_for_any_picks": round(mean(ab), 4) if ab == cd else None,
        "demo_vs_text": {"better": sum(x > 0 for x in wins),
                         "worse": sum(x < 0 for x in wins), "same": wins.count(0)},
        "mean_loss_without_pair": {
            i + 1: {"text": round(mean(text[:i] + text[i+1:]), 4),
                    "demo": round(mean(demo[:i] + demo[i+1:]), 4)}
            for i in range(len(pairs))
        },
    }


def recovery():
    rows = read("r08/extra/results.json")["rows"]
    paths = [s["steps"] for r in rows for s in read(f'r08/extra/{r["name"]}.json')]
    result = {"runs": len(paths), "unique_sequences": len(set(paths)),
              "false_alarms": sum(len(r["false"]) for r in rows)}
    for group in ("base", "added"):
        authors = [r for r in rows if r["group"] == group]
        hits = Counter(k for r in authors for k in set(r["found"]))
        result[group] = {"authors": len(authors), "detections": hits.total(),
                         "authors_per_fault": dict(sorted(hits.items()))}
    return result


def routing():
    rows = read("r09/results.json")["rows"]
    alternate = read("r09/alternate.json")["rows"]
    result = {}
    for policy, key in (("gm", "alternative"), ("guarded", "alternativePlus")):
        selected = [r for r in rows if r["policy"] == policy]
        assert {(r["id"], r["rep"]) for r in selected} == {(r["id"], r["rep"]) for r in alternate}
        misses = Counter(r["id"] for r in selected if not r["roleComplete"])
        result[policy] = {"assignments": len(selected), "misses_by_case": dict(misses),
                          "complete": len(selected) - misses.total(),
                          "alternate_complete": sum(r[key] for r in alternate)}
    return result


if __name__ == "__main__":
    print(json.dumps({"r07": selection(), "r08_extra": recovery(), "r09": routing()}, indent=2))
