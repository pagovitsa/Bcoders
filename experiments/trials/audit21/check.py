"""Recompute the manually transcribed R21 claims from the R20 brief."""
import hashlib
import json
from itertools import accumulate
from pathlib import Path

root = Path(__file__).resolve().parents[1]
files = ["r20/brief.md", "r21/pair1.json", "r21/pair2.json"]
files += [p.relative_to(root).as_posix() for p in sorted((root / "r21/directions").glob("*.json"))]
texts = {f: (root / f).read_text(encoding="utf-8") for f in files}
digest = hashlib.sha256(json.dumps(texts, sort_keys=True).encode()).hexdigest()
assert digest == "5a4448e385d664a5ebe503a5cead304221593d01e058b3bbc4f9fa181d43e077", (
    "Inputs changed. Review the manual claim and action mapping before rerunning."
)


def allocation(x, capacity):
    count = next(n for n in range(1, x + 1) if n * capacity >= x)
    each, remainder = divmod(x, count)
    return (each + 1,) * remainder + (each,) * (count - remainder)


def calculate(project, x, y, z):
    assert z in (0, 1)
    if project == "shelf":
        assert 40 <= x <= 600 and 5 <= y <= 120
        length = x * (10 - z)
        books, left = divmod(length, y)
        growth = next(((a, *divmod(a * (10 - z), y)) for a in range(x + 1, 601)
                       if a * (10 - z) >= (books + 1) * y), None)
        return dict(base=(books, left), marks=(books * y, length), grow=growth,
                    center=(left // 2, left - left // 2, 10 * x - length))

    max_x, max_y = (900, 80) if project == "kiln" else (240, 24)
    assert (1 if project == "kiln" else 3) <= x <= max_x and 2 <= y <= max_y
    c = y - z
    sizes = allocation(x, c)
    n = len(sizes)
    new_y = next((b for b in range(y + 1, max_y + 1) if (b - z) * (n - 1) >= x), None)
    after = allocation(x, new_y - z) if new_y else ()
    if project == "kiln":
        target = min(n * c, max_x)
        return dict(base=(n, n * c - x), c=c, load=sizes, fill=(target, n, n * c - target),
                    fewer=(new_y, len(after), len(after) * (new_y - z) - x) if new_y else None)

    ranges = tuple((end - size + 1, end) for end, size in zip(accumulate(sizes), sizes))
    equal = next(total for total in range(x, n * c + 1) if total % n == 0)
    return dict(base=(n, x % n), c=c, sizes=sizes, roll=ranges, equal=equal,
                invite=(equal - x, allocation(equal, c)) if equal <= max_x else None,
                room=min(n * c, max_x) - x, fewer=(new_y, after) if new_y else None)


# Round, side and z. A claim can cover only part of the computed state.
call37 = ((1, 8), (9, 16), (17, 23), (24, 30), (31, 37))
examples = {
    "shelf": {
        "1X0": (237, 32, dict(base=(74, 2), marks=(2368, 2370))),
        "1X1": (81, 30, dict(base=(24, 9), marks=(720, 729))),
        "1Y0": (237, 32, dict(base=(74, 2), grow=(240, 75, 0))),
        "1Y1": (101, 7, dict(base=(129, 6), grow=(102, 131, 1))),
        "2X0": (237, 32, dict(base=(74, 2), grow=(240, 75, 0))),
        "2X1": (130, 40, dict(base=(29, 10), grow=(134, 30, 6))),
        "2Y0": (237, 32, dict(base=(74, 2), center=(1, 1, 0))),
        "2Y1": (121, 40, dict(base=(27, 9), center=(4, 5, 121))),
    },
    "kiln": {
        "1X0": (73, 24, dict(base=(4, 23), load=(19, 18, 18, 18))),
        "1X1": (53, 12, dict(c=11, base=(5, 2), load=(11, 11, 11, 10, 10))),
        "1Y0": (73, 24, dict(base=(4, 23), fill=(96, 4, 0))),
        "1Y1": (899, 25, dict(base=(38, 13), fill=(900, 38, 12))),
        "2X0": (73, 24, dict(base=(4, 23), fewer=(25, 3, 2))),
        "2X1": (101, 21, dict(base=(6, 19), fewer=(22, 5, 4))),
        "2Y0": (73, 24, dict(base=(4, 23), load=(19, 18, 18, 18))),
        "2Y1": (41, 12, dict(base=(4, 3), load=(11, 10, 10, 10))),
    },
    "choir": {
        "1X0": (37, 8, dict(base=(5, 2), roll=call37)),
        "1X1": (20, 6, dict(c=5, base=(4, 0), roll=((1, 5), (6, 10), (11, 15), (16, 20)))),
        "1Y0": (37, 8, dict(sizes=(8, 8, 7, 7, 7), fewer=(10, (10, 9, 9, 9)))),
        "1Y1": (30, 8, dict(sizes=(6,) * 5, fewer=(9, (8, 8, 7, 7)))),
        "2X0": (37, 8, dict(sizes=(8, 8, 7, 7, 7), invite=(3, (8,) * 5))),
        "2X1": (50, 10, dict(sizes=(9, 9, 8, 8, 8, 8), invite=(4, (9,) * 6))),
        "2Y0": (37, 8, dict(base=(5, 2), roll=call37)),
        "2Y1": (26, 7, dict(base=(5, 1), roll=((1, 6), (7, 11), (12, 16), (17, 21), (22, 26)))),
    },
}

# Additional claims in the directors' texts and probes for the ambiguous wording.
extra = {
    "mark80": ("shelf", 80, 30, 1, dict(marks=(720, 720))),
    "short133": ("shelf", 133, 40, 1, dict(base=(29, 37))),
    "grow125": ("shelf", 121, 40, 1, dict(grow=(125, 28, 5))),
    "equal55": ("kiln", 55, 12, 1, dict(load=(11,) * 5)),
    "single900": ("kiln", 900, 2, 1, dict(base=(900, 0), load=(1,) * 900)),
    "single20": ("choir", 20, 2, 1, dict(base=(20, 0), sizes=(1,) * 20)),
    "single240": ("choir", 240, 2, 1, dict(base=(240, 0), sizes=(1,) * 240)),
    "over239": ("choir", 239, 7, 0, dict(equal=245, invite=None)),
    "unequal9": ("choir", 9, 8, 0, dict(sizes=(5, 4), invite=(1, (5, 5)), room=7)),
    "equal10": ("choir", 10, 8, 0, dict(sizes=(5, 5), invite=(0, (5, 5)), room=6)),
}

# Manual evidence references in project order. A reference does not imply the
# director repeated every detail of that example.
references = {
    "A1": ("1X1 mark80", "1X0 1X1 equal55", "1X0 1X1 single20"),
    "A2": ("2Y1", "2Y0 2Y1", "2Y1 single240"),
    "G1": ("1Y1", "1Y1", "1Y1"),
    "G2": ("2X1 short133", "2X0", "2X0 over239"),
    "E1": ("1Y0 1Y1", "1X0 1X1", "1X0 single240"),
    "E2": ("2X0", "2Y0 single900", "2Y0 single240"),
    "ST1": ("1Y1", "1X0 1X1", "1X0 single240"),
    "ST2": ("2X0", "2Y0 single900", "2Y0 single240"),
    "Z1": ("1X0 1Y0", "1X0 1Y1", "1X0 1Y0"),
    "Z2": ("2Y1 grow125", "2Y0 2X0", "2Y0 2X0"),
}
actions = {"1X": ("marks", "load", "roll"), "1Y": ("grow", "fill", "fewer"),
           "2X": ("grow", "fewer", "invite"), "2Y": ("center", "load", "roll")}


def matches(values, claims):
    return all(values[key] == expected for key, expected in claims.items())


pairs, verified, decisions = [], [], []
inputs = set()
for round_id in "12":
    proposals = json.loads(texts[f"r21/pair{round_id}.json"])
    for i, (project, cases) in enumerate(examples.items()):
        pair = {"round": round_id, "project": project}
        for side in "XY":
            label = round_id + side
            action = actions[label][i]
            words = len(proposals[side][project].split())
            assert 0 < words <= 110
            pair[side] = {"action": action, "words": words}
            for z in (0, 1):
                ref = label + str(z)
                x, y, claims = cases[ref]
                values = calculate(project, x, y, z)
                assert action in claims and matches(values, claims), (project, ref, values, claims)
                verified.append([project, ref, x, y, z, claims])
                inputs.add((project, x, y, z))
        assert pair["X"]["action"] != pair["Y"]["action"]
        pairs.append(pair)

for ref, (project, x, y, z, claims) in extra.items():
    assert matches(calculate(project, x, y, z), claims), ref
for director, refs in references.items():
    briefs = json.loads(texts[f"r21/directions/{director}.json"])
    for i, (project, evidence) in enumerate(zip(examples, refs, strict=True)):
        pick = briefs[project]["pick"]
        words = len(briefs[project]["brief"].split())
        assert 0 < words <= 90
        selected = [actions[director[-1] + side][i] for side in pick]
        for ref in evidence.split():
            if ref in extra:
                assert extra[ref][0] == project
            else:
                assert ref in examples[project] and ref[0] == director[-1] and ref[1] in pick
        decisions.append([director, project, pick, words, selected, evidence.split()])

# Reject a wrong gain, a feasible but nonminimal length and a duplicated singer.
controls = {
    "wrong_count": not matches(calculate("shelf", 101, 7, 1), dict(grow=(102, 130, 1))),
    "nonminimal": not matches(calculate("shelf", 237, 32, 0), dict(grow=(241, 75, 10))),
    "overlap": not matches(calculate("choir", 37, 8, 0), dict(roll=call37[:-1] + ((30, 37),))),
}
assert all(controls.values())
report = dict(source_sha256=digest, distinct_pairs=len(pairs), verified_examples=len(verified),
              distinct_inputs=len(inputs), numeric_decisions=len(decisions), rejected=controls,
              pairs=pairs, examples=verified, probes=list(extra), decisions=decisions)
print(json.dumps(report, indent=2))
