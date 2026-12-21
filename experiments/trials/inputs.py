"""Cross-check a frozen E2E input set without following candidate instructions."""
import json
from pathlib import Path
base=Path(__file__).parent
rows=json.loads((base/'r20/registry.json').read_text())
def read(p):
    return json.loads((base/p).read_text())
for r in [1,2]:
    pair=read(f'r21/pair{r}.json')
    for key,name in zip('XY',['sun','mist'] if r==1 else ['tide','moon']):
        assert pair[key]==read(f'r21/{name}.json')
        assert all(len(s.split())<=110 for s in pair[key].values())
for row in rows:
    group=row['team']+str(row['round'])
    pick=read(f'r21/directions/{group}.json')[row['kind']]
    assert len(pick['brief'].split())<=90
    expected={'A1':'X','G2':'X','A2':'Y','G1':'Y','Z1':'XY','Z2':'XY'}
    if group in expected:
        assert pick['pick']==expected[group]
    else:
        assert pick['pick'] in ['X','Y']
    name=row['id']
    message=read(f'r20/reviews/{group}.json')[name]
    assert len(message)<=900 and message.strip()==(base/f'r20/advice/{name}.md').read_text().strip()
    assert read(f'r20/packets/{name}.json')==dict(task=row['kind'],brief=pick['brief'])
print('R20 assignments OK')
