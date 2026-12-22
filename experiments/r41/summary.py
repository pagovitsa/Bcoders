import json,statistics
from pathlib import Path
root=Path(__file__).parent
def read(n):
    return json.loads((root/(n+'.json')).read_text())
d=read('records')
order=read('order')
assert len(d)==len(set(order.values()))==36 and set(order.values())==set(d)
for c in 'abc':
    votes=read('votes-'+c)
    assert set(votes)=={c+str(i) for i in range(1,13)}
    for alias,bits in votes.items():
        assert len(bits)==2 and set(bits)<=set('01')
        k=order[alias]
        code=(root/(k+'.js')).read_text()
        assert code==read('blind-'+c)[alias] and len(code.rstrip('\n'))==d[k]['chars']
        d[k]['votes']=bits
for a in 'ABCD':
    rows=[d[a+n+c] for n in '123' for c in 'abc']
    print(a,'chars max',max(r['chars'] for r in rows),
          'functional/ui',*[sum(sum(r[w][m]) for r in rows for w in ('320','1280')) for m in ['tests','ui']],
          'presentation/innovation',*[sum(int(r['votes'][j]) for r in rows) for j in (0,1)],
          'median wall/CPU/RSS MiB',*[round(statistics.median(v),2) for v in zip(*[(x,x1+x2,y/1024) for x,x1,x2,y in [r['perf'] for r in rows]])])
    for n in '123':
        for c in 'abc':
            k=a+n+c
            for w in ('320','1280'):
                r=d[k][w]
                assert len(r['tests'])==8 and len(r['ui'])==4
                if not all(r['tests']+r['ui']) or r['errors'] or d[k]['chars']>1700:
                    print(k,w,d[k]['chars'],r)
