"""Recount the R41 blind export without importing its generator or scorer."""
from base64 import b64decode
from hashlib import sha256
from itertools import product
import json
from pathlib import Path

root = Path(__file__).resolve().parent
arms, cases = "ABCD", "abc"


def unique(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("duplicate JSON key")
    return obj


def read(name):
    return json.loads((root / name).read_text(encoding="utf-8"), object_pairs_hook=unique)


def require(ok, label):
    if not ok:
        raise ValueError(label)


# Fixed assignments for these three briefs, independent of prepare.py's router.
internal = [(root / f"../r40/packages/bc-role-{i}/SKILL.md").read_text(encoding="utf-8")
            for i in (27, 19)]
ext = read("../r40/ext1.json")
journey, states = (ext[i]["method"] for i in ("15", "16"))
keyboard = read("../r40/ext3.json")["40"]["method"]
guidance = {"A": [""] * 3, "B": ["".join(internal)] * 3,
            "C": [journey + keyboard] * 3,
            "D": [journey + states, internal[0] + keyboard, ""]}
for arm in arms:
    expected = {c: {"brief": (root / f"{c}.md").read_text(encoding="utf-8"), "guidance": g}
                for c, g in zip(cases, guidance[arm])}
    require(read(f"{arm}-input.json") == expected, f"{arm} input packet")

records, order = read("records.json"), read("order.json")
keys = {"".join(parts) for parts in product(arms, "123", cases)}
require(set(records) == set(order.values()) == keys and len(order) == 36, "record coverage")
hashes = {}
for case in cases:
    packet = read(f"blind-{case}.json")
    require(set(packet) == {f"{case}{n}" for n in range(1, 13)}, f"{case} aliases")
    for alias, text in packet.items():
        key = order[alias]
        source = (root / f"{key}.js").read_text(encoding="utf-8")
        require(key.endswith(case) and source == text, f"{alias} source")
        code = source.rstrip("\n")
        hashes[key] = sha256(code.encode("utf-8")).hexdigest()
        row = records[key]
        require(type(row["chars"]) is int and row["chars"] == len(code), f"{key} chars")
        if (root / "runs").exists():
            raw = read(f"runs/{key}.json")
            image = b64decode(raw.pop("image"), validate=True)
            require(raw == row and image == (root / f"{alias}.jpg").read_bytes(), f"{alias} run")
        for width in ("320", "1280"):
            result = row[width]
            require(isinstance(result["errors"], list), f"{key} {width} errors")
            for field, size in (("tests", 8), ("ui", 4)):
                flags = result[field]
                require(isinstance(flags, list) and len(flags) == size and
                        all(type(x) is bool for x in flags), f"{key} {width} {field}")

print("packets OK, records", len(records), "distinct SHA256", len(set(hashes.values())),
      "raw runs checked", (root / "runs").exists())
for arm in arms:
    ids = sorted(k for k in records if k.startswith(arm))
    chars = [records[k]["chars"] for k in ids]
    pages = [records[k][w] for k in ids for w in ("320", "1280")]
    print(arm, "distinct", len({hashes[k] for k in ids}), "chars min/max/sum",
          min(chars), max(chars), sum(chars), "over 1700", [k for k in ids if records[k]["chars"] > 1700],
          "page errors", sum(len(p["errors"]) for p in pages))
    for field in ("tests", "ui"):
        flags = [x for page in pages for x in page[field]]
        failed = [k for k in ids if any(False in records[k][w][field] for w in ("320", "1280"))]
        print(arm, field, f"{flags.count(True)}/{len(flags)}", "passed both widths",
              f"{len(ids)-len(failed)}/{len(ids)}", "failed", failed)
