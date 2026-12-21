"""Only with the pinned SkillOpt-Sleep checkout on sys.path, isolated, synthetic, offline."""
from collections import Counter
import json
from skillopt_sleep.backend import MockBackend
from skillopt_sleep.consolidate import consolidate, _split
from skillopt_sleep.gate import evaluate_gate
from skillopt_sleep.mine import assign_splits
from skillopt_sleep.types import TaskRecord as Task


def gate(score, **kwargs):
    return evaluate_gate("next", score, "now", .8, "best", .8, 1, 2, **kwargs).action


def trial(val):
    tasks = [Task(str(i), "synthetic", f"case {i}", reference_kind="exact",
                  reference="abcd", tags=["rule:" + tag], split=split)
             for i, (tag, split) in enumerate([("json-only", "train")] +
                                             ([(val, "val")] if val else []))]
    run = consolidate(MockBackend(), tasks, "# Rules\n", "", evolve_memory=False,
                      edit_budget=1, gate_metric="hard")
    return [run.gate_action, run.accepted, run.holdout_leaked]


def collision(intent):
    train, val, leaked = _split([Task("1", "demo", "verify count", split="train"),
                                 Task("2", "demo", intent, split="val"),
                                 Task("3", "demo", "hidden", split="test")])
    assert len(train) + len(val) <= 2
    return leaked


checks = [False] + [True] * 9
gate_only = gate(sum(checks) / len(checks))
result = {
    "gate": [gate(score) for score in (.7, .8, .9)],
    "mixed_hard_regression": gate(.7, metric="mixed", cand_soft=1, mixed_weight=.5),
    "mandatory_failed": {"score_only": gate_only, "outside_veto": all(checks) and gate_only != "reject"},
    "leaked": [collision(" VERIFY  COUNT "), collision("check the count")],
    "defaults": Counter(t.split for t in assign_splits([Task(str(i), "demo", f"case {i}") for i in range(20)])),
    "mock": [trial(tag) for tag in ("json-only", "units-si", None)]
}
print(json.dumps(result, indent=2))
assert result["gate"] == ["reject", "reject", "accept_new_best"]
assert not result["mandatory_failed"]["outside_veto"]
assert result["leaked"] == [True, False]
assert result["mock"][0][1] and not any(row[1] for row in result["mock"][1:])
