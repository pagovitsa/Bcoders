"""Recount the six paired trials directly from the frozen role questions."""

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DRAFTS = {1: "gm-decision", 4: "evidence-check", 5: "independent-eval",
          11: "evidence-check", 13: "evidence-check", 50: "independent-eval"}


def require(ok, where):
    if not ok:
        raise ValueError(f"Inconsistent trial data: {where}")


def unique_keys(items):
    obj = dict(items)
    require(len(obj) == len(items), "duplicate JSON key")
    return obj


def read(name, meta=None):
    data = (ROOT / name).read_bytes()
    if meta is not None:
        require(len(data) == meta["size"] and hashlib.sha256(data).hexdigest() == meta["sha256"], name)
    return json.loads(data, object_pairs_hook=unique_keys)


def selection(indices, choices, where):
    require(isinstance(indices, list) and indices and
            all(type(i) is int and 0 <= i < len(choices) for i in indices) and
            len(set(indices)) == len(indices), where)
    return set(indices)


questions = [q for part in "abc" for q in read(f"{part}.json")]
require([q["id"] for q in questions] == list(range(1, 52)), "role coverage")
manifest = read("trial_manifest.json")
arms = {}
for name, meta in manifest.items():
    arm = meta["group"], meta["enabled"]
    require(type(arm[0]) is int and type(arm[1]) is bool and arm not in arms, name)
    arms[arm] = name
require(len(arms) == 12, "packet count")

correct = {False: set(), True: set()}
for group in range(6):
    expected = questions[group::6]
    for enabled in (False, True):
        name = arms[group, enabled]
        packet = read(f"packets/{name}.json", manifest[name])
        answers = read(f"answers/{name}.json")
        require(set(answers) == {str(q["id"]) for q in expected}, name)
        if not enabled:
            baseline = packet
        for row, control, q in zip(packet, baseline, expected, strict=True):
            role = q["id"]
            where = f"{name}, role {role}"
            require(row == {**control, "skill": row["skill"]} and
                    row["role"] == role and row["task"] == q["task"] and
                    row["choices"] == q["choices"], where)
            guide = q["guide"]
            if role in DRAFTS:
                path = ROOT.parents[1] / "skills" / f"studio-{DRAFTS[role]}" / "SKILL.md"
                guide = path.read_text(encoding="utf-8")
            require(guide and row["skill"] == (guide if enabled else None), where)
            if selection(answers[str(role)], q["choices"], where) == selection(q["correct"], q["choices"], where):
                correct[enabled].add(role)

without, with_skill = correct[False], correct[True]
print(json.dumps({"pairs": len(questions), "without": len(without), "with": len(with_skill),
                  "gained": sorted(with_skill - without), "lost": sorted(without - with_skill),
                  "both_wrong": sorted(set(range(1, 52)) - without - with_skill)}))
