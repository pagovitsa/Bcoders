"""Reconcile R38.8 holds with the frozen R38.5 paired results independently."""

import json
from pathlib import Path


def unique_keys(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("Duplicate JSON key")
    return obj


def read(name):
    return json.loads(Path(__file__).with_name(name).read_bytes(), object_pairs_hook=unique_keys)


def check(results, holds):
    files = {1, 4, 5, 11, 13, 50}
    roles = set(range(1, 52))
    seen = set()
    for row in results["roles"]:
        role = row["id"]
        if type(role) is not int or role not in roles or role in seen:
            raise ValueError(f"Unknown or duplicate role {role!r}")
        seen.add(role)
        if row["kind"] != ("file" if role in files else "guide"):
            raise ValueError(f"Unexpected source for role {role}")
        if row["base"] is not True or row["with"] is not True:
            raise ValueError(f"Expected a correct tie for role {role}")
    if seen != roles:
        raise ValueError(f"Missing roles {sorted(roles - seen)}")
    for kind, count in (("file", 6), ("guide", 45), ("all", 51)):
        summary = results["summary"][kind]
        if (summary["count"], summary["base"], summary["withSkill"],
                summary["gains"], summary["losses"]) != (count, count, count, [], []):
            raise ValueError(f"Inconsistent summary for {kind}")
    if holds != {str(role): "hold" for role in roles}:
        raise ValueError("Expected exactly one hold per role from 1 to 51")


if __name__ == "__main__":
    check(read("results.json"), read("holds.json"))
    print("Verified 51 holds, 6 files, 45 guides, 0 gains")
