"""Reconstruct R15 from cases.md and the seven fault definitions per role."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "r15"


def web(path, fault):
    selected = ""
    filtered = False
    for action in path:
        if action == "G":
            filtered = not filtered if fault == 2 else True
        elif action == "F":
            filtered = filtered and fault == 1
        elif action == "R":
            if not (fault == 4 and filtered):
                selected = ""
            if fault == 3:
                filtered = False
        elif action in selected:
            if not (fault == 5 and filtered):
                selected = selected.replace(action, "")
        elif not filtered:
            selected += action
            if fault != 6:
                selected = selected[-2:] if fault == 7 else selected[:2]
    return f"{len(selected) if filtered else 3}/{len(selected)}"


def debug(path, fault):
    generations = path.split("N")
    if fault == 3:
        generations = generations[-1:]
    deliveries = 0
    for generation in generations:
        active = generation if fault == 5 else generation.partition("E")[0]
        writes = active.count("W") + (0 if fault == 7 else active.count("L"))
        deliveries += writes if fault == 6 else min(1, writes)
        if fault == 1 and "E" in generation:
            break
    if fault == 2:
        deliveries = min(1, deliveries)
    if fault == 4:
        deliveries += path.count("P")
    return str(deliveries)


def gate(path, fault):
    revision = path if fault == 1 else path.split("C")[-1]
    if "B" not in revision or fault == 7:
        return "hold"
    build = revision.split("B", 1)[1] if fault == 2 else revision.split("B")[-1]
    run = build if fault == 4 else build.split("X")[-1]
    if "T" not in run and fault != 5:
        return "hold"
    after_test = run.partition("T")[2] if fault == 3 else run.split("T")[-1]
    return "go" if "V" in after_test or (fault == 6 and "S" in after_test) else "hold"


def read(name):
    return json.loads((root / name).read_text(encoding="utf-8"))


roles = {"web": (web, "ABCGRF"), "debug": (debug, "WLENPQ"), "gate": (gate, "BTVSXC")}
archive = read("results.json")
pairs = [(p["base"], p["added"]) for p in read("order.json")]
assert pairs == [("rho", "eta"), ("phi", "tau")]
assert set(archive) == {name for pair in pairs for name in pair}
detected, unique, missing_go = {}, {}, []
healthy = faulty = 0
for name, record in archive.items():
    answers = read(f"answers/{name}.json")
    assert answers.keys() == record.keys() == roles.keys()
    detected[name] = set()
    unique[name] = {}
    for role, (model, alphabet) in roles.items():
        rows = answers[role]
        assert len(rows) == len({path for path, _ in rows}) == 4
        evidence = []
        for path, expected in rows:
            assert 1 <= len(path) <= 6 and set(path) <= set(alphabet)
            outputs = [model(path, i) for i in range(8)]
            assert outputs[0] == expected, (name, role, path, outputs[0], expected)
            healthy += 1
            faulty += len(outputs) - 1
            evidence.append(dict(path=path, expected=expected, outputs=outputs, valid=True))
        signatures = list(zip(*(e["outputs"] for e in evidence)))
        if role == "gate" and "go" not in signatures[0]:
            missing_go.append(name)
        missed = [i for i in range(1, 8) if signatures[i] == signatures[0]]
        found = set(range(1, 8)) - set(missed)
        detected[name].update((role, i) for i in found)
        count = sum(signatures.count(signatures[i]) == 1 for i in found)
        unique[name][role] = count
        assert record[role] == dict(found=len(found), missed=missed, unique=count,
                                    false=0, evidence=evidence), (name, role)


def web_delta(omit):
    keep = {("web", i) for i in range(1, 8) if i != omit}
    return [len(detected[b] & keep) - len(detected[a] & keep) for a, b in pairs]


summary = {}
for label, authors in zip(("base", "added"), zip(*pairs)):
    scores = [detected[name] for name in authors]
    summary[label] = dict(
        found=sum(map(len, scores)), distinct=len(set.union(*scores)),
        by_role={role: [sum(r == role for r, _ in s) for s in scores] for role in roles},
        debug_unique=[unique[name]["debug"] for name in authors])
assert (healthy, faulty) == (48, 336)
print(json.dumps(dict(healthy=healthy, faulty=faulty, false_alarms=0, missing_go=sorted(missing_go),
                      scores=summary, web_delta=web_delta(None),
                      web_delta_without={i: web_delta(i) for i in range(1, 8)}), indent=2))
