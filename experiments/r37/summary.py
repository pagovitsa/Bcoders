"""Unblind the frozen worker outputs after scoring. Compare every paired input."""
from collections import Counter
import json
from pathlib import Path
from prepare import save

def read(n):
    return json.loads(Path(n+'.json').read_text())
def keyed(rows):
    assert len(rows)==len({r['id'] for r in rows})==50
    return {r['id']:r for r in rows}

arms='BCDEF'
mapping=keyed(read('mapping'))
scores=keyed(read('scores'))
browser=keyed(read('browser'))
raw=keyed(read('responses'))
ranking=read('ranking')
gold=read('oracle')
assert mapping.keys()==scores.keys()==browser.keys()==raw.keys()
matrix={}
for name,m in mapping.items():
    p=m['project']
    assert all(t[name]['project']==p for t in (raw,browser,scores))
    arm=m['arm']
    goldIds=set(gold[p]['relevant'][m['queryIndex']])
    used=ranking[f"{p}-{m['queryIndex']}"][arm]
    assert arm not in matrix.setdefault(p,{})
    matrix[p][arm]=dict(scores[name],ui=browser[name]['ui'],extra=browser[name]['extra'],
        references=len(goldIds&set(used['ids'])),codeBytes=raw[name]['bytes'],route=used['route'])
assert len(matrix)==10 and all(set(cols)==set(arms) for cols in matrix.values())
summary={}
for a in arms:
    stats={lang:dict(hit=0,all=0,perfect=0,unrelated=0,missing=0,size=0)
           for lang in ['el','en','gl','total']}
    routes=Counter()
    for key,results in ranking.items():
        project,i=key.split('-')
        needed=set(gold[project]['relevant'][int(i)])
        result=results[a]
        routes[result['route']]+=1
        ids=set(result['ids'])
        assert len(ids)==len(result['ids'])<=3
        for lang in ('total',['el','en','gl'][int(i)%3]):
            d=stats[lang]
            d['hit']+=len(ids&needed)
            d['all']+=len(needed)
            d['perfect']+=needed<=ids
            d['unrelated']+=len(ids-needed)
            d['missing']+=not ids
            d['size']+=result['size']
    rows=[m[a] for m in matrix.values()]
    gained,lost={},{}
    for project,cells in matrix.items():
        base=set(cells['B']['failed'])
        other=set(cells[a]['failed'])
        if base-other:gained[project]=sorted(base-other)
        if other-base:lost[project]=sorted(other-base)
    summary[a]=dict(retrieval=stats,routes=routes,perfect=sum(t['score']==27 for t in rows),
        total=sum(t['score'] for t in rows),ui=sum(t['ui'] for t in rows),extra=sum(t['extra'] for t in rows),
        gains=gained,losses=lost,gainN=sum(map(len,gained.values())),lossN=sum(map(len,lost.values())),
        candidateByScores=len(gained)>=2 and not lost and all(t['ui']==2 for t in rows))
order=sorted(arms,key=lambda a:(-summary[a]['total'],-summary[a]['perfect'],-summary[a]['extra'],
             summary[a]['retrieval']['total']['unrelated'],summary[a]['retrieval']['total']['size']))
save('results',dict(order=order,summary=summary,matrix=matrix))
for a in order:
    r=summary[a]
    print(a,[r[k] for k in ('total','perfect','ui','extra','gainN','lossN','candidateByScores')],r['retrieval']['total'])
