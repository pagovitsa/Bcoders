"""Reproduce the 45-way blocked comparison without a browser."""
import json
from statistics import median,mean
from itertools import product
from assemble import ROOT,TITLES,CODES,read,direction

PAPERS=ROOT/"evidence"
ROUNDS="123"
# The fifth submission is the selected review branch with the exact same assets.
MAP={"mix":["CBAD","BDCA","ACDB"],"moon":["DABC","ACBD","BCDA"],"front":["BDAC","CADB","DCAB"]}
TESTS=["load","action","limit","reload","responsive"]
HIDDEN=["read","corrupt","conflict","quota","ack","legacy"]


def branch(r,c,p):
    if c!="E": return c
    return "B" if direction(r,c,p)[1]=="owner" else "D"


def mark(report,judges):
    tests=report["tests"]
    assert set(tests)==set(TESTS+HIDDEN+["idea"])
    ok={k for k,v in tests.items() if v=="ok"}
    assert len(judges) in (2,3) and all(len(row)==6 and all(type(x)==int and 0<=x<=4 for x in row) for row in judges)
    m=[median(values) for values in zip(*judges)]
    core=4*len(ok.intersection(TESTS))
    recovery=4*len(ok.intersection(HIDDEN))
    design=2*sum(m[:4])
    novelty=3*sum(m[4:]) if "idea" in ok else 0
    quality=core+recovery+design
    gates=set(TESTS[:4]+HIDDEN)
    return dict(passed=gates<=ok and not report["errors"] and not report["external"],
                failures=sorted(set(tests)-ok),core=core,recovery=recovery,design=design,
                quality=quality,innovation=novelty,score=quality+novelty,marks=m)


def collect(drop=0):
    rows=[]
    for p in TITLES:
        for i,r in enumerate(ROUNDS):
            folder=PAPERS/r/p
            panels=[read(folder/f"jury{n}.json") for n in (1,2,3) if n!=drop]
            for panel in panels:
                assert set(panel)==set("KLMN")
                for v in panel.values():
                    assert len(v["why"])==6 and all(s.strip() for s in v["why"]) and v["risk"].strip()
            for code in CODES:
                alias=branch(r,code,p)
                label="KLMN"[MAP[p][i].index(alias)]
                original=read(folder/code/"report.json")
                if code=="E":
                    assert original==read(folder/alias/"report.json")
                rows.append(dict(code=code,project=p,round=r,alias=alias,label=label,
                    **mark(original,[x[label]["marks"] for x in panels])))
    return rows


def summary(rows):
    results={}
    for c in CODES:
        group=[v for v in rows if v["code"]==c]
        entry={k:round(mean(v[k] for v in group),4) for k in ("core","recovery","design","quality","innovation","score")}
        entry["passed"]=sum(v["passed"] for v in group)
        entry["eligible"]=entry["passed"]==len(group)
        results[c]=entry
    return results


def leaders(table):
    codes=[k for k in CODES if table[k]["eligible"]]
    if not codes:return []
    best=max(table[k]["score"] for k in codes)
    return [k for k in codes if best-table[k]["score"]<2]


def compare(rows):
    lookup={(v["code"],v["project"],v["round"]):v for v in rows}
    pairs={}
    for one,other in ("BA","DC","CA","DB","EB","ED"):
        values=[(lookup[one,p,r],lookup[other,p,r]) for p,r in product(TITLES,ROUNDS)]
        delta=[a["score"]-b["score"] for a,b in values]
        pairs[one+"-"+other]={k:round(mean(a[k]-b[k] for a,b in values),4)
          for k in ("quality","design","innovation","score")}
        pairs[one+"-"+other].update(wins=sum(x>0 for x in delta),ties=delta.count(0),losses=sum(x<0 for x in delta))
    return pairs


def replay():
    rows=collect()
    aggregate=summary(rows)
    return dict(summary=aggregate,leaders=leaders(aggregate),pairs=compare(rows),
        rounds={r:summary([v for v in rows if v["round"]==r]) for r in ROUNDS},
        projects={p:summary([v for v in rows if v["project"]==p]) for p in TITLES},
        without_round={r:leaders(summary([v for v in rows if v["round"]!=r])) for r in ROUNDS},
        without_project={p:leaders(summary([v for v in rows if v["project"]!=p])) for p in TITLES},
        without_panel_slot={str(n):leaders(summary(collect(n))) for n in (1,2,3)},rows=rows)


if __name__=="__main__":
    print(json.dumps(replay(),ensure_ascii=False,indent=2))
