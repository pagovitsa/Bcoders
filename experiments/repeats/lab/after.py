"""Confirm what changed and keep both post-trial attempts separate from the scores."""
from pathlib import Path
from itertools import product
from assemble import read,ROOT,CODES,TITLES
from score import ROUNDS,PAPERS
from labels import CHANGED,revised
from tempfile import TemporaryDirectory
import sys,json


def capture(directory,initial=False):
    data={}
    for r in ROUNDS:
        for p,c in product(CHANGED[r],"A" if initial else CODES):
            path=directory/"evidence"/r/p/c
            entries={key:read(path/(key+".json")) for key in ["report","portable","build","access"]}
            assert entries["build"]["ok"]
            assert entries["report"]==entries["portable"]==read(PAPERS/r/p/c/"report.json")
            data["/".join([r,p,c])]=entries
            if initial:continue
            with TemporaryDirectory() as tmp:
                new=Path(tmp)/"trial"
                revised(new,r,c,p)
                for f in (new/"app").rglob("*"):
                    if f.is_file():assert f.read_text()==(directory/r/c/p/f.relative_to(new)).read_text(),f
    return data


def flagged(cases):
    return any(s["violations"] for s in cases)


def report(before,trial,after):
    found={k for k,d in before.items() if flagged(d)}
    assert found==set(after)
    assert len(before)==45 and len(trial)==7 and len(after)==35
    for collection in (trial,after):
        for k,d in collection.items():
            assert len(d["access"])==2 and k in before
    return {"before":len(found),"beforeScreens":sum(bool(v["violations"]) for d in before.values() for v in d),
            "firstAttemptRemaining":[k for k,d in trial.items() if flagged(d["access"])],
            "rechecked":len(after),"remaining":[k for k,d in after.items() if flagged(d["access"])],
            "manualContrast":sum("color-contrast" in s["manual"] for d in after.values() for s in d["access"])}


if __name__=="__main__":
    initial=capture(Path(sys.argv[1]),True)
    after=capture(Path(sys.argv[2]))
    summary=report(read(PAPERS/"access.json"),initial,after)
    print(json.dumps(dict(summary=summary,first=initial,revised=after),ensure_ascii=False,indent=2))
