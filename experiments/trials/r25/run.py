"""R25. One SQLite transaction per paired dispatch. No restart in place."""
import argparse
import hashlib
import sqlite3
import time
from pathlib import Path


def arrivals(tick):
    minute, offset = divmod(tick, 60)
    if offset % 2 == 0:
        yield "R0"
    if offset < 10:
        yield "R1"
    if 1 <= offset <= 10 + 4 * (minute % 3):
        yield "P0"


def run(folder, fast):
    folder.mkdir()
    corpus = folder / "input.bin"
    corpus.write_bytes(bytes(range(256)) * 256)
    db = sqlite3.connect(folder / "trace.db")
    db.executescript("""
        PRAGMA synchronous=FULL;
        CREATE TABLE run(fast, start, stop, elapsed, cpu, source, protocol);
        CREATE TABLE arrivals(t INTEGER, kind TEXT, PRIMARY KEY(t,kind));
        CREATE TABLE steps(t INTEGER, policy TEXT, at REAL, wall REAL, arrival INTEGER,
            kind TEXT, result TEXT, PRIMARY KEY(t,policy), UNIQUE(policy,arrival,kind));
    """)
    def digest(name):
        return hashlib.sha256(Path(__file__).with_name(name).read_bytes()).hexdigest()

    start = time.monotonic()
    with db:
        db.execute("INSERT INTO run VALUES(?,?,NULL,NULL,NULL,?,?)",
                   (fast, time.time(), digest("run.py"), digest("PROTOCOL.md")))
    queues = {"fifo": [], "gm": []}

    def wait(tick):
        if not fast:
            time.sleep(max(0, start + tick - time.monotonic()))

    for tick in range(7200):
        wait(tick)
        with db:
            jobs = [(tick, kind) for kind in arrivals(tick)]
            db.executemany("INSERT INTO arrivals VALUES(?,?)", jobs)
            for policy in (reversed(queues) if tick % 2 else queues):
                queue = queues[policy]
                queue.extend(jobs)
                at, wall = time.monotonic() - start, time.time()
                arrival = kind = result = None
                if queue:
                    index = 0
                    if policy == "gm":
                        index = next((i for i, job in enumerate(queue) if job[1] == "P0"), 0)
                    arrival, kind = queue.pop(index)
                    data = corpus.read_bytes()
                    if kind == "P0":
                        result = hashlib.sha256(data + str(arrival).encode()).hexdigest()
                    else:
                        result = str(data.count(bytes([(arrival + int(kind[1])) % 256])))
                db.execute("INSERT INTO steps VALUES(?,?,?,?,?,?,?)",
                           (tick, policy, at, wall, arrival, kind, result))
    wait(7200)
    with db:
        db.execute("UPDATE run SET stop=?, elapsed=?, cpu=?",
                   (time.time(), time.monotonic() - start, time.process_time()))
    db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("--fast", action="store_true")
    args = parser.parse_args()
    run(args.folder, args.fast)
