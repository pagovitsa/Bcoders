"""Independent R22 reference. No browser, scorer import, or writes."""
from collections import Counter
from itertools import combinations, product
import json
from pathlib import Path

R22 = Path(__file__).resolve().parents[1] / "r22"
ACTIONS = {
    "ui": "A B add sub save reset".split(),
    "debug": "a b c clean post clear revoke".split(),
    "gate": "test fail peer self edit undo veto".split(),
}


def ui(steps, fault):
    selected, seats, saved = "A", {"A": 0, "B": 0}, set()
    minimum = -1 if fault == 3 else 0
    maximum = 3 if fault == 4 else 2
    for action in steps:
        if action in seats:
            if fault == 1:
                saved.discard(selected)
            if fault == 2:
                seats[action] = seats[selected]
            selected = action
        elif action == "reset":
            seats.update(A=0, B=0)
            saved.clear()
            if fault != 9:
                selected = "A"
        elif action == "save":
            if seats[selected] > 0 or fault == 7:
                saved.add("A" if fault == 8 else selected)
        else:
            change = 1 if action == "add" else -1
            new = seats[selected] + change
            if minimum <= new <= maximum:
                seats[selected] = new
                if fault != 5:
                    saved.discard(selected)
            elif fault == 6:
                saved.discard(selected)
    fields = [str(n) + ("+" if key in saved else "-") for key, n in seats.items()]
    return "|".join([selected, *fields])


def debug(steps, fault):
    words = {"a": " TEA " if fault == 4 else "TEA",
             "b": "Tea" if fault == 5 else "TEA", "c": "LIME"}
    code = clean = published = None
    for action in steps:
        if action in words:
            if fault == 3:
                published = None
            if fault != 1 and (fault != 2 or code != action):
                clean = None
            code = action
        elif action == "clear":
            code = clean = None
            if fault == 8:
                published = None
        elif action == "clean" and code:
            clean = words[code]
        elif action == "revoke" and fault != 9:
            published = None
        elif action == "post":
            if clean or fault == 6:
                published = clean
            if fault == 7:
                clean = None
    return "|".join(v or "-" for v in (code, clean, published))


def gate(steps, fault):
    # Four states per version: no evidence, tested, approved, premature approval.
    versions = ["empty"]
    for action in steps:
        state = versions[-1]
        if action == "edit":
            versions.append(state if fault == 7 else "empty")
        elif action == "undo" and len(versions) > 1:
            versions.pop()
            if fault == 8:
                versions[-1] = "empty"
        elif action == "test":
            keep = ((state == "approved" and fault in (2, 3)) or
                    (state == "early" and fault in (2, 4)))
            versions[-1] = "approved" if keep else "tested"
        elif action == "fail" and fault != 1:
            keep = ((state == "approved" and fault == 2) or
                    (state == "early" and fault in (2, 4)))
            versions[-1] = "early" if keep else "empty"
        elif action == "peer" or (action == "self" and fault == 5):
            if state in ("tested", "approved"):
                versions[-1] = "approved"
            elif fault == 4:
                versions[-1] = "early"
        elif action == "veto" and fault != 6:
            versions[-1] = "tested" if state in ("tested", "approved") else "empty"
    return "PASS" if versions[-1] == "approved" or (fault == 9 and versions[-1] == "tested") else "HOLD"


