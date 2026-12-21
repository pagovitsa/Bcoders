"""Ανεξάρτητος υπολογισμός του R26. Η αρχική υλοποίηση ελέγχεται μόνο ως στόχος."""
import json
from collections import Counter
from itertools import product
from pathlib import Path
from runpy import run_path

root = Path(__file__).resolve().parents[1] / "r26"
domains = {"pages": (range(1, 421), range(4, 49)), "fabric": (range(5, 321), range(8, 171))}
codes = "M1 M2 M3 M4 T1 T2 T3 T4 T5 T6 T7 T8".split()


def pages(x, y, z):
    head = 2 if z else 0
    step = y - head
    n = len(range(0, x, step))
    # Δοκιμή κάθε χωρητικότητας με τη σειρά, ακόμη και εκτός ορίου για την T1.
    cap = next((k for k in range(y + 1, x + head + 1) if (k - head) * (n - 1) >= x), None)
    tip = cap if cap in range(4, 49) else None
    exact = n * step == x
    main = [n - int(not exact), len(range(0, x, y)), n + int(exact), len(range(0, x, y - int(z)))]
    advice = [
        cap, tip - head if tip else None,
        tip - int((tip - head) * (n - 1) > x) if tip else None,
        tip if tip != 48 else None, y + 1 if tip else None,
        tip if n > 1 else y, tip if n != 2 else None,
        y + 1 if x <= step and y != 48 else tip,
    ]
    return (n, tip), main, advice


def fabric(x, y, z):
    width = y + (3 if z else 0)
    mm = x * 10
    n = len(range(width, mm + 1, width))
    # Ξεκινάμε από το μικρότερο νόμιμο ρολό που διατηρεί την παραγωγή.
    tip = x - next(cm for cm in range(5, x + 1) if 10 * cm >= n * width)
    rest = mm - n * width
    whole, fraction = divmod(rest, 10)
    main = [len(range(y, mm + 1, y)), n + (rest > 0), n + (rest >= y), n or 1]
    advice = [
        whole, min(x - 5, whole + bool(fraction)), min(x - 5, rest),
        tip if n else 0, tip - int(tip > 0 and not fraction),
        min(x - 5, (rest + n * (width - y)) // 10),
        min(x - 5, whole + (fraction >= 5)), tip if tip != 1 else 0,
    ]
    return (n, tip), main, advice


def hits(expected, main, advice):
    targets = [expected[0]] * 4 + [expected[1]] * 8
    return [k for k, v, t in zip(codes, main + advice, targets, strict=True) if v != t]


def profile(kind, reference, original):
    patterns = Counter()
    for row in product(*domains[kind], (False, True)):
        values = reference(*row)
        assert values == original(*row), (kind, row, values)
        patterns[frozenset(hits(*values))] += 1
    support = {k: sum(v for s, v in patterns.items() if k in s) for k in codes}
    assert len(set(support.values())) == 12 and min(support.values()) > 0
    implies = {k: [j for j in codes if j != k and all(j in s for s in patterns if k in s)]
               for k in codes}
    # Οι επαναλήψεις ίδιου συνόλου δεν αυξάνουν την κάλυψη.
    possible = {frozenset()}
    maxima = []
    for _ in range(4):
        possible = {a | b for a in possible for b in patterns}
        maxima.append(max(map(len, possible)))
    return dict(inputs=sum(patterns.values()), patterns=len(patterns), support=support,
                implies={k: v for k, v in implies.items() if v}, max_hits_1_to_4=maxima)


def valid(kind, rows):
    xs, ys = domains[kind]
    return (type(rows) is list and len(rows) == 4
            and all(type(r) is list and len(r) == 3 and type(r[0]) is type(r[1]) is int
                    and type(r[2]) is bool and r[0] in xs and r[1] in ys for r in rows)
            and len(set(map(tuple, rows))) == 4)


def portfolio(kind, reference, name):
    rows = json.loads((root / "entries" / f"{kind}-{name}.json").read_text())
    assert valid(kind, rows), (kind, name)
    traces = []
    for row in rows:
        values = reference(*row)
        traces.append(dict(input=row, expected=list(values[0]), hit=hits(*values)))
    ids = sorted({k for t in traces for k in t["hit"]})
    return dict(total=len(ids), main=len(set(ids) & set(codes[:4])), ids=ids, traces=traces)


def passes(total_delta, main_delta):
    return total_delta > 0 and main_delta >= 0


def audit(kind, reference, original):
    stage, summary, counts = {}, {}, {}
    for role in ("general", "special"):
        runs = [portfolio(kind, reference, role + str(i)) for i in (1, 2)]
        c = Counter(k for run in runs for k in run["ids"])
        counts[role] = c
        main = sum(c[k] for k in codes[:4])
        stage[role] = dict(runs=runs, union=sorted(c), total=c.total(), main=main)
        summary[role] = dict(total=c.total(), main=main, tip=c.total() - main, union=len(c))
    summary["new_special"] = sorted(counts["special"].keys() - counts["general"].keys())
    diff = {k: counts["special"][k] - counts["general"][k] for k in codes}
    total, main = sum(diff.values()), sum(diff[k] for k in codes[:4])
    stage["pass"] = summary["pass"] = passes(total, main)
    summary["pass_without"] = [
        k for k in codes if passes(total - diff[k], main - (diff[k] if k in codes[:4] else 0))
    ]
    summary["delta_by_fault"] = diff
    summary["domain"] = profile(kind, reference, original)
    return stage, summary


def check():
    rows = [[x, 4, False] for x in range(1, 5)]
    assert valid("pages", rows)
    for invalid in [rows[0], [True, 4, False], [4, 4, 0], [421, 4, True], [4, 3, True]]:
        assert not valid("pages", rows[:3] + [invalid])
    assert not hits((1, None), [1] * 4, [None] * 8)
    assert not passes(0, 0) and not passes(1, -1) and passes(1, 0)
    original = run_path(str(root / "score.py"))
    first, a = audit("pages", pages, original["pages"])
    decision = dict(pages=first, decision="pilot" if first["pass"] else "hold")
    assert decision == json.loads((root / "decision.json").read_text())
    second, b = audit("fabric", fabric, original["fabric"])
    retain = first["pass"] and second["pass"]
    assert dict(decision, fabric=second, retain=retain) == json.loads((root / "results.json").read_text())
    assert decision["decision"] == "hold" and not retain
    print(json.dumps(dict(pages=a, fabric=b, decision=decision["decision"], retain=retain), indent=2))


if __name__ == "__main__":
    check()
