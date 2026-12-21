from assemble import ROOT,TITLES,CODES,read,LAB,document
from score import ROUNDS,PAPERS,branch,replay
from itertools import product
from collections import Counter
import json


def lines(f):return sum(bool(s.strip()) for s in f.read_text().splitlines())


def quotas():
    stats={}
    for r in ROUNDS:
        root=ROOT/"rounds"/r
        stats[r]={}
        for p in TITLES:
            stats[r][p]=dict(ui=sum(lines(root/p/f) for f in ("Studio.tsx","style.css")),
                owner_words=len((root/p/"proposal.md").read_text().split()),
                bid_words=len((root/"bids"/(p+".md")).read_text().split()),
                owner=lines(root/"owner"/(p+".tsx")),research=lines(root/"research"/(p+".tsx")))
        stats[r]["css"]=sum(lines(root/"make"/(p+".css")) for p in TITLES)
    return stats


def audit():
    budget=quotas()
    for r in ROUNDS:
        assert budget[r]["css"]<=60
        for p in TITLES:
            entry=budget[r][p]
            assert entry["ui"]<=200 and max(entry["owner_words"],entry["bid_words"])<=65
            assert max(entry["owner"],entry["research"])<=75
    key=read(LAB/"key.json")
    count=Counter()
    for r,p in product(ROUNDS,TITLES):
        before=read(ROOT/"baseline"/r/p/"A/portable.json")
        assert not before["errors"] and not before["external"]
        fails={k for k,v in before["tests"].items() if v!="ok"}
        assert fails==set(key[r]) and len(before["tests"])==6
        count["triggered"]+=len(fails)
        count["negative_controls"]+=len(before["tests"])-len(fails)
        for seat in ("make","check"):
            assert document(r,seat,"score")==document(r,seat,"clean")
        for c in CODES:
            path=PAPERS/r/p/c
            assert read(path/"build.json")["ok"]
            count["builds"]+=1
            report=read(path/"report.json")
            assert report==read(path/"portable.json") and not report["errors"] and not report["external"]
            for test,v in report["tests"].items():
                count["passed" if v=="ok" else "failed"]+=1
            races=read(path/"race.json")
            assert len(races)==2 and len({x["first"] for x in races})==2
            count["two_pages"]+=sum(x["ok"] and x["queued"]==2 for x in races)
            if c=="E":
                alias=branch(r,c,p)
                count["gm_"+alias]+=1
                for pic in path.glob("*.png"):
                    count["same_image" if pic.read_bytes()==(path.parent/alias/pic.name).read_bytes() else "different_image"]+=1
    return dict(counts=dict(count),budgets=budget)


if __name__=="__main__":
    print(json.dumps(audit(),ensure_ascii=False,indent=2))
