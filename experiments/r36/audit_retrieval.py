"""Recount frozen retrieval and verify the actual worker packets, from experiments/r36."""
import json
from collections import Counter
from pathlib import Path

if not __debug__:
    raise SystemExit("Run without -O so audit assertions are active")


def read(name):
    return json.loads(Path(name + ".json").read_bytes())


projects = ("desk", "press", "board")
arms = (*"ABCDE", "minusS")
groups = ("main", "challenge", "bare")
ranking, results, challenge = map(read, ("ranking-seed", "results", "challenge"))
assert results.keys() == set(arms) and len(ranking) == 48
counts = {(g, a): Counter() for g in groups for a in arms}
changes = {g: [] for g in groups}
mapping = read("mapping")
assert len(mapping) == len({r["id"] for r in mapping}) == 15
assert {p.name for p in Path("packets").glob("*.txt")} == {r["id"] + ".txt" for r in mapping}

for j, project in enumerate(projects):
    doc = read(project)
    cards = {c["id"]: c["text"] for c in doc["cards"]}
    assert len(cards) == len(doc["cards"]) == 12
    assert len(doc["queries"]) == 6 and len(challenge[project]) == 4
    assert {(bool(q["topic"]), bool(q["symbol"])) for q in challenge[project]} == {
        (True, True), (False, True), (True, False), (False, False)}
    for i, q in enumerate(doc["queries"] + challenge[project]):
        gold = set(q["gold"])
        assert 1 <= len(gold) == len(q["gold"]) <= 3 and gold <= cards.keys()
        for g in (("main", "bare") if i < 6 else ("challenge",)):
            key = f"{project}{i}-" + ("bare" if g == "bare" else "full")
            row = ranking[key]
            assert row.keys() == set(arms) and row["A"] == [], key
            assert row["B"] == ranking[f"{project}{i}-full"]["B"], key
            if g == "bare" or not q["topic"]:
                assert row["C"] == row["B"] and row["minusS"] == row["D"], key
            if g == "bare" or not q["symbol"]:
                assert row["D"] == row["B"] and row["minusS"] == row["C"], key
            for arm, ids in row.items():
                assert isinstance(ids, list) and len(ids) == len(set(ids)) <= 3, (key, arm)
                assert set(ids) <= cards.keys(), (key, arm)
                assert len(b"\n".join(cards[k].encode() for k in ids)) <= 720, (key, arm)
                hits = sum(k in gold for k in ids)
                counts[g, arm].update(questions=1, expected=len(gold), hits=hits,
                                      returned=len(ids), irrelevant=len(ids) - hits,
                                      complete=int(hits == len(gold)))
            for k in sorted(gold):
                if (k in row["E"]) != (k in row["minusS"]):
                    changes[g].append((key, "+" if k in row["E"] else "-", k))

    workers = [r for r in mapping if r["project"] == project]
    assert sorted(r["wave"] for r in workers) == [1, 2, 3, 4, 5]
    for r in workers:
        arm = "ABCDE"[(r["wave"] - 1 + 2 * j) % 5]
        assert r["arm"] == arm
        evidence = "\n".join(cards[k] for k in ranking[project + "0-full"][arm])
        packet = "\n\n".join([doc["brief"], doc["queries"][0]["text"],
                               "Local evidence (may be empty or unrelated):\n" + evidence]) + "\n"
        assert Path("packets", r["id"] + ".txt").read_bytes() == packet.encode(), r["id"]
        assert r["packet"] == len(packet.encode()) and r["bytes"] == len(evidence.encode())
        record, = (v for v in results[arm]["byProject"] if v["project"] == project)
        assert (record["id"], record["memoryBytes"]) == (r["id"], r["bytes"])

for g in groups:
    for a in arms:
        assert dict(counts[g, a]) == results[a][g], (g, a, counts[g, a])
    delta = counts[g, "E"]["hits"] - counts[g, "minusS"]["hits"]
    print(g, "hits", {a: counts[g, a]["hits"] for a in arms}, "LSA delta", delta, changes[g])
print("Verified 48 requests x 6 arms and 15 byte-exact packets")
