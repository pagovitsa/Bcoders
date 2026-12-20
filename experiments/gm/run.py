"""Replay a small GM decision using local functions in place of provider calls."""
import hashlib
import importlib
import json
from pathlib import Path

from decision import Report, decide

ROOT = Path(__file__).resolve().parent
MODULES = {"A": "baseline", "B": "proposal_b", "C": "proposal_c", "D": "proposal_d"}


def version(filename):
    # The same text should have the same ID in a CRLF or LF checkout.
    return hashlib.sha256((ROOT / filename).read_text(encoding="utf-8").encode()).hexdigest()


def evaluate(name, candidates, **options):
    source = name + ".json"
    sample = version(source)
    data = json.loads((ROOT / source).read_text(encoding="utf-8"))
    cases, products = data["cases"], data["products"]
    codes = [item[0] for item in products]
    groups = {c["id"]: c["group"] for c in cases}
    if (len(codes) != len(set(codes)) or len(groups) != len(cases)
            or len({c["q"] for c in cases}) != len(cases)):
        raise ValueError("Duplicate case, query or product")
    for case in cases:
        if case["want"] != [code for code in codes if code in case["want"]]:
            raise ValueError(f"Bad expected list for {case['id']}")
    versions, reports, misses = {}, {}, {}
    for key in candidates:
        module = MODULES[key]
        versions[key] = version(module + ".py")
        search = importlib.import_module(module).search
        passed, stable = {}, True
        misses[key] = []
        for case in cases:
            # Search only receives a copy of the input, never the expected result.
            answers = [search(case["q"], [tuple(p) for p in products]) for _ in range(3)]
            consistent = answers[0] == answers[1] == answers[2]
            stable = stable and consistent
            passed[case["id"]] = consistent and answers[0] == case["want"]
            if not passed[case["id"]]:
                misses[key].append({"id": case["id"], "actual": answers[0]})
        # Independence is a recorded fact about authorship in this experiment.
        # This local runner isn't an authorization boundary for untrusted code.
        reports[key] = Report(versions[key], sample, True, stable, passed)
    return {
        "sample": sample, "versions": versions, "counts": {
            group: list(groups.values()).count(group) for group in sorted(set(groups.values()))
        },
        "stable": {k: item.stable for k, item in reports.items()},
        "misses": misses, "decision": decide(groups, versions, sample, reports, **options)
    }


def replay():
    results = {"protocol": version("PROTOCOL.md"), "rule": version("decision.py")}
    results["selection"] = evaluate("selection", "ABCD")
    first = results["selection"]["decision"]
    if first["action"] == "confirm":
        chosen = first["selected"]
        results["transfer"] = evaluate("transfer", "A" + chosen, finalist=chosen,
                                       innovation_required=first["innovation_required"])
        for k, v in results["transfer"]["versions"].items():
            if v != results["selection"]["versions"][k]:
                raise ValueError("The chosen artifact or baseline changed between tests")
    return results


if __name__ == "__main__":
    print(json.dumps(replay(), ensure_ascii=False, indent=2))
