"""Reproduce the registered R04 decision from frozen evidence. No external dependencies."""
from fractions import Fraction
from itertools import product
from pathlib import Path
from statistics import median
import json

ROOT=Path(__file__).resolve().parents[1]/"evidence"
KEY={"live":{"T":"fern","P":"reef","L":"mist","C":"moss","G":"dune"},"tile":{"T":"moss","P":"mist","L":"dune","C":"fern","G":"reef"},"flow":{"T":"dune","P":"fern","L":"reef","C":"mist","G":"moss"}}
NAMES={"mist":"Α","dune":"Β","fern":"Γ","reef":"Δ","moss":"Ε"}
GATES={1,5,6,7,8,9}


def data(path):
    return json.loads((ROOT/path).read_text())


def leaders(rows):
    qualified=max(r["qualified"] for r in rows.values())
    if not qualified:
        return []
    top=max(r["score"] for r in rows.values() if r["qualified"]==qualified)
    return [c for c in NAMES if rows[c]["qualified"]==qualified and top-rows[c]["score"]<2]


def component(report,ratings):
    assert set(map(int,report["tests"]))==set(range(1,13))
    ok={int(k) for k,v in report["tests"].items() if v=="ok"}
    assert all(len(s)==6 and all(type(m)==int and 0<=m<=4 for m in s) for s in ratings)
    marks=[Fraction(median(values)) for values in zip(*ratings)]
    q=sum(marks[:4])
    i=sum(marks[4:]) if 12 in ok else 0
    return dict(qualified=int(GATES <= ok and not report["external"]),tests=len(ok),
                failed_gates=sorted(GATES-ok),marks=marks,design=q,innovation=i,
                score=40*Fraction(len(ok),12)+36*Fraction(q,16)+24*Fraction(i,8))


def project(name,omit=None):
    panels=[data(f"{name}/jury{i}.json") for i in [1,2,3] if i!=omit]
    for panel in panels:
        assert panel.keys()==KEY[name].keys()
        assert all(len(v["why"])==6 and v["risk"] for v in panel.values())
    return {code:component(data(f"{name}/{code}/report.json"),[p[label]["marks"] for p in panels])
            for label,code in KEY[name].items()}


def overall(games):
    return {c:dict(qualified=sum(g[c]["qualified"] for g in games),
                   score=sum(g[c]["score"] for g in games)/len(games)) for c in NAMES}


def replay():
    results={name:project(name) for name in KEY}
    groups=list(results.values())
    ranked=overall(groups)
    sensitivity={name:{str(i):leaders(project(name,i)) for i in [1,2,3]} for name in KEY}
    pairs={name:leaders(overall([g for k,g in results.items() if k!=name])) for name in KEY}
    reduced={name:[project(name,i) for i in [1,2,3]] for name in KEY}
    combinations={}
    for games in product(*reduced.values()):
        label=" ".join(leaders(overall(games))) or "-"
        combinations[label]=combinations.get(label,0)+1
    return dict(results=results,winners={name:leaders(g) for name,g in results.items()},
                summary=ranked,leaders=leaders(ranked),omit_judge=sensitivity,omit_project=pairs,
                omit_one_judge_per_project=combinations)


if __name__=="__main__":
    print(json.dumps(replay(),ensure_ascii=False,indent=2,default=lambda f:round(float(f),4)))