def evaluate(kind, paths):
    run = {"ui": ui, "gate": gate, "debug": debug}[kind]
    assert len(paths) == 4
    outputs, signatures = [], {i: set() for i in range(1, 10)}
    positives = alarms = 0
    for index, path in enumerate(paths):
        assert set(path) == {"steps", "expect"} and isinstance(path["expect"], str)
        steps = path["steps"]
        assert isinstance(steps, list) and 1 <= len(steps) <= 6 and set(steps) <= set(ACTIONS[kind])
        row = [run(steps, i) for i in range(10)]
        outputs.append(row)
        healthy = row[0]
        if healthy != path["expect"]:
            alarms += 1
            continue
        if kind == "ui":
            positives += "+" in healthy
        elif kind == "debug":
            positives += not healthy.endswith("|-")
        else:
            positives += healthy == "PASS"
        for fault in signatures:
            if row[fault] != healthy:
                signatures[fault].add(index)
    counts = Counter(frozenset(s) for s in signatures.values() if s)
    return dict(positive=positives > 0, false_alarms=alarms,
                detected=[i for i, pattern in signatures.items() if pattern],
                distinct=sum(n == 1 for n in counts.values()), outputs=outputs)


def gate_limits():
    # Repeating a (healthy verdict, detected faults) pair cannot increase coverage.
    patterns = set()
    total = 0
    for length in range(1, 7):
        for steps in product(ACTIONS["gate"], repeat=length):
            healthy = gate(steps, 0)
            hits = frozenset(i for i in range(1, 10) if gate(steps, i) != healthy)
            patterns.add((healthy, hits))
            total += 1
    best = {}
    for size in range(4, 7):
        best[size] = max(len(frozenset.union(*(hits for _, hits in suite)))
                         for suite in combinations(patterns, size)
                         if any(verdict == "PASS" for verdict, _ in suite))
    assert best[6] == 9
    return dict(paths=total, patterns=len(patterns), max_detected_with_positive=best)


def load(name):
    return json.loads((R22 / name).read_text(encoding="utf-8"))


def audit():
    order = load("order.json")
    assert set(order) == {p.stem for p in (R22 / "entries").glob("*.json")}
    expected = [(kind, role, rnd, condition)
                for rnd in (1, 2) for kind, role in (("ui", 38), ("debug", 45), ("gate", 48))
                for condition in (("base", "skill") if rnd == 1 else ("skill", "base"))]
    assert [(m["kind"], m["role"], m["round"], m["condition"]) for m in order.values()] == expected
    paths = {name: load(f"entries/{name}.json") for name in order}
    measured = {name: evaluate(m["kind"], paths[name]) for name, m in order.items()}
    recorded = load("results.json")
    assert measured.keys() == recorded.keys()
    for name in measured:
        assert measured[name] == recorded[name], name

    pairs = []
    for kind in ACTIONS:
        for rnd in (1, 2):
            pair = {m["condition"]: key for key, m in order.items()
                    if m["kind"] == kind and m["round"] == rnd}
            base, skill = pair["base"], pair["skill"]
            baseline = set(measured[base]["detected"])
            treated = set(measured[skill]["detected"])
            pairs.append(dict(kind=kind, round=rnd, base=base, skill=skill,
                              shared=sorted(baseline & treated), only_base=sorted(baseline - treated),
                              only_skill=sorted(treated - baseline),
                              neither=sorted(set(range(1, 10)) - baseline - treated),
                              distinct=[measured[key]["distinct"] for key in (base, skill)]))

    # Substitute a faulty outcome for the expected healthy answer, in memory only.
    wrong = paths["swift"][:3] + [dict(paths["swift"][3], expect="a|-|-")]
    control = evaluate("debug", wrong)
    assert control["false_alarms"] == 1 and control["detected"] == [1, 2, 3, 4, 5, 6, 8]
    rows = [row for entry in measured.values() for row in entry["outputs"]]
    return dict(healthy=len(rows), faulty=sum(len(row) - 1 for row in rows),
                positive_submissions=sum(v["positive"] for v in measured.values()),
                false_alarms=sum(v["false_alarms"] for v in measured.values()),
                unique_paths={kind: len({tuple(p["steps"]) for name, m in order.items()
                                         if kind == m["kind"] for p in paths[name]}) for kind in ACTIONS},
                pairs=pairs, gate_limits=gate_limits(),
                swift_negative_control={k: v for k, v in control.items() if k != "outputs"})


if __name__ == "__main__":
    print(json.dumps(audit(), indent=2))
