from pathlib import Path
import json,statistics,hashlib
root=Path(__file__).parent
def read(n):
    base=root if n=='records' else root/'masked'
    return json.loads((base/(n+'.json')).read_text())
d=read('records')
order=read('order')
assert len(d)==len(set(order.values()))==45 and set(order.values())==set(d)
hashes=set()
for c in 'abc':
    pair=[read('votes-'+c+i) for i in '12']
    for votes in pair:
        assert set(votes)=={c+str(i) for i in range(1,16)}
    for alias in pair[0]:
        k=order[alias]
        code=(root/(k+'.js')).read_text()
        assert code==read('blind-'+c)[alias] and len(code.rstrip())<=1800
        hashes.add(hashlib.sha256(code.encode()).hexdigest())
        d[k]['votes']=[x[alias] for x in pair]
        assert all(len(s)==2 and set(s)<=set('01') for s in d[k]['votes'])
print('distinct',len(hashes))
for a in 'ABCDE':
    rows=[d[a+n+c] for n in '123' for c in 'abc']
    print(a,'tests/fit',*[sum(sum(r[m]) for r in rows) for m in ['tests','fit']],
          'presentation/innovation votes',*[sum(int(v[j]) for r in rows for v in r['votes']) for j in (0,1)],
          'median ms',statistics.median(r['load_ms'] for r in rows),
          'errors',sum(bool(r['errors']) for r in rows))
print('pair agreement',sum(r['votes'][0]==r['votes'][1] for r in d.values()))
