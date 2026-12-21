"""Only the common task and the returned text go to each worker."""
import json
from pathlib import Path
import random

rankings=json.loads(Path('ranking-seed.json').read_text())
names='moss tide fern dune iris kite mist pond cove hail bark pine leaf jade wren'.split()
random.Random(36935).shuffle(names)
order=[]
root=Path('packets')
root.mkdir(exist_ok=True)
for wave in range(5):
    for j,key in enumerate(('desk','press','board')):
        case=json.loads(Path(key+'.json').read_text())
        arm='ABCDE'[(wave+j*2)%5]
        ident=names.pop()
        notes={card['id']:card['text'] for card in case['cards']}
        evidence='\n'.join(notes[k] for k in rankings[key+'0-full'][arm])
        assert len(evidence.encode())<=720
        body=case['brief']+'\n\n'+case['queries'][0]['text']+'\n\nLocal evidence (may be empty or unrelated):\n'+evidence+'\n'
        (root/(ident+'.txt')).write_text(body)
        order.append(dict(wave=wave+1,id=ident,project=key,arm=arm,bytes=len(evidence.encode()),packet=len(body.encode())))
        print(wave+1,ident)
Path('mapping.json').write_text(json.dumps(order,indent=2)+'\n')
