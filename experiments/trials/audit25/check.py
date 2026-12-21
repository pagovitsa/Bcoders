"""Independent R25 slot reconstruction from a finished, read-only trace."""
from collections import Counter
from datetime import datetime, timezone
from hashlib import sha256
from itertools import pairwise
from pathlib import Path
import json
import sqlite3
import sys


SECONDS = 7200


def plan():
    # Reserve GM project slots first. Pack all other jobs at earliest availability.
    corpus = sha256(bytes(range(256)) * 256)
    arrivals = []
    slots = {"fifo": [None] * SECONDS, "gm": [None] * SECONDS}
    for minute in range(120):
        begin = minute * 60
        burst = (10, 14, 18)[minute % 3]
        jobs = [(t, "R0", "256") for t in range(begin, begin + 60, 2)]
        jobs += [(t, "R1", "256") for t in range(begin, begin + 10)]
        for t in range(begin + 1, begin + burst + 1):
            h = corpus.copy()
            h.update(str(t).encode("ascii"))
            project = (t, "P0", h.hexdigest())
            slots["gm"][t] = project
            jobs.append(project)
        # Stable sort keeps R0, R1, P0 for equal arrival times.
        jobs.sort(key=lambda job: job[0])
        arrivals.extend((t, kind) for t, kind, _ in jobs)
        fifo = gm = begin
        for job in jobs:
            fifo = max(fifo, job[0])
            slots["fifo"][fifo] = job
            fifo += 1
            if job[1] != "P0":
                gm = max(gm, job[0])
                if begin < gm <= begin + burst:
                    gm = begin + burst + 1
                slots["gm"][gm] = job
                gm += 1
    return arrivals, slots


def distribution(values):
    values.sort()
    n = len(values)
    return dict(n=n, total=sum(values), mean=round(sum(values) / n, 6),
                p95=values[(95 * n - 1) // 100], maximum=values[-1],
                histogram=dict(Counter(values)))


def audit(rows, slots, arrivals):
    remaining = Counter(t for t, _ in arrivals)
    queued = area = 0
    waits = {"R": [], "P": []}
    per_minute = Counter()
    for t, (observed, expected) in enumerate(zip(rows, slots, strict=True)):
        if observed != expected:
            raise ValueError(f"slot {t}: unexpected job or output")
        queued += remaining[t]
        if observed:
            arrival, kind, _ = observed
            queued -= 1
            waits[kind[0]].append(t - arrival)
            if kind.startswith("R"):
                per_minute[t // 60] += 1
        area += queued
    if queued or area != sum(map(sum, waits.values())):
        raise ValueError("queue area differs from total wait or queue not empty")
    if any(per_minute[m] != 40 for m in range(120)):
        raise ValueError("research throughput")
    return dict(queue_area=area, research=distribution(waits["R"]),
                projects=distribution(waits["P"]))


def clocks(run, steps):
    fast, start, stop, elapsed, cpu = run
    mono = [at for _, _, at, _, *_ in steps]
    wall = [utc - start for _, _, _, utc, *_ in steps]
    drift = [abs(m - w) for m, w in zip(mono, wall)] + [abs(elapsed - (stop - start))]

    def report(times, duration):
        offsets = [value - i // 2 for i, value in enumerate(times)]
        gaps = [b - a for a, b in pairwise(times[::2])]
        ordered = all(a <= b for a, b in pairwise([0, *times, duration]))
        valid = not fast and ordered and duration >= SECONDS and min(offsets) >= 0 and max(offsets) < 1
        return dict(duration_s=duration, ordered=ordered, schedule_ok=valid,
                    min_offset_s=min(offsets), max_offset_s=max(offsets),
                    max_pair_gap_s=max(gaps), gaps_ge_2s=sum(g >= 2 for g in gaps))

    monotonic, utc = report(mono, elapsed), report(wall, stop - start)
    return dict(fast=bool(fast), cpu_s=cpu, monotonic=monotonic, utc=utc,
                started_utc=datetime.fromtimestamp(start, timezone.utc).isoformat(),
                stopped_utc=datetime.fromtimestamp(stop, timezone.utc).isoformat(),
                max_clock_difference_s=max(drift),
                continuous=monotonic["schedule_ok"] and utc["schedule_ok"] and max(drift) < 1)


def check(folder):
    path = (Path(folder) / "trace.db").resolve()
    db = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)
    try:
        db.execute("BEGIN")
        run, = db.execute("SELECT fast, start, stop, elapsed, cpu FROM run")
        actual = list(db.execute("SELECT t, kind FROM arrivals ORDER BY t, kind"))
        steps = list(db.execute("SELECT t, policy, at, wall, arrival, kind, result FROM steps ORDER BY rowid"))
    finally:
        db.close()
    if None in run or run[0] not in (0, 1):
        raise ValueError("unfinished or invalid run")
    arrivals, slots = plan()
    if sorted(arrivals) != actual or len(steps) != 2 * SECONDS:
        raise ValueError("arrivals or step count")
    rows = {"fifo": [], "gm": []}
    for i, (t, policy, _, _, arrival, kind, result) in enumerate(steps):
        if t != i // 2 or policy != ("fifo", "gm", "gm", "fifo")[i % 4]:
            raise ValueError(f"dispatch order at row {i}")
        job = (arrival, kind, result)
        rows[policy].append(None if job == (None, None, None) else job)
    metrics = {p: audit(rows[p], slots[p], arrivals) for p in rows}
    if metrics["fifo"]["queue_area"] != metrics["gm"]["queue_area"]:
        raise ValueError("unequal total wait")
    # Same arrival and same output. This swap preserves both wait histograms.
    mutant = rows["fifo"].copy()
    mutant[0], mutant[1] = mutant[1], mutant[0]
    try:
        audit(mutant, slots["fifo"], arrivals)
    except ValueError:
        pass
    else:
        raise ValueError("undetected R0/R1 swap")
    return dict(tasks_ok=True, arrivals=len(actual), dispatches=len(steps),
                waits=metrics, swap_rejected=True, clocks=clocks(run, steps))


if __name__ == "__main__":
    try:
        result = check(sys.argv[1])
    except (ValueError, TypeError, IndexError, sqlite3.Error, OSError, OverflowError) as err:
        result = dict(tasks_ok=False, error=str(err))
    print(json.dumps(result, indent=2))
    sys.exit(0 if result["tasks_ok"] else 1)
