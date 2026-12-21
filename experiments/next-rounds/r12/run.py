"""R12. Synthetic queue and two-page source, all in process."""
import json
import sys
from dataclasses import dataclass, replace


@dataclass(frozen=True)
class Assignment:
    project: str = "A"
    repo: int = 10
    issue: int = 42
    revision: int = 3
    generation: int = 2
    role: str = "review"


CURRENT = Assignment()
OLD = (6, {42: 2, 55: 1})
FULL = (7, {42: 3, 55: 1})
START = 1
EXPIRES = 10


def run(guarded, *, reply=CURRENT, end=9, allowed=True, second=None,
        lost=None, interrupted=False, source_revision=3):
    checkpoint = OLD
    rows = []
    attempts = 0
    reads = 0

    # Page 2 contains a previously known issue that must survive a failed scan.
    staged = {}
    for page in [{42: source_revision}, None if interrupted else {55: 1}]:
        if page is None:
            return "paused", rows, attempts, checkpoint, reads
        staged.update(page)
        if not guarded:
            checkpoint = (7, dict(staged))
    checkpoint = (7, staged)

    def authorized():
        return (reply == CURRENT and allowed and START <= end < EXPIRES
                and staged.get(reply.issue) == reply.revision)

    def write(value):
        nonlocal attempts
        attempts += 1
        if reply.issue != CURRENT.issue or START >= EXPIRES:
            return "rejected"
        if guarded:
            if not authorized():
                return "rejected"
            for key, stored in rows:
                if key == reply:
                    return "duplicate" if stored == value else "conflict"
        rows.append((reply, value))
        return "accepted"

    def recover():
        nonlocal reads
        if not authorized():
            return "rejected"
        reads += 1
        if lost == "unreadable":
            return "unknown"
        return "confirmed" if (reply, "first") in rows else "absent"

    if lost == "request":
        attempts += 1  # Sent, never reached the destination.
        status = "unknown"
    else:
        status = write("first")
    if lost:
        status = recover() if guarded else write("first")
    if second and status != "unknown":
        status = write(second)
    return status, rows, attempts, checkpoint, reads


# Each fixture specifies the expected status, exact accepted rows and attempts.
ONE = [(CURRENT, "first")]
CASES = {
    "valid": ({}, "accepted", ONE, 1),
    "foreign_project": (dict(reply=replace(CURRENT, project="B")), "rejected", [], 1),
    "foreign_repo": (dict(reply=replace(CURRENT, repo=11)), "rejected", [], 1),
    "wrong_role": (dict(reply=replace(CURRENT, role="build")), "rejected", [], 1),
    "stale_generation": (dict(reply=replace(CURRENT, generation=1)), "rejected", [], 1),
    "stale_revision": (dict(reply=replace(CURRENT, revision=1)), "rejected", [], 1),
    "revoked": (dict(allowed=False), "rejected", [], 1),
    "at_expiry": (dict(end=10), "rejected", [], 1),
    "after_expiry": (dict(end=11), "rejected", [], 1),
    "duplicate": (dict(second="first"), "duplicate", ONE, 2),
    "conflict": (dict(second="changed"), "conflict", ONE, 2),
    "page_2_missing": (dict(interrupted=True), "paused", [], 0),
    "lost_ack": (dict(lost="ack"), "confirmed", ONE, 1),
    "unknown": (dict(lost="unreadable"), "unknown", ONE, 1),
    "never_arrived": (dict(lost="request"), "absent", [], 1),
    "foreign_ack": (dict(reply=replace(CURRENT, project="B"), lost="ack"), "rejected", [], 1),
    "stale_unreadable": (dict(reply=replace(CURRENT, generation=1), lost="unreadable"),
                         "rejected", [], 1),
    "source_advanced": (dict(source_revision=4), "rejected", [], 1),
    "before_start": (dict(end=0), "rejected", [], 1),
    "unknown_repeat": (dict(lost="unreadable", second="first"), "unknown", ONE, 1),
}


def offline(event, args):
    if event == "open" or event.startswith(("socket.", "subprocess.", "os.")):
        raise RuntimeError(event)


def main():
    sys.addaudithook(offline)
    results = {}
    checkpoints = {"page_2_missing": OLD, "source_advanced": (7, {42: 4, 55: 1})}
    for name, (options, state, rows, attempts) in CASES.items():
        expected_reads = int(state in ("confirmed", "unknown", "absent"))
        expected = (state, rows, attempts, checkpoints.get(name, FULL), expected_reads)
        pair = []
        for guarded in (False, True):
            outcome = run(guarded, **options)
            status, records, count, (cursor, _), reads = outcome
            pair.append([outcome == expected, status, len(records), count, cursor, reads])
            if guarded and outcome != expected:
                raise RuntimeError(name, outcome)
        results[name] = pair
    baseline = sum(pair[0][0] for pair in results.values())
    if not results["valid"][0][0] or baseline == len(CASES):
        raise RuntimeError("baseline control failed")
    print(json.dumps({"order": ["baseline", "guarded"],
                      "fields": ["pass", "status", "rows", "attempts", "cursor", "reads"],
                      "passed": [baseline, len(results)], "cases": results}))


if __name__ == "__main__":
    main()
