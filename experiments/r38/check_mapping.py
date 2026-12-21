"""Verify R38.2 against the registry, R37 declarations and R38.1 inventory."""
import json
from pathlib import Path


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def by_id(path):
    rows = read(path)
    if len(rows) != 51 or any(type(row["id"]) is not int for row in rows):
        raise SystemExit(f"{path}: expected 51 integer IDs")
    index = {row["id"]: row for row in rows}
    if set(index) != set(range(1, 52)):
        raise SystemExit(f"{path}: missing, duplicate or invalid ID")
    return index


registry = by_id("office/registry.json")
mapping = by_id("experiments/r38/mapping.json")
inventory = read("experiments/r38/inventory.json")
# Frozen R37 Bcoders-Roles.csv declarations, separate from candidate names.
declared = {27: ["nextjs-best-practices"], 38: ["playwright-best-practices"]}

for number, role in registry.items():
    row = mapping[number]
    reviewer = row["reviewer"]
    if type(reviewer) is not int or reviewer not in registry or reviewer == number:
        raise SystemExit(f"Invalid reviewer for role {number}")
    names = [s.strip().lstrip("★+ ") for s in role["candidate"].split(",")]
    expected = {
        "role": role["role"],
        "reviewer": role["reviewer"],
        "candidates": names,
        "declared": declared.get(number, []),
        "matches": {name: [f["sha256"] for f in inventory if f["name"] == name]
                    for name in names},
    }
    for field, value in expected.items():
        if row.get(field) != value:
            raise SystemExit(f"Role {number}: incorrect {field}")

print("Verified 51 role mappings")
