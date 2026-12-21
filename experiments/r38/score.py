"""Paired exact matches. Report actual exposure size separately."""
import json
from hashlib import sha256
from pathlib import Path

root=Path(__file__).parent
def read(p):
    return json.loads((root/p).read_text())
bank={x['id']:x for k in 'abc' for x in read(k+'.json')}
manifest=read('trial_manifest.json')
assert len(manifest)==12 and len(bank)==51
scores={}
for name,m in manifest.items():
    path='packets/'+name+'.json'
    assert sha256((root/path).read_bytes()).hexdigest()==m['sha256']
    rows=read(path)
    answers=read('answers/'+name+'.json')
    assert set(answers)=={str(r['role']) for r in rows}
    for r in rows:
        n=r['role']
        answer=answers[str(n)]
        assert type(answer)==list and all(type(i)==int and 0<=i<3 for i in answer)
        assert len(answer)==len(set(answer))
        entry=scores.setdefault(n,dict(id=n,kind='guide' if bank[n]['guide'] else 'file'))
        label='with' if m['enabled'] else 'base'
        assert label not in entry and bool(r['skill'])==m['enabled']
        assert r['task']==bank[n]['task'] and r['choices']==bank[n]['choices']
        entry[label]=sorted(answer)==sorted(bank[n]['correct'])
        if m['enabled']:entry['bytes']=len(r['skill'].encode())
assert sorted(scores)==list(range(1,52))
out={}
for kind in ['file','guide','all']:
    rows=[r for r in scores.values() if kind=='all' or kind==r['kind']]
    out[kind]=dict(count=len(rows),base=sum(r['base'] for r in rows),withSkill=sum(r['with'] for r in rows),
        gains=sorted(r['id'] for r in rows if r['with'] and not r['base']),
        losses=sorted(r['id'] for r in rows if r['base'] and not r['with']),bytes=sum(r['bytes'] for r in rows))
print(json.dumps(dict(summary=out,roles=[scores[n] for n in sorted(scores)]),indent=1))
