"""Reproduce the registered R05 decision from frozen evidence. No external dependencies."""
from fractions import Fraction
from itertools import product
from pathlib import Path
from statistics import median
import json

ROOT=Path(__file__).resolve().parents[1]/"evidence"
KEY={"cargo":{"H":"fir","L":"ash","V":"oak","R":"yew","N":"bay","S":"elm"},
     "cut":{"H":"bay","L":"elm","V":"yew","R":"fir","N":"ash","S":"oak"},
     "grove":{"H":"yew","L":"oak","V":"fir","R":"ash","N":"elm","S":"bay"}}
NAMES={"elm":"Κοινή βάση","ash":"Στοχευμένη ενημέρωση","yew":"Ανεξάρτητος έλεγχος","oak":"Υπεύθυνος προϊόντος","fir":"Έρευνα","bay":"Διαγωνισμός"}
PAIRS={"A":["elm","ash"],"B":["elm","yew"],"C":["elm","oak","fir","bay"]}
GATES={1,2,3,6,7}


def data(path):
    return json.loads((ROOT/path).read_text())


def leaders(rows,keys=NAMES):
    valid=[k for k in keys if rows[k]["qualified"]]
    if not valid: return []
    top=max(rows[k]["score"] for k in valid)
    return [k for k in valid if top-rows[k]["score"]<2]


def component(report,ratings):
    assert set(map(int,report["tests"]))==set(range(1,11))
    ok={int(k) for k,v in report["tests"].items() if v=="ok"}
    assert all(len(s)==6 and all(type(m)==int and 0<=m<=4 for m in s) for s in ratings)
    marks=[Fraction(median(values)) for values in zip(*ratings)]
    q=sum(marks[:4])
    i=sum(marks[4:]) if 10 in ok else 0
    return dict(qualified=int(GATES <= ok and not report["external"]),tests=len(ok),
                failed_gates=sorted(GATES-ok),marks=marks,design=q,innovation=i,
                score=40*Fraction(len(ok),10)+36*Fraction(q,16)+24*Fraction(i,8))


def project(name,omit=None):
    panels=[data(f"{name}/jury{i}.json") for i in [1,2,3] if i!=omit]
    for panel in panels:
        assert panel.keys()==KEY[name].keys()
        assert all(len(v["why"])==6 and v["risk"] for v in panel.values())
    return {code:component(data(f"{name}/{code}/report.json"),[p[label]["marks"] for p in panels])
            for label,code in KEY[name].items()}


def overall(games):
    def avg(c,key):
        return sum(Fraction(g[c][key]) for g in games)/len(games)
    return {c:dict(qualified=all(g[c]["qualified"] for g in games),
                   eligible=sum(g[c]["qualified"] for g in games),
                   quality=4*avg(c,"tests")+Fraction(9,4)*avg(c,"design"),
                   innovation=3*avg(c,"innovation"),score=avg(c,"score")) for c in NAMES}


def replay():
    results={name:project(name) for name in KEY}
    groups=list(results.values())
    ranked=overall(groups)
    reduced=[ [project(name,i) for i in [1,2,3]] for name in KEY ]
    trials={}
    for trial,keys in PAIRS.items():
        combinations={}
        for games in product(*reduced):
            label=" ".join(leaders(overall(games),keys)) or "-"
            combinations[label]=combinations.get(label,0)+1
        trials[trial]=dict(leaders=leaders(ranked,keys),
           winners={name:leaders(g,keys) for name,g in results.items()},
           omit_project={name:leaders(overall([g for k,g in results.items() if k!=name]),keys) for name in KEY},
           omit_one_judge_per_project=combinations)
    return dict(results=results,summary=ranked,leaders=leaders(ranked),trials=trials)


if __name__=="__main__":
    print(json.dumps(replay(),ensure_ascii=False,indent=2,default=lambda f:round(float(f),4)))
