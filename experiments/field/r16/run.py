"""R16. Two local Linux workers, one synthetic delivery per logical key."""
import json
import multiprocessing as mp
import os
import signal
import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path


LIMIT = 5
REPEATS = 20
EXIT = {"written": 10, "duplicate": 11, "conflict": 12, "rejected": 13,
        "confirmed": 14, "absent+written": 15, "killed": -signal.SIGKILL}
STATUS = {code: status for status, code in EXIT.items()}


def authorized(db, actor, key, now):
    return db.execute("""SELECT 1 FROM lease WHERE actor=? AND project=? AND task=?
                         AND generation=? AND ? < deadline""", (actor, *key, now)).fetchone()


def lookup(db, key):
    return db.execute("""SELECT payload FROM delivery
                         WHERE project=? AND task=? AND generation=?""", key).fetchall()


def worker(path, actor, key, payload, case, gate, resume):
    crash = case in ("before", "after")
    with closing(sqlite3.connect(path, timeout=0 if crash else LIMIT)) as db:
        if authorized(db, actor, key, 8) and lookup(db, key):
            raise RuntimeError("expected an empty destination")
        gate.wait()
        if crash and actor == 0:
            db.execute("BEGIN IMMEDIATE")
            gate.wait()
            gate.wait()
            raise SystemExit(EXIT[write(db, actor, key, payload, case)])
        if crash:
            gate.wait()
            try:
                db.execute("BEGIN IMMEDIATE")
            except sqlite3.OperationalError as error:
                if error.sqlite_errorcode != sqlite3.SQLITE_BUSY:
                    raise
            else:
                raise RuntimeError("no concurrent writer")
            gate.wait()
        else:
            db.execute("BEGIN IMMEDIATE")
            raise SystemExit(EXIT[write(db, actor, key, payload)])

    # The coordinator witnesses the writer's death before allowing recovery.
    if not resume.wait(LIMIT):
        raise TimeoutError("no crash witness")
    with closing(sqlite3.connect(path, timeout=LIMIT)) as db:
        db.execute("BEGIN IMMEDIATE")
        if not authorized(db, actor, key, 9):
            raise SystemExit(EXIT["rejected"])
        rows = lookup(db, key)
        if rows:
            raise SystemExit(EXIT["confirmed" if rows == [(payload,)] else "conflict"])
        if write(db, actor, key, payload) != "written":
            raise RuntimeError("unexpected recovery write")
        raise SystemExit(EXIT["absent+written"])


def write(db, actor, key, payload, crash=None):
    if not authorized(db, actor, key, 9):
        return "rejected"
    result = db.execute("INSERT INTO delivery VALUES(?,?,?,?) ON CONFLICT DO NOTHING",
                        (*key, payload))
    if not result.rowcount:
        return "duplicate" if lookup(db, key) == [(payload,)] else "conflict"
    if crash == "before":
        os.kill(os.getpid(), signal.SIGKILL)
    db.commit()
    if crash == "after":
        os.kill(os.getpid(), signal.SIGKILL)
    return "written"


def race(path, project="studio", task="job", payload="v1", other=None,
         guarded=True, case="same"):
    """Create a fresh SQLite destination and return observed statuses and rows."""
    key = (project, task, 2)
    first = (project + "-other", task, 2) if case == "foreign" else key
    if case == "stale":
        first = (project, task, 1)
    payloads = [payload, payload if other is None else other]
    with closing(sqlite3.connect(path)) as db:
        db.execute("CREATE TABLE lease(actor PRIMARY KEY,project,task,generation,deadline)")
        db.execute("CREATE TABLE delivery(project NOT NULL,task NOT NULL,generation NOT NULL,payload NOT NULL)")
        if guarded:
            db.execute("CREATE UNIQUE INDEX once ON delivery(project,task,generation)")
        for actor in (0, 1):
            expired = case == "both_expired" or (case == "expiry" and actor == 0)
            db.execute("INSERT INTO lease VALUES(?,?,?,?,?)", (actor, *key, 9 if expired else 10))
        db.commit()

    ctx = mp.get_context("fork")
    gate, resume = ctx.Barrier(2, timeout=LIMIT), ctx.Event()
    workers = [ctx.Process(target=worker, args=(path, i, k, payloads[i], case, gate, resume))
               for i, k in enumerate((first, key))]
    try:
        for proc in workers:
            proc.start()
        for proc in workers:
            proc.join(LIMIT)
            if proc.exitcode not in STATUS:
                raise RuntimeError(case, proc.exitcode)
            if proc is workers[0] and proc.exitcode == -signal.SIGKILL:
                resume.set()
    finally:
        for proc in workers:
            if proc.is_alive():
                proc.kill()
                proc.join()
    statuses = [STATUS[p.exitcode] for p in workers]
    with closing(sqlite3.connect(path)) as db:
        rows = [list(r) for r in db.execute("SELECT * FROM delivery ORDER BY rowid")]
    if statuses.count("written") == 1 and rows != [[*key, payloads[statuses.index("written")]]]:
        raise RuntimeError("wrong winner", case, statuses, rows)
    return {"statuses": sorted(statuses), "rows": rows}


CASES = {
    "same": ["duplicate", "written"], "conflict": ["conflict", "written"],
    "stale": ["rejected", "written"], "foreign": ["rejected", "written"],
    "expiry": ["rejected", "written"], "both_expired": ["rejected", "rejected"],
    "before": ["absent+written", "killed"], "after": ["confirmed", "killed"],
}


def main():
    report = {}
    with tempfile.TemporaryDirectory() as directory:
        for case, expected in CASES.items():
            report[case] = {}
            for guarded in (False, True):
                variant = "guarded" if guarded else "baseline"
                duplicate = not guarded and case in ("same", "conflict")
                statuses = ["written", "written"] if duplicate else expected
                second_only = case in ("stale", "foreign", "expiry")
                other = "v2" if case == "conflict" or second_only else "v1"
                allowed = [["v2"]] if second_only else [["v1"]]
                if duplicate:
                    allowed = [["v1", other]]
                elif case == "both_expired":
                    allowed = [[]]
                elif case == "conflict":
                    allowed = [["v1"], ["v2"]]
                for n in range(REPEATS):
                    path = Path(directory) / f"{case}-{variant}-{n}.sqlite"
                    result = race(path, other=other, guarded=guarded, case=case)
                    rows = result["rows"]
                    if (result["statuses"] != statuses
                            or any(r[:3] != ["studio", "job", 2] for r in rows)
                            or sorted(r[3] for r in rows) not in allowed):
                        raise RuntimeError(case, variant, n, result)
                report[case][variant] = dict(statuses=statuses, rows=len(rows),
                                             passed=0 if duplicate else REPEATS)
    print(json.dumps({"per_case": REPEATS, "cases": report}, indent=2))


if __name__ == "__main__":
    main()
