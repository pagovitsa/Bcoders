"""Package only context budget and public inputs. No answer key."""
import json, random, string
from pathlib import Path
from prepare import save

def read(name):return json.loads(Path(name+'.json').read_text())

ranking,apps,source=map(read,['ranking','apps','source'])
rng=random.Random(3701)
root=Path('packets')
root.mkdir(exist_ok=True)
mapping=[]
for cycle in range(5):
    for j,key in enumerate(sorted(apps)):
        a='BCDEF'[(j+cycle)%5]
        author=''.join(rng.choices(string.ascii_lowercase,k=5))
        assert not any(m['id']==author for m in mapping)
        plan=ranking[f'{key}-{j%3}'][a]
        cards={c['id']:c['text'] for c in source[key]['notes']}
        notes=[cards[n] for n in plan['ids']]
        assert len(notes)<=3 and len('\n'.join(notes).encode())==plan['size']<=1100
        save('packets/'+author,dict(apps[key],query=source[key]['questions'][j%3],notes=notes))
        mapping.append(dict(id=author,project=key,arm=a,wave=len(mapping)//3+1,queryIndex=j%3))
save('mapping',mapping)
save('roster',[{k:m[k] for k in ('id','project')} for m in mapping])
for i in range(0,50,3):
    print(i//3+1,*[m['id'] for m in mapping[i:i+3]])
