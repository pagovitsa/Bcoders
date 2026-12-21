"""R16 independent recovery checks. Run with python3 -ISB check.py on Linux."""
import json
import runpy
import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path
from unittest.mock import patch


race = runpy.run_path(str(Path(__file__).resolve().parents[1] / "r16/run.py"))["race"]
worker = race.__globals__["worker"]


def revoke_before_recovery(path, actor, key, payload, case, gate, resume):
    # In the surviving child, shorten its lease after the coordinator saw SIGKILL.
    if actor == 1:
        wait = resume.wait

        def wait_then_revoke(timeout):
            if not wait(timeout):
                return False
            with closing(sqlite3.connect(path)) as db:
                change = db.execute("UPDATE lease SET deadline=9 WHERE actor=1 AND deadline=10")
                if change.rowcount != 1:
                    raise RuntimeError("lease change missed")
                db.commit()
            return True

        resume.wait = wait_then_revoke
    worker(path, actor, key, payload, case, gate, resume)


def main():
    report = {}
    with tempfile.TemporaryDirectory() as root:
        for guarded in (False, True):
            variant = "guarded" if guarded else "baseline"
            report[variant] = {}
            for case, revoke, expected, stored in (
                ("before", False, "absent+written", "second"),
                ("after", False, "conflict", "first"),
                ("before", True, "rejected", None),
                ("after", True, "rejected", "first"),
            ):
                label = case + ("_revoked" if revoke else "_different")
                rows = [] if stored is None else [("audit", "delivery", 2, stored)]
                observed = []
                with patch.dict(race.__globals__, worker=revoke_before_recovery if revoke else worker):
                    for i in range(20):
                        path = Path(root) / f"{variant}-{label}-{i}.db"
                        result = race(path, "audit", "delivery", "first", "second", guarded, case)
                        with closing(sqlite3.connect(path)) as db:
                            actual = db.execute("SELECT * FROM delivery").fetchall()
                            deadline = db.execute("SELECT deadline FROM lease WHERE actor=1").fetchone()
                        if (result["statuses"] != sorted(["killed", expected])
                                or actual != rows or deadline != (9 if revoke else 10,)):
                            raise RuntimeError(variant, label, i, result, actual, deadline)
                        observed.append(actual)
                report[variant][label] = dict(checked=len(observed), statuses=result["statuses"],
                                               rows=observed[-1])
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
