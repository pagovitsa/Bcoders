import sys
import secrets
from trial import read, save, answers, groups, key, freeze

freeze()
pairs = {}
for g,ids in enumerate(groups):
    a,b = answers(g,'a'),answers(g,'b')
    pairs.update({k:[a[k],b[k]] for k in a})
if 'shuffle' in sys.argv:
    save('order',{k:secrets.randbelow(2) for k in pairs})
order = read('order')
assert set(order)==set(pairs)
scores = {}
for i in '123':
    blind = {}
    for t in read('c'+i):
        k = key(t)
        x = order[k]
        blind[k] = dict(task=t['task'], checks=t['checks'], L=pairs[k][x], R=pairs[k][1-x])
    save('blind'+i,blind)
    if 'score' not in sys.argv:
        continue
    verdict = read('v'+i)
    assert set(verdict)==set(blind)
    for k,row in verdict.items():
        assert len(row)==2 and all(isinstance(s,str) and len(s)==4 and set(s)<=set('01') for s in row)
        scores[k] = [row[order[k]], row[1-order[k]]]
if scores:
    result = {}
    for ids in groups:
        for i in ids:
            cases = [scores[str(i)+c] for c in 'AB']
            candidate = all(a[:3].count('1')<b[:3].count('1') and
                            all(x<=y for x,y in zip(a,b)) for a,b in cases)
            result[i] = dict(cases=cases, decision='replicate' if candidate else 'hold')
    save('results',result)
    for ids in (groups[0],sum(groups[1:],[]),sum(groups,[])):
        rows = [r for i in ids for r in result[i]['cases']]
        print(len(ids),[(sum(r[j][:3].count('1') for r in rows),
                         sum(r[j]=='1111' for r in rows)) for j in (0,1)],
              'replicate',[i for i in ids if result[i]['decision']=='replicate'])
