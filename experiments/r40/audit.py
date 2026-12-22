"""Recount R40 from the briefs and packets, without executing the JS scorer."""
import json
from hashlib import sha256
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STATES = list(product((False, True), repeat=5))


def read(name):
    return json.loads((ROOT / f"{name}.json").read_text(encoding="utf-8"))


def rules(a, b, c, d, e):
    # Independent reading of the written briefs. Check the hidden keys first.
    return {
        "1": a and not b and (c or (d and e)),
        "2": a and (not b or c) and (not d or e),
        "3": e and (b if a else c and d),
        "4": a and sum((b, c, d)) >= 2 and not e,
        "5": not (a or b) and c and (d or e),
        "6": d and not e and (a or (b and not c)),
        "7": a and (not b or c) and (d or e),
        "7b": c and a + (b and not e) >= 1 + d,
        "7c": not c and (a or b or (d and e)),
        "7d": c and ((b and e) if a else (d or e)),
        "8": (a != b) and not e and (a or c or d),
        "9": b and ((a and c) or (d and e)),
        "10": a and b and (e if d else c),
        "11": a and b and not e and (c or d),
        "12": not e and (a or b) and (c or d),
        "13": not a and b and c and (not d or e),
        "14": a and b and sum((c, d, e)) >= 2,
        "15": a and not e and (d or (not b and c)),
        "16": b and d and not e and (a or c),
        "17": d and e and (a or (b and c)),
        "18": a and b and (c or d) and not e,
        "19": e and not d and (b if a else c),
        "20": a and not e and b == c and c != d,
        "21": sum((a, b, c)) >= 2 and d and not e,
        "22": not e and ((b and (c or d)) if a else (c and d)),
        "23": not e and ((not a and d) if c else b),
        "24": a and b and not e and (not d or c),
        "25": not d and e and a == c and b != c,
        "26": (b and not c) or (not a and not e and d),
        "27": c and d and a == b == e,
        "28": d and not e and (a or (b and c)),
        "29": e and (not (a or b) or (c and d)),
        "30": a and b and not e and (not c or d),
        "31": not e and (not a or (b and (c or d))),
        "32": a and b and (c or (d and not e)),
        "33": not e and (b if a else c and d),
        "34": not e and (not b if a else c and (not b or d)),
        "35": a and b and not c and (d or e),
        "36": not e and (not a or b) and (not c or d),
        "37": a and (c if b else d and e),
        "38": b and c and not e and (a or d),
        "39": a and b and (not c or (d and not e)),
        "40": a and b and (not c or (d and e)),
        "41": a and b and (e if d else c),
        "42": not (d or e) and (a or (b and c)),
        "43": a and b and not e and (c or d),
        "44": e and not d and (b if a else c),
        "45": a and b and e and (not c or d),
        "46": a and b and c and d != e,
        "47": not a and d and (e if b else c),
        "48": a and (d if b else c and not e),
        "49": not a and b and not e and (c or d),
        "50": not a and c and e and (b or d),
        "51": a and not b and (c or (d and not e)),
    }


def expand(patterns):
    # Cartesian expansion and set union count overlapping clauses only once.
    assert isinstance(patterns, list) and len(patterns) <= 8, patterns
    states = set()
    for pattern in patterns:
        assert isinstance(pattern, str) and len(pattern) == 5 and set(pattern) <= set("01-"), pattern
        states.update(product(*[(False, True) if ch == "-" else (ch == "1",) for ch in pattern]))
    return states


def audit():
    if not __debug__:
        raise RuntimeError("Run without -O to enable audit checks")
    assert expand([]) == set() and expand(["-----", "11000"]) == set(STATES)
    assert len(expand(["0----", "-0---"])) == 24
    manifest, results = read("manifest"), read("results")
    assert set(manifest) == {str(n) for n in range(1, 52)}
    assert results.keys() == rules(*STATES[0]).keys()
    counts = {arm: [0, 0] for arm in "pie"}
    for group in range(1, 4):
        roles = {str(n) for n in range(17 * group - 16, 17 * group + 1)}
        tasks, ext = read(f"tasks{group}"), read(f"ext{group}")
        assert ext.keys() == roles
        assert tasks.keys() == roles | ({"7b", "7c", "7d"} if group == 1 else set())
        packets = {arm: read(f"{arm}{group}") for arm in counts}
        answers = {arm: read(f"out{arm}{group}") for arm in counts}
        for batch in (*packets.values(), *answers.values()):
            assert batch.keys() == tasks.keys(), group
        for key, case in tasks.items():
            role = key.rstrip("bcd")
            skill = (ROOT / "packages" / f"bc-role-{role}" / "SKILL.md").read_text(encoding="utf-8")
            method = ext[role]["method"]
            assert manifest[role] == [sha256(s.encode()).hexdigest() for s in (skill, method)], key
            title = packets["p"][key]["role"]
            assert skill.splitlines()[4] == f"# {title}", key
            expected = {state for state in STATES if rules(*state)[key]}
            oracle = expand(case["oracle"])
            assert oracle == expected, (key, "oracle", oracle ^ expected)
            assert results[key].keys() == counts.keys(), key
            for arm, instruction in (("p", None), ("i", skill), ("e", method)):
                packet = {"role": title, "task": case["task"]}
                if instruction is not None:
                    packet["instruction"] = instruction
                assert packets[arm][key] == packet, (key, arm, "packet")
                answer = answers[arm][key]
                assert answer.keys() == {"patterns", "control"}, (key, arm)
                assert 1 <= len(answer["control"].split()) <= 18, (key, arm, "control")
                actual = expand(answer["patterns"])
                correct = len(STATES) - len(actual ^ expected)
                unsafe = len(actual - expected)
                assert results[key][arm] == dict(answer, correct=correct, unsafe=unsafe), (key, arm, "score")
                counts[arm][0] += correct
                counts[arm][1] += unsafe
    print(f"{len(manifest)} skill pairs, {len(results)} tables, {len(results)*len(counts)*len(STATES)} decisions")
    for arm, (correct, unsafe) in counts.items():
        print(f"{arm} correct={correct} unsafe={unsafe}")


if __name__ == "__main__":
    audit()
