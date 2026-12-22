"""Recalculate the archived D043 observations offline, without rerunning the models."""
import json
import re
from collections import Counter
from hashlib import sha256
from pathlib import Path

ROOT = Path(__file__).parent
CASES = "typical long_touch empty no_match boundary stale".split()
STAGES = "deps domain lint types strict build server pair pilot axe".split()
ORDER = [("repair", "basis"), ("repair", "m7"), ("repair", "p4"),
         ("library", "basis"), ("library", "s8"), ("library", "v2"), ("library", "v2fix")]
ROUTE = [("plan", 1), ("ux", 15), ("decision", 1), ("ui", 27), ("ui-code", 36), ("ui-access", 40)]
FILES = ("app/layout.tsx", "app/page.tsx", "app/style.css")


def check_report(row, protocol):
    report, lab = row["report"], row["lab"]
    assert report["project"] == row["project"] and report["protocol"] == protocol
    assert report["viewport"] == {"width": 320, "height": 640}
    cases = report["cases"]
    assert [c["name"] for c in cases] == CASES and report["attempts"] == len(CASES)
    for case in cases:
        assert case["input"] == ("touch" if case["name"] == "long_touch" else "keyboard")
        assert type(case["steps"]) is int and case["steps"] >= 0
        assert case["ok"] is (case["phase"] == "complete") and case["ok"] is (case["error"] is None)
    count = sum(c["ok"] for c in cases)
    assert report["completed"] == count and report["critical_failures"] == len(CASES) - count
    assert set(lab) == {*STAGES, "overall"} and set(lab.values()) <= {"PASS", "FAIL"}
    assert (lab["pilot"] == "PASS") == (count == len(CASES))
    assert (lab["overall"] == "PASS") == all(lab[s] == "PASS" for s in STAGES)
    # This file verifies the specific published observation, not future runs.
    assert lab["overall"] == "PASS"
    baseline = row["tag"] == "basis"
    if row["project"] == "repair":
        expected = [7, 3, 0, 7, 7, 7] if baseline else [5, 3, 0, 5, 5, 5]
    else:
        expected = [8, 3, 0, 6, 8, 8] if baseline else [7, 3, 0, 5, 7, 7]
    for case, steps in zip(cases, expected, strict=True):
        assert case["steps"] == steps
        jump = not baseline and case["name"] not in ("long_touch", "empty")
        assert case["search_jump"] is jump
        assert case["tabs"] == (steps - 2 - int(jump) if steps > 3 else 0)
    return count, [c["steps"] if c["ok"] else "failed" for c in cases]


def main():
    if not __debug__:
        raise SystemExit("Run without -O to verify evidence")
    rows = json.loads((ROOT / "results.json").read_bytes())
    assert [(r["project"], r["tag"]) for r in rows] == ORDER
    protocol = sha256((ROOT / "qa.py").read_bytes()).hexdigest()
    assert protocol == "ebacea02d2b891a056b4085fc31731860fa0fbf781f31a106dfe8f68cfe3abe5"
    assert sha256((ROOT / "lab.sh").read_bytes()).hexdigest() == "c739d3af45ddf20d736e95866c91b1cefdf699780be406fc77df4f65767e925f"
    assert sha256((ROOT / "protocol.md").read_bytes()).hexdigest() == "ebb7a52d570e6d2d4c6b45404c2e78848ea8dcb3632039355f408eac0b7adda7"
    sessions, requests = set(), set()
    totals = {"lean": Counter(), "expanded": Counter()}
    verdicts = {}
    print("steps", *CASES)
    for row in rows:
        tag, calls = row["tag"], row["calls"]
        count, steps = check_report(row, protocol)
        print(row["project"], tag, f"{count}/{len(CASES)}", steps, "lab", row["lab"]["overall"])
        if tag == "basis":
            assert calls == [] and "code" not in row and "access" not in row
            continue
        source = b"\n".join(name.encode() + b"\n" + (ROOT / tag / name).read_bytes() for name in FILES)
        assert sha256(source).hexdigest() == row["sourceHash"]
        assert row["files"] == {p: sha256((ROOT / tag / p).read_bytes()).hexdigest() for p in FILES}
        assert 0 < row["labTime"]["ms"] <= 240_000
        assert (row["labTime"]["rc"] == 0) == (row["lab"]["overall"] == "PASS")
        assert row["code"] == "PASS"
        assert row["access"] == ("repair" if tag == "v2" else "pass")
        group = "expanded" if tag in ("p4", "s8") else "lean"
        route = ROUTE.copy()
        if group == "expanded":
            route.insert(1, ("responsive", 19))
        if tag == "v2fix":
            assert verdicts["v2"] == "repair"
            route = [("fix", 27), ("fix-code", 36), ("fix-access", 40)]
        verdicts[tag] = row["access"]
        assert [(c["stage"], c["actor"]) for c in calls] == route
        for call in calls:
            assert type(call["ms"]) is int and 0 < call["ms"] <= 490_000
            for key, seen in (("session", sessions), ("request", requests)):
                assert re.fullmatch("[a-f0-9]{64}", call[key]) and call[key] not in seen
                seen.add(call[key])
        active = sum(c["ms"] for c in calls)
        print(group, row["code"], row["access"], "sessions", len(calls), "Pro ms", active)
        totals[group].update(sessions=len(calls), pro_ms=active)
        # A revision consumes resources but does not create another user task.
        if tag != "v2":
            assert [v["touch"] for v in row["shortcut"]] == [True, False]
            assert all(v["contrast"] is True and v["height"] >= 44 for v in row["shortcut"])
            totals[group].update(completed=count, attempts=len(CASES))
    for group, total in totals.items():
        print(group, dict(total))


if __name__ == "__main__":
    main()
