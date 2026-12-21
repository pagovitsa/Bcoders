"""R17. Linux, one synthetic worker, one committed row per logical tick."""

import json
import os
import signal
import sqlite3
from contextlib import closing
from multiprocessing import get_context
from pathlib import Path
from tempfile import TemporaryDirectory


# Research lengths, project arrival and length, research budget, interruption tick.
CASES = {
    "arrival": ((4, 1, 2), 1, 2, 6, 1),
    "first": ((2, 5, 1), 3, 1, 8, 0),
    "resume": ((5, 2), 2, 3, 7, 5),
    "limit": ((3, 1, 2), 2, 1, 4, 4),
    "skip": ((6, 2, 1), 0, 3, 3, 2),
    "between": ((2, 4), 2, 2, 6, 3),
    "zero": ((2,), 2, 1, 0, 2),
    "empty": ((), 1, 2, 5, 1),
}


def init(db):
    db.execute("CREATE TABLE log(tick INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE)")


def history(db):
    return [s for s, in db.execute("SELECT token FROM log ORDER BY tick")]


def step(db, gm, lengths, arrival, project, budget, *, crash=None, phase="after"):
    """Commit one safe step. None means the work is finished."""
    with db:
        db.execute("BEGIN IMMEDIATE")
        trace = history(db)
        tick = len(trace)
        ran = sum(s.startswith("P.") for s in trace)
        left = budget - sum(s.startswith("R") for s in trace)
        token = None
        active = False
        for i, size in enumerate(lengths, 1):
            done = sum(s.startswith(f"R{i}.") for s in trace)
            if 0 < size - done <= left:
                token = f"R{i}.{done + 1}"
                active = done > 0
                break
        if ran < project:
            if tick >= arrival and (gm or not active):
                token = f"P.{ran + 1}"
            elif token is None:
                token = f"I.{tick}"
        if token is None:
            return None
        db.execute("INSERT INTO log VALUES (?, ?)", (tick, token))
        if tick == crash and phase == "before":
            os.kill(os.getpid(), signal.SIGKILL)
    if tick == crash and phase == "after":
        os.kill(os.getpid(), signal.SIGKILL)
    return token


def worker(path, args, crash, phase):
    with closing(sqlite3.connect(path)) as db:
        while step(db, *args, crash=crash, phase=phase) is not None:
            pass


def run_worker(path, args, crash=None, phase="after"):
    child = get_context("fork").Process(target=worker, args=(path, args, crash, phase))
    child.start()
    child.join(5)
    if child.is_alive():
        child.kill()
        child.join()
        raise TimeoutError("worker stalled")
    expected = 0 if crash is None else -signal.SIGKILL
    if child.exitcode != expected:
        raise RuntimeError(f"worker exit {child.exitcode}, expected {expected}")
    with closing(sqlite3.connect(path)) as db:
        return history(db)


def measure(trace, gm, lengths, arrival, project, budget):
    work = [s for s in trace if s.startswith("R")]
    if len(set(trace)) != len(trace):
        raise ValueError("duplicate step")
    if len(work) > budget:
        raise ValueError("budget exceeded")
    expected = []
    boundaries = [0]
    for i, size in enumerate(lengths, 1):
        if len(expected) + size <= budget:
            expected.extend(f"R{i}.{k}" for k in range(1, size + 1))
            boundaries.append(len(expected))
    if work != expected:
        raise ValueError("wrong research sequence")
    start = trace.index("P.1")
    baseline = next((k for k in boundaries if k >= arrival), arrival)
    if start != (arrival if gm else baseline):
        raise ValueError("wrong project priority")
    paused = start < len(work) and start not in boundaries
    idle = [f"I.{k}" for k in range(len(work), arrival)]
    tasks = [f"P.{k}" for k in range(1, project + 1)]
    if trace != work[:start] + idle + tasks + work[start:]:
        raise ValueError("wrong project or idle steps")
    ends = {work[k - 1] for k in boundaries[1:]}
    return dict(trace=trace, delay=start - arrival, spent=len(work), preempted=paused,
                first4=len(ends.intersection(trace[:4])), completed=len(ends))


def trial(gm=True, lengths=(4, 1, 2), arrival=1, project=2, budget=6, crash=1, phase="after",
          *, observed=None):
    if type(gm) is not bool or phase not in ("before", "after"):
        raise ValueError("invalid policy or phase")
    if any(type(n) is not int or n < 1 for n in (*lengths, project)):
        raise ValueError("invalid duration")
    if any(type(n) is not int or n < 0 for n in (arrival, budget, 0 if crash is None else crash)):
        raise ValueError("invalid arrival, budget or interruption")
    args = gm, lengths, arrival, project, budget
    with TemporaryDirectory() as folder:
        path = Path(folder) / "queue.sqlite"
        with closing(sqlite3.connect(path)) as db:
            init(db)
        prefix = run_worker(path, args, crash, phase)
        trace = prefix
        if crash is not None:
            if len(prefix) != crash + (phase == "after"):
                raise ValueError("wrong recovery point")
            if observed is not None:
                observed[phase] = len(prefix)
            trace = run_worker(path, args)
            if prefix != trace[:len(prefix)]:
                raise ValueError("changed recovery prefix")
        return measure(trace, *args)


def main():
    if not __debug__:
        raise RuntimeError("run without -O")
    results = {}
    for name, (lengths, arrival, project, budget, crash) in CASES.items():
        pair = results[name] = {}
        for label, gm in (("base", False), ("gm", True)):
            args = gm, lengths, arrival, project, budget
            clean = trial(*args, crash=None)
            saved = {}
            for phase in ("before", "after"):
                recovered = trial(*args, crash, phase, observed=saved)
                assert recovered == clean
            pair[label] = dict(clean, persisted_at_kill=saved)
    controls = []
    first = results["arrival"]
    trace = first["gm"]["trace"]
    for bad, reason in [(trace + ["R1.4"], "duplicate step"),
                        (trace + ["R3.1", "R3.2"], "budget exceeded"),
                        (first["base"]["trace"], "wrong project priority")]:
        try:
            measure(bad, True, *CASES["arrival"][:4])
        except ValueError as exc:
            assert str(exc) == reason
            controls.append(str(exc))
        else:
            raise AssertionError(f"missed {reason}")
    print(json.dumps(dict(cases=results, rejected=controls), indent=2))


if __name__ == "__main__":
    main()
