"""Only after blind scoring, join methods and compute retrieval/functional counts."""
import json
from pathlib import Path

def read(n):
    return json.loads(Path(n+'.json').read_text())

scores={r['id']:r for r in read('scores')}
transfer={r['id']:r for r in read('transfer')}
expected=read('extra')
mapping=read('mapping')
ranking=read('ranking-seed')
truth=read('truth')
arms='ABCDE'
projects=['desk','press','board']
assert len(mapping)==len(scores)==len(transfer)==15
for wave in range(1,6):
    cohort=[r for r in mapping if r['wave']==wave]
    assert len(cohort)==len({r['arm'] for r in cohort})==3 and {r['project'] for r in cohort}==set(projects)
for key in projects:
    assert {r['arm'] for r in mapping if r['project']==key}==set(arms)

def retrieve(arm,subgroup):
    pairs=[]
    for project in projects:
        for i in (range(6,10) if subgroup=='challenge' else range(6)):
            key=project+str(i)
            order=ranking[key+('-bare' if subgroup=='bare' else '-full')][arm]
            pairs.append((set(order),set(truth[key])))
    hits=sum(len(got&wanted) for got,wanted in pairs)
    return dict(questions=len(pairs),hits=hits,expected=sum(len(want) for _,want in pairs),
                returned=sum(len(got) for got,_ in pairs),complete=sum(want<=got for got,want in pairs),
                irrelevant=sum(len(got-want) for got,want in pairs))

def results(arm):
    rows=[]
    for key in projects:
        r=next(m for m in mapping if m['project']==key and m['arm']==arm)
        name=r['id']
        a,t=scores[name],transfer[name]
        assert a['project']==t['project']==key
        right=[v['want'] for v in expected[key]]
        passed=[i for i in range(6) if t['output'] and t['replay'] and t['output'][i]==t['replay'][i]==right[i]]
        rows.append({**a,'transfer':len(passed),'transferFailures':[i+1 for i in range(6) if i not in passed],'memoryBytes':r['bytes']})
    totals={k:sum(r[k] for r in rows) for k in ('core','local','quality','extra','transfer','memoryBytes')}
    totals['perfect']=sum(r['quality']==12 for r in rows)
    return dict(totals=totals,byProject=rows)

out={}
for arm in [*arms,'minusS']:
    record={group:retrieve(arm,group) for group in ('main','challenge','bare')}
    if arm in arms:
        record.update(results(arm))
    out[arm]=record
for arm in arms:
    ref=out['B']['byProject']
    rows=out[arm]['byProject']
    lost=sum(len((set(r['failed'])-set(b['failed']))&set(range(1,13))) for r,b in zip(rows,ref))
    gains=sum(r['quality']>b['quality'] for r,b in zip(rows,ref))
    out[arm]['comparisonB']=dict(lost=lost,improvedProjects=gains,pilot=not lost and gains>=2)
    assert all(0<=r['memoryBytes']<=720 for r in rows)
print(json.dumps(out,indent=2))
