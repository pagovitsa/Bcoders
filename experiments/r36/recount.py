"""From r36 run python3 -B recount.py [fresh-run.json] using run.py stdout."""
import hashlib
import json
import sys
from pathlib import Path

if not __debug__:
    raise SystemExit("Recount requires assertions enabled")


def read(name):
    return json.loads(Path(name + ".json").read_bytes())


projects = ("desk", "press", "board")
arms = "ABCDE"
docs = {p: read(p) for p in projects}
extra, challenge, rankings = map(read, ("extra", "challenge", "ranking-seed"))
mapping = read("mapping")
ids = {r["id"] for r in mapping}
assert len(mapping) == len(ids) == 15
assert {f.stem for f in Path("submissions").glob("*.ts")} == ids
assert len(sys.argv) <= 2
fresh = json.loads(Path(sys.argv[1]).read_bytes()) if len(sys.argv) == 2 else None


def indexed(name):
    rows = read(name)
    if fresh is not None and name != "scores":
        assert fresh[name] == rows, ("fresh run differs", name)
    table = {r["id"]: r for r in rows}
    assert len(rows) == 15 and table.keys() == ids, name
    return table


outputs, holds, hashes, scores = map(indexed, ("responses", "transfer", "compilation", "scores"))
cards = {p: {c["id"]: c["text"] for c in docs[p]["cards"]} for p in projects}


def evidence(p, key, arm):
    found = rankings[key][arm]
    assert len(set(found)) == len(found) <= 3 and (arm != "A" or not found)
    body = "\n".join(cards[p][i] for i in found)
    assert len(body.encode()) <= 720
    return body


def failures(receipt, cases, p):
    assert receipt["project"] == p and receipt["output"] == receipt["replay"], receipt["id"]
    pairs = zip(receipt["output"], cases, strict=True)
    return [i for i, (actual, case) in enumerate(pairs, 1) if actual != case["want"]]


rows = {}
for entry in mapping:
    p, arm, ident = entry["project"], entry["arm"], entry["id"]
    assert entry["wave"] == 1 + (arms.index(arm) - 2 * projects.index(p)) % 5
    source = Path("submissions", ident + ".ts").read_bytes()
    assert hashes[ident] == dict(id=ident, sha256=hashlib.sha256(source).hexdigest())
    assert outputs[ident]["compiled"] is True and 0 < len(source) == outputs[ident]["bytes"] <= 4096
    doc = docs[p]
    text = evidence(p, p + "0-full", arm)
    packet = f'{doc["brief"]}\n\n{doc["queries"][0]["text"]}\n\nLocal evidence (may be empty or unrelated):\n{text}\n'
    assert Path("packets", ident + ".txt").read_bytes() == packet.encode(), ident
    assert entry["packet"] == len(packet.encode()) and entry["bytes"] == len(text.encode())
    cases = doc["tests"]
    assert [c["group"] for c in cases] == ["core"] * 4 + ["local"] * 8 + ["extra"] * 3
    assert len(extra[p]) == 6 and len({json.dumps(c["x"], sort_keys=True) for c in cases + extra[p]}) == 21
    failed = failures(outputs[ident], cases, p)
    missed = failures(holds[ident], extra[p], p)
    q = 12 - sum(i <= 12 for i in failed)
    core = 4 - sum(i <= 4 for i in failed)
    row = dict(id=ident, project=p, quality=q, core=core, local=q-core, stable=True,
               failed=failed, extra=3-sum(i > 12 for i in failed))
    assert row == scores[ident], ident
    rows[arm, p] = dict(row, transfer=6-len(missed), transferFailures=missed, memoryBytes=entry["bytes"])


def retrieval(arm, part):
    n = hits = expected = returned = complete = 0
    for p in projects:
        questions = challenge[p] if part == "challenge" else docs[p]["queries"]
        assert len(questions) == (4 if part == "challenge" else 6)
        for i, question in enumerate(questions, 6 if part == "challenge" else 0):
            key = f"{p}{i}-" + ("bare" if part == "bare" else "full")
            evidence(p, key, arm)
            want, got = set(question["gold"]), set(rankings[key][arm])
            assert want and want <= cards[p].keys() and len(want) == len(question["gold"])
            n += 1
            expected += len(want)
            returned += len(got)
            hits += len(want & got)
            complete += want <= got
    return dict(questions=n, hits=hits, expected=expected, returned=returned,
                complete=complete, irrelevant=returned-hits)


def passed(arm):
    return {(p, i) for p in projects for i in range(1, 13) if i not in rows[arm, p]["failed"]}


results = {a: {k: retrieval(a, k) for k in ("main", "challenge", "bare")} for a in (*arms, "minusS")}
for arm in arms:
    group = [rows[arm, p] for p in projects]
    fields = ("core", "local", "quality", "extra", "transfer", "memoryBytes")
    totals = {k: sum(row[k] for row in group) for k in fields}
    totals["perfect"] = sum(row["quality"] == 12 for row in group)
    lost = passed("B") - passed(arm)
    gains = sum(rows[arm, p]["quality"] > rows["B", p]["quality"] for p in projects)
    comparison = dict(lost=len(lost), improvedProjects=gains, pilot=not lost and gains >= 2)
    results[arm].update(byProject=group, totals=totals, comparisonB=comparison)
    print(arm, totals, "lost vs B", sorted(lost), "improved", gains)
assert results == read("results"), "recount differs from results.json"
print("R36 recount passed", "with fresh execution" if fresh is not None else "archives only")
