"""Reproduce the archived measurements behind D043, without launching a pilot."""
import json
import subprocess
import sys
from itertools import product
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]


def replay(folder, expected="results", program="score", *args):
    directory = ROOT / folder
    output = subprocess.check_output(
        [sys.executable, "-B", "-S", program + ".py", *args], cwd=directory
    )
    saved = json.loads((directory / (expected + ".json")).read_text(encoding="utf-8"))
    if json.loads(output) != saved:
        raise ValueError(f"{folder}/{expected} drift")
    return saved


def fast_queue():
    directory = ROOT / "trials/r25"
    with TemporaryDirectory() as tmp:
        target = Path(tmp) / "trace"
        python = [sys.executable, "-ISB"]
        subprocess.run([*python, "run.py", target, "--fast"], cwd=directory, check=True)
        measured = json.loads(subprocess.check_output(
            [*python, "verify.py", target, "--negative"], cwd=directory
        ))
        saved = json.loads((directory / "results.json").read_text())
        for field in ("arrivals", "wait_slots", "rejected_controls", "runner_sha256", "protocol_sha256"):
            if measured[field] != saved[field]:
                raise ValueError(f"R25 drift in {field}")
        audit = json.loads(subprocess.check_output(
            [*python, "../audit25/check.py", target], cwd=directory
        ))
        print("R25 fast only", measured["arrivals"], audit["tasks_ok"])


def mix(stage):
    # The same two four-input slots. No training or agent time is inferred.
    g = [set(r["ids"]) for r in stage["general"]["runs"]]
    s = [set(r["ids"]) for r in stage["special"]["runs"]]
    if len(g) != 2 or len(s) != 2:
        raise ValueError("two submissions per arm required")
    base = g[0] | g[1]
    return {"GG": len(base), "SS": len(s[0] | s[1]),
            "GS": [{"hits": len(a | b), "lost": sorted(base - (a | b)),
                    "gained": sorted((a | b) - base)} for a, b in product(g, s)]}


if __name__ == "__main__":
    r9 = replay("parallel/r09")
    other = replay("parallel/r09", "alternate", "sensitivity")
    print("R09", r9["summary"], other["total"])
    r20 = replay("trials/r20")
    print("R20", r20["ranking"], r20["criteria"])
    for n in (21, 22):
        replay(f"trials/audit{n}", "results", "check")
        print(f"R{n} audit OK")
    r23 = replay("trials/audit23", "results", "check")
    timely = {k: v["timely"] for k, v in r23["freshTotals"].items()}
    print("R23 fresh", r23["fresh"], timely)
    replay("trials/r24", "results", "run")
    replay("trials/r24fix", "v5", "check5")
    print("R24 original and v5 OK")
    fast_queue()
    replay("trials/audit26", "results", "check")
    r26 = replay("trials/r26", "decision", "score", "--first")
    final = replay("trials/r26")
    if final["pages"] != r26["pages"]:
        raise ValueError("changed first stage")
    print("R26", r26["decision"], final["retain"])
    for name in ("pages", "fabric"):
        observed = mix(final[name])
        if (observed["GG"], observed["SS"]) != (12, 12):
            raise ValueError(f"{name} baseline changed")
        for index, pair in enumerate(observed["GS"]):
            lost = ["T7"] if name == "pages" and index == 0 else []
            if pair != {"hits": 12 - len(lost), "lost": lost, "gained": []}:
                raise ValueError(f"{name} mixed coverage changed at {index}")
        print(name, observed)
