"""Recount exact R37 rule coverage from the texts delivered to each worker."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
R37 = HERE.parent / "r37"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


rows = read(R37 / "mapping.json")
packets = {(row["project"], row["arm"]): row["id"] for row in rows}
if len(rows) != 50 or len(packets) != 50 or len(set(packets.values())) != 50:
    raise SystemExit("Expected 50 distinct R37 assignments and packet IDs")

covered = {arm: [] for arm in "BCDEF"}
for number in range(1, 11):
    project = f"{number:02}"
    case = read(R37 / "cases" / f"{project}.json")
    cards = {note["id"]: note["text"] for note in case["notes"]}
    if len(cards) != len(case["notes"]) or len(set(cards.values())) != len(cards):
        raise SystemExit(f"Duplicate card ID or text for {project}")
    required = sorted(cards[rule["card"]] for rule in case["rules"])
    if len(required) != 3 or len(set(required)) != 3:
        raise SystemExit(f"Expected three distinct rules for {project}")
    query = case["queries"][(number - 1) % 3]["text"]
    for arm in covered:
        packet_id = packets[project, arm]
        packet = read(R37 / "packets" / f"{packet_id}.json")
        if packet["title"] != case["title"] or packet["query"] != query:
            raise SystemExit(f"Wrong project or query for packet {packet_id}")
        if sorted(packet["notes"]) == required:
            covered[arm].append(project)

if read(HERE / "coverage.json") != covered:
    raise SystemExit(f"Incorrect coverage.json, expected {covered}")
print(json.dumps({arm: len(projects) for arm, projects in covered.items()}))
