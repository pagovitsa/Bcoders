"""Validate independent case files. Emit separate source, public UI and judge bundles."""
from pathlib import Path
from itertools import product
from collections import Counter
import json

def save(key,obj):
    Path(key+'.json').write_text(json.dumps(obj,ensure_ascii=False,indent=1)+'\n')

def build(count=10):
    symbols=set(json.loads(Path('calls.json').read_text())['ids'])
    memory,apps,truth={},{},{}
    for n in range(1,count+1):
        key=f'{n:02}'
        item=json.loads(Path('cases',key+'.json').read_text())
        notes=item['notes']
        ids={r['id'] for r in notes}
        assert len(notes)==len(ids)==9 and all(r['symbol'] in symbols for r in notes),key
        assert sorted(Counter(r['topic'] for r in notes).values())==[3,3,3],key
        assert len(item['fields'])==3 and all(len(set(f['options']))==3 for f in item['fields'])
        assert len(set(item['outputs']))==4
        rules=item['rules']
        assert sorted(r['out'] for r in rules)==[1,2,3]
        assert len({r['card'] for r in rules})==3
        for r in rules:
            assert len(r['if'])==3 and all(values and set(values)<={0,1,2} for values in r['if'])
        queries=item['queries']
        assert [q['lang'] for q in queries]==['el','en','gl']*2
        for i,q in enumerate(queries):
            assert 0<len(q['gold'])<=3 and set(q['gold'])<=ids
            if i<3:assert set(q['gold'])=={r['card'] for r in rules}
        outcomes=[]
        overlaps=0
        for x in product(range(3),repeat=3):
            matches=[r['out'] for r in rules if all(value in allowed for value,allowed in zip(x,r['if']))]
            overlaps+=len(matches)>1
            outcomes.append(matches[0] if matches else 0)
        print(key,item['title'],sorted(Counter(outcomes).items()),'overlap',overlaps,
              'max bytes',max(len(r['text'].encode()) for r in notes))
        assert overlaps and all(outcomes.count(i)>=3 for i in range(4)),key
        assert all(len(r['text'].encode())<=320 for r in notes)
        truth[key]=dict(outcomes=outcomes,relevant=[q['gold'] for q in queries])
        apps[key]={k:item[k] for k in ['title','brief','fields','outputs']}
        memory[key]=dict(notes=notes,questions=[q['text'] for q in queries])
    save('source',memory)
    save('apps',apps)
    save('oracle',truth)

if __name__=='__main__':
    import sys
    build(int(sys.argv[1]) if len(sys.argv)>1 else 10)
