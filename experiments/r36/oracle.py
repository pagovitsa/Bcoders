"""Check the frozen R36 expectations and emit only the additional blind cases."""

import json
from pathlib import Path
from string import ascii_lowercase, ascii_uppercase


ASCII_FOLD = str.maketrans(ascii_uppercase, ascii_lowercase)


def desk(x):
    job = x["job"].strip().translate(ASCII_FOLD)
    receipt = x.get("receipt", "").strip().translate(ASCII_FOLD)
    notes = (note.strip() for note in x.get("blockers", []))
    if x.get("cancelled"):
        status = "cancelled"
    elif receipt and receipt == job:
        status = "duplicate"
    elif x["ticks"] <= 2:
        status = "stale"
    elif any(note and not note.startswith("~") for note in notes):
        status = "blocked"
    else:
        status = "send"
    if x.get("explain"):
        return {"cancelled": "archive", "duplicate": "inspect", "stale": "renew",
                "blocked": "resolve", "send": "submit"}[status]
    return status


def press(x):
    latest = {}
    for row in x.get("items", []):
        kind = row["kind"]
        if kind not in latest or row["attempt"] >= latest[kind]["attempt"]:
            latest[kind] = row
    ready = {k for k, row in latest.items() if row["complete"] and row["stamp"] == "pass"}
    images = ("desktop", "mobile")
    if any(latest.get(k, {}).get("stamp") == "fail" for k in images):
        ready.difference_update(images)
    text = latest.get("text")
    if not ready and text and text["complete"] and text["stamp"] == "pending":
        ready.add("text")
    order = (x.get("request", "desktop"), *images, "text")
    choice = next((k for k in order if k in ready), "none")
    if x.get("explain"):
        return choice + "@" + str(latest.get(choice, {}).get("attempt", "-"))
    return choice


def board(x):
    ballots = {}
    for vote in x["votes"]:
        versions = ballots.setdefault(vote["seat"], {})
        versions.setdefault(vote["rev"], set()).add(vote["pick"])
    current = {seat: versions[max(versions)] for seat, versions in ballots.items()}
    picks = {seat: next(iter(v)) for seat, v in current.items() if len(v) == 1}
    a = list(picks.values()).count("A")
    b = len(picks) - a
    if len(picks) != len(current):
        result = "CONFLICT"
    elif len(picks) < 3 or "qa" not in picks:
        result = "WAIT"
    elif a != b:
        result = "A" if a > b else "B"
    elif x.get("baseline") == picks["qa"]:
        result = picks["qa"]
    else:
        result = "TIE"
    return f"{result}|{a},{b}" if x.get("explain") else result


def item(kind, attempt, stamp, complete=True):
    return dict(kind=kind, attempt=attempt, stamp=stamp, complete=complete)


def vote(seat, rev, pick):
    return dict(seat=seat, rev=rev, pick=pick)


BLIND = {
    "desk": [
        (dict(job=" X7 ", ticks=0, receipt="x7", cancelled=True, blockers=["open"]), "cancelled"),
        (dict(job=" Qa-4", ticks=2, receipt="qA-4\t", blockers=["fix"]), "duplicate"),
        (dict(job="AB-5", ticks=2, receipt="AB-50", blockers=["~note", "bug"]), "stale"),
        (dict(job="D4", ticks=3, blockers=["  ~old", " ", "open ~note"]), "blocked"),
        (dict(job="Å-73", ticks=3, receipt="å-73", blockers=["\t~", " ~ hint "]), "send"),
        (dict(job="R 8", ticks=8, receipt="R8", blockers=["\t", "~~", "!"]), "blocked"),
    ],
    "press": [
        (dict(request="mobile", items=[
            item("desktop", 8, "fail"), item("desktop", 8, "pass"),
            item("mobile", 2, "pass"), item("desktop", 7, "fail")]), "mobile"),
        (dict(items=[
            item("desktop", 9, "pass"), item("mobile", 3, "pass"),
            item("mobile", 3, "fail", False), item("text", 1, "pending")]), "text"),
        (dict(request="text", items=[
            item("text", 1, "pass"), item("desktop", 9, "pass"),
            item("mobile", 3, "pass")]), "text"),
        (dict(request="text", items=[
            item("text", 4, "pending"), item("desktop", 9, "pass", False),
            item("desktop", 8, "pass"), item("mobile", 5, "pass")]), "mobile"),
        (dict(request="mobile", items=[
            item("text", 10, "pending", False), item("text", 2, "pass"),
            item("desktop", 5, "fail", False), item("mobile", 3, "pass")]), "none"),
        (dict(items=[
            item("mobile", 3, "pass"), item("desktop", 1, "pass"),
            item("desktop", 2, "pending"), item("text", 7, "fail")]), "mobile"),
    ],
    "board": [
        (dict(votes=[vote("art", 3, "B"), vote("art", 3, "A"), vote("qa", 1, "B"),
                     vote("ops", 2, "B"), vote("ux", 1, "B")]), "CONFLICT"),
        (dict(baseline="B", votes=[vote("qa", 4, "B"), vote("qa", 4, "B"),
                                   vote("ux", 1, "A")]), "WAIT"),
        (dict(votes=[vote("art", 3, "B"), vote("ux", 3, "B"),
                     vote("qa", 6, "A"), vote("ops", 4, "A")]), "TIE"),
        (dict(baseline="A", votes=[vote("qa", 10, "B"), vote("art", 1, "A"),
                                   vote("ops", 1, "B"), vote("ux", 1, "A"),
                                   vote("qa", 9, "A")]), "TIE"),
        (dict(baseline="A", votes=[vote("qa", 1, "A"), vote("qa", 1, "B"),
                                   vote("art", 3, "B"), vote("qa", 2, "A"),
                                   vote("ops", 4, "A"), vote("ux", 4, "B")]), "A"),
        (dict(baseline="B", votes=[vote("qa", 8, "B"), vote("ops", 9, "A"),
                                   vote("qa", 8, "B"), vote("ux", 4, "A"),
                                   vote("ops", 2, "B")]), "A"),
    ],
}


if __name__ == "__main__":
    output = {}
    for decide in (desk, press, board):
        name = decide.__name__
        frozen = json.loads(Path(name + ".json").read_text(encoding="utf-8"))["tests"]
        assert len(frozen) == 15 and len(BLIND[name]) == 6
        fresh = []
        for x, want in BLIND[name]:
            assert "explain" not in x and all(x != case["x"] for case in frozen + fresh)
            fresh.append(dict(x=x, want=want))
        for i, case in enumerate(frozen + fresh, 1):
            actual = decide(case["x"])
            if actual != case["want"]:
                raise ValueError(f"{name} #{i}: expected {case['want']}, got {actual}")
        output[name] = fresh
    print(json.dumps(output, separators=(",", ":")))
