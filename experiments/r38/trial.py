"""Make anonymous read-only trial packets, excluding answers."""
import json, random
from pathlib import Path
from hashlib import sha256
from loader import prepare

root = Path(__file__).parent
bank = [x for part in 'abc' for x in json.loads((root/(part+'.json')).read_text())]
assert [x['id'] for x in bank]==list(range(1,52))
roles=json.loads(Path('office/registry.json').read_text())
rng=random.Random(385)
names='elm oak fig bay ash fir ivy pea rye nut yam tea'.split()
rng.shuffle(names)
packets=root/'packets'
packets.mkdir(exist_ok=True)
manifest={}
for i in range(6):
    for enabled in (False,True):
        name=names.pop()
        rows=[]
        for x in bank[i::6]:
            n=x['id']
            assert len(set(x['choices']))==len(x['choices'])==3
            assert len(x['correct']) in (1,2) and set(x['correct']) < {0,1,2}
            draft=n in (1,4,5,11,13,50)
            assert bool(x['guide'])!=draft
            packet,stamp=prepare(n,x['task'],enabled and draft)
            if enabled and not draft:
                packet['skill']=x['guide']
            rows.append(dict(packet,title=roles[n-1]['role'],choices=x['choices']))
        raw=(json.dumps(rows,ensure_ascii=False,indent=1)+'\n').encode()
        (packets/(name+'.json')).write_bytes(raw)
        manifest[name]=dict(enabled=enabled,group=i,sha256=sha256(raw).hexdigest(),size=len(raw))
(root/'trial_manifest.json').write_text(json.dumps(manifest,indent=1)+'\n')
print(list(manifest))
