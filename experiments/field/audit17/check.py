"""Independent R17 schedule, durable prefixes and changed-input control (Linux)."""

import json
import runpy
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

if not __debug__:
    raise RuntimeError("run without -O")

r17 = runpy.run_path(str(Path(__file__).resolve().parents[1] / "r17" / "run.py"))


def schedule(gm, lengths, arrival, project, budget):
    queue = []
    for i, size in enumerate(lengths, 1):
        if size <= budget:
            budget -= size
            queue.append([f"R{i}.{j}" for j in range(1, size + 1)])
    trace = []
    for group in queue:
        for j, token in enumerate(group):
            if project and len(trace) >= arrival and (gm or j == 0):
                trace.extend(f"P.{k}" for k in range(1, project + 1))
                project = 0
            trace.append(token)
    trace.extend(f"I.{k}" for k in range(len(trace), arrival))
    trace.extend(f"P.{k}" for k in range(1, project + 1))
    return trace, [group[-1] for group in queue]


def execute(path, args, crash=None, phase="after"):
    r17["run_worker"](path, args, crash, phase)
    with closing(sqlite3.connect(path)) as db:
        assert db.execute("PRAGMA integrity_check").fetchall() == [("ok",)]
        return db.execute("SELECT tick, token FROM log ORDER BY tick").fetchall()


def fresh(path):
    with closing(sqlite3.connect(path)) as db:
        r17["init"](db)


def verify(args):
    _, _, arrival, project, budget = args
    expected, ends = schedule(*args)
    rows = list(enumerate(expected))
    for tick in range(len(rows)):
        with TemporaryDirectory() as folder:
            path = Path(folder) / "test.sqlite"
            fresh(path)
            assert execute(path, args, tick, "before") == rows[:tick]
            assert execute(path, args, tick, "after") == rows[:tick + 1]
            assert execute(path, args) == rows
            assert execute(path, args) == rows
    delay = expected.index("P.1") - arrival
    spent = sum(token.startswith("R") for token in expected)
    assert spent <= budget
    assert len(rows) == max(arrival, spent) + project
    assert not args[0] or delay == 0
    metrics = dict(delay=delay, spent=spent, completed=len(ends),
                   first4=sum(end in expected[:4] for end in ends))
    actual = r17["measure"](expected, *args)
    assert all(actual[key] == value for key, value in metrics.items())
    return dict(databases=len(rows), kills=2 * len(rows), **metrics)


def changed_budget():
    args = True, (4, 1), 1, 1, 4
    with TemporaryDirectory() as folder:
        path = Path(folder) / "test.sqlite"
        fresh(path)
        assert execute(path, args, 0) == [(0, "R1.1")]
        changed = (*args[:-1], 1)
        trace = [token for _, token in execute(path, changed)]
        assert trace == ["R1.1", "P.1"] and trace != schedule(*changed)[0]
        try:
            r17["measure"](trace, *changed)
        except ValueError as exc:
            assert str(exc) == "wrong research sequence"
            return dict(trace=trace, rejected_by_measure=str(exc))
        raise AssertionError("changed input went undetected")


cases = {
    "late": ((9, 3, 5, 1), 8, 2, 4),
    "long": ((11, 2), 1, 4, 13),
    "indices": ((1,) * 9 + (3, 2), 10, 2, 12),
    "none_fit": ((4, 5), 3, 2, 2),
    "exact": ((8, 2, 7, 3), 2, 3, 5),
}
results = {name: {policy: verify((gm, *inputs)) for policy, gm in (("base", False), ("gm", True))}
           for name, inputs in cases.items()}
print(json.dumps(dict(cases=results, changed_budget=changed_budget()), indent=2))
