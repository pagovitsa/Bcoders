"""R20. Frozen rubric applied to archived Playwright evidence and masked ballots."""
from pathlib import Path
from statistics import median, mean
import json
import hashlib

here=Path(__file__).parent
def read(name):
    return json.loads((here/name).read_text())

registry=read('registry.json')
teams=['A','G','E','ST','Z']
tasks=['shelf','kiln','choir']
panels=(1,2,3)
assert len(registry)==len({r['mask'] for r in registry})==len({r['id'] for r in registry})==30
assert {(r['team'],r['kind'],r['round']) for r in registry}=={
    (t,k,n) for t in teams for k in tasks for n in (1,2)}


def ballots():
    out={}
    for task in tasks:
        for index in panels:
            key=f'{task}{index}'
            votes=read(f'votes/{key}.json')
            order=read(f'order/{key}.json')
            assert set(votes)==set(order)=={r['mask'] for r in registry if r['kind']==task}
            for alias,vote in votes.items():
                assert len(vote)==5 and all(type(n)==int and 0<=n<=4 for n in vote[:4])
                assert isinstance(vote[-1],str) and vote[-1].strip()
                out[alias,index]=vote
    return out


def evaluate(row,votes):
    code,alias=row['id'],row['mask']
    b=read(f'evidence/{code}/report.json')
    resources=read(f'evidence/{code}/resources.json')
    src=(here/'apps'/f'{code}.tsx').read_text()
    assert hashlib.sha256(src.encode()).hexdigest()==resources['sourceSha256']
    assert len(src)==resources['chars']<=10500
    assert set(b)=={'next','portable'}
    jury=read(f'blind/{alias}/jury.json')
    assert jury['kind']==row['kind']
    for case,raw in zip(jury['cases'],b['next']['cases'][:4],strict=True):
        assert all(raw[k]==v for k,v in case.items())
    scales=dict(valid=24,invalid=12,reset=4,access=4,layout=4)
    objective={k:mean(r[k] for r in b.values())*w for k,w in scales.items()}
    active=all(r['extra']==1 for r in b.values())
    accept=not any(r['primary_failure'] or r['stale'] or r['errors'] for r in b.values())
    original=[votes[alias,i] for i in panels]
    return dict(**row,objective=objective,mechanical=sum(objective.values()),accepted=accept,
                active=active,ballots=original,resources=resources)


def points(row,exclude=0):
    grades=[v for i,v in enumerate(row['ballots'],1) if i!=exclude]
    clarity,visual,original,value=[median(v[j] for v in grades) for j in range(4)]
    q=row['mechanical']+4*clarity+3*visual
    innovation=3*(original+value) if row['active'] else 0
    return q,innovation


def table(rows,weight=76,exclude=0):
    ranks=[]
    for team in teams:
        own=[r for r in rows if r['team']==team]
        q,i=map(mean,zip(*(points(r,exclude) for r in own)))
        ranks.append(dict(team=team,q=q,i=i,total=round(weight*q/76+(100-weight)*i/24,9),
                          accepted=sum(r['accepted'] for r in own),count=len(own)))
    return sorted(ranks,key=lambda r:-r['total'])


def report():
    votes=ballots()
    rows=[evaluate(r,votes) for r in registry]
    for r in rows:
        r['q'],r['i']=points(r)
        r['total']=r['q']+r['i']
    ranking=table(rows)
    repeats=[table([r for r in rows if r['round']==i]) for i in [1,2]]
    drop=[table([r for r in rows if r['kind']!=k]) for k in tasks]
    jury=[table(rows,exclude=i) for i in panels]
    z=next(t for t in ranking if t['team']=='Z')
    ahead=round(z['total']-max(t['total'] for t in ranking if t!=z),8)
    def first(t):
        return t[0]['team']=='Z' and t[0]['total']>t[1]['total']
    passes={'all_accepted':z['accepted']==6,'lead_ge_2':ahead>=2,
            'both_repeats':all(map(first,repeats)),'drop_task':all(map(first,drop)),
            'drop_judge':all(map(first,jury))}
    return dict(ranking=ranking,margin=ahead,criteria=passes,superior=all(passes.values()),
                rounds=repeats,omit_task=drop,omit_judge=jury,
                alternative={w:table(rows,w) for w in [65,85]},rows=rows)


if __name__=='__main__':
    print(json.dumps(report(),ensure_ascii=False,indent=2))
