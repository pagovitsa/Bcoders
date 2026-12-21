"""Replay R25 from the protocol without importing run.py. Read-only evidence."""
import argparse
import hashlib
import json
import math
import sqlite3
from datetime import datetime, timezone
from pathlib import Path


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def schedule():
    jobs = set()
    for minute in range(120):
        base = minute * 60
        jobs.update((base + n, "R0") for n in range(0, 60, 2))
        jobs.update((base + n, "R1") for n in range(10))
        jobs.update((base + n, "P0") for n in range(1, (11, 15, 19)[minute % 3]))
    return jobs


def replay(db, policy, jobs, data):
    rows = db.execute("SELECT t,arrival,kind,result FROM steps WHERE policy=? ORDER BY t", (policy,))
    pending = set()
    waits = {"projects": [], "research": []}
    for tick in range(7200):
        pending.update((tick, k) for k in ("P0", "R0", "R1") if (tick, k) in jobs)
        row = rows.fetchone()
        if not pending:
            require(row == (tick, None, None, None), "invalid idle slot")
            continue
        # Rank the entire available set, independent of insertion order.
        def rank(job):
            arrival, kind = job
            return policy == "gm" and kind != "P0", arrival, ("R0", "R1", "P0").index(kind)

        arrival, kind = min(pending, key=rank)
        pending.remove((arrival, kind))
        require(row and row[:3] == (tick, arrival, kind), "wrong dispatch")
        if kind == "P0":
            expected = hashlib.sha256(data + str(arrival).encode()).hexdigest()
            waits["projects"].append(tick - arrival)
        else:
            expected = "256"  # Each byte value occurs exactly 256 times.
            waits["research"].append(tick - arrival)
        require(row[3] == expected, "wrong result")
        if tick % 60 == 58:
            require(not pending, "unfinished minute")
    require(len(waits["research"]) == 4800 and len(waits["projects"]) == 1680, "missing work")
    return {key: dict(count=len(w), total=sum(w), mean=round(sum(w)/len(w), 4),
                      p95=sorted(w)[math.ceil(.95 * len(w))-1], maximum=max(w))
            for key, w in waits.items()}


def verify(db, data):
    require(db.execute("PRAGMA integrity_check").fetchall() == [("ok",)], "database corruption")
    ((fast, start, stop, elapsed, cpu, source, protocol),) = db.execute("SELECT * FROM run")
    require(stop is not None, "incomplete run")
    for name, digest in [("run.py", source), ("PROTOCOL.md", protocol)]:
        require(hashlib.sha256(Path(__file__).with_name(name).read_bytes()).hexdigest() == digest,
                "changed " + name)
    require(data == bytes(range(256)) * 256, "changed input")
    jobs = schedule()
    arrivals = db.execute("SELECT t,kind FROM arrivals").fetchall()
    require(len(arrivals) == len(jobs) and set(arrivals) == jobs, "arrival mismatch")
    steps = db.execute("SELECT t,policy,at,wall FROM steps ORDER BY rowid").fetchall()
    require(len(steps) == 14400, "incomplete trace")
    lags = []
    drift = abs(stop - start - elapsed)
    previous = 0
    for i, (tick, policy, at, wall) in enumerate(steps):
        require(tick == i // 2 and policy == ("fifo", "gm")[(tick+i) % 2], "wrong order")
        require(previous <= at <= elapsed, "invalid monotonic time")
        previous = at
        lags.append(at - tick)
        drift = max(drift, abs(wall - start - at))
    results = {p: replay(db, p, jobs, data) for p in ("fifo", "gm")}
    summary = dict(mode="accelerated" if fast else "live", elapsed_s=round(elapsed, 6),
                   wall_s=round(stop-start, 6), cpu_s=round(cpu, 6), arrivals=len(jobs),
                   start_utc=datetime.fromtimestamp(start, timezone.utc).isoformat(),
                   stop_utc=datetime.fromtimestamp(stop, timezone.utc).isoformat(),
                   runner_sha256=source, protocol_sha256=protocol, wait_slots=results)
    if not fast:
        scheduled = elapsed >= 7200 and min(lags) >= 0 and max(lags) < 1
        wall_gaps = [b[3] - a[3] for a, b in zip(steps[::2], steps[2::2])]
        summary.update(max_lag_s=round(max(lags), 6),
                       max_wall_drift_s=round(drift, 6),
                       max_wall_gap_s=round(max(wall_gaps), 6),
                       wall_gaps_ge_2s=sum(gap >= 2 for gap in wall_gaps),
                       monotonic_schedule_ok=scheduled, clocks_agree=drift < 1,
                       continuous=scheduled and stop-start >= 7200 and drift < 1)
    return summary


def negative_controls(db, data):
    failures = {
        "incomplete run": "UPDATE run SET stop=NULL",
        "arrival mismatch": "DELETE FROM arrivals WHERE t=0",
        "incomplete trace": "DELETE FROM steps WHERE t=10",
        "wrong dispatch": """
            UPDATE steps SET arrival=NULL,kind=NULL,result=NULL WHERE policy='gm';
            UPDATE steps AS g SET (arrival,kind,result)=(
                SELECT arrival,kind,result FROM steps WHERE policy='fifo' AND t=g.t
            ) WHERE policy='gm';
        """,
        "wrong result": "UPDATE steps SET result='bad' WHERE t=2",
    }
    for expected, sql in failures.items():
        copy = sqlite3.connect(":memory:")
        db.backup(copy)
        copy.executescript(sql)
        try:
            verify(copy, data)
        except ValueError as error:
            require(str(error) == expected, str(error))
        else:
            raise RuntimeError("missed " + expected)
        finally:
            copy.close()
    return list(failures)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("--negative", action="store_true")
    args = parser.parse_args()
    path = (args.folder / "trace.db").resolve()
    db = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)
    db.execute("BEGIN")
    if db.execute("SELECT stop FROM run").fetchone()[0] is None:
        print("Incomplete, paired slots recorded:", db.execute("SELECT count(*)/2 FROM steps").fetchone()[0])
        raise SystemExit(2)
    data = (args.folder / "input.bin").read_bytes()
    summary = verify(db, data)
    if args.negative:
        summary["rejected_controls"] = negative_controls(db, data)
    db.close()
    summary["trace_sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
    print(json.dumps(summary, indent=2))
    if summary.get("continuous") is False:
        raise SystemExit(1)
