"""Recount R38.7 from the two language fixtures without importing the matcher."""

import json
import re
import unicodedata
from pathlib import Path


def tokens(text):
    normalized = unicodedata.normalize("NFD", text.casefold())
    plain = "".join(c for c in normalized if not unicodedata.combining(c))
    return set(re.findall(r"[^\W_]{3,}", plain))


def retrieve(index, text):
    words = tokens(text)
    scores = {key: len(words & terms) for key, terms in index.items()}
    best = max(scores.values(), default=0)
    winners = [key for key, score in scores.items() if score == best]
    return winners[0] if best and len(winners) == 1 else None


def recount(data, aliases):
    index = {}
    for note in data["notes"]:
        key = note["id"]
        if key in index:
            raise ValueError(f"Duplicate note {key}")
        index[key] = tokens(note["text"])
        if aliases:
            for alias in note["aliases"]:
                index[key].update(tokens(alias))

    correct = false_accepts = wrong_ids = 0
    for query in data["queries"]:
        expected = query["expected"]
        if expected is not None and expected not in index:
            raise ValueError(f"Unknown expected note {expected}")
        found = retrieve(index, query["text"])
        if found == expected:
            correct += 1
        elif found is not None:
            if expected is None:
                false_accepts += 1
            else:
                wrong_ids += 1
    return dict(correct=correct, total=len(data["queries"]),
                false_accepts=false_accepts, wrong_ids=wrong_ids)


if __name__ == "__main__":
    assert tokens("ΚΟΎΠΑ_και 12 κούπα") == {"κουπα", "και"}
    assert retrieve({"a": {"one"}, "b": {"one"}}, "one one") is None
    assert retrieve({"a": {"one"}}, "two") is None
    for filename in ("language1.json", "language2.json"):
        fixture = json.loads(Path(__file__).with_name(filename).read_text(encoding="utf-8"))
        print(json.dumps({"project": fixture["project"], "text": recount(fixture, False),
                          "text_aliases": recount(fixture, True)}, ensure_ascii=False))
