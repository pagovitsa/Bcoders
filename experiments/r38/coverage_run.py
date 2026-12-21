"""Retrospective replay only. Never pass the answer key to retrieval."""
import json
from hashlib import sha256
from pathlib import Path
from coverage_gate import release

base=Path(__file__).resolve().parents[1]/'r37'
ranking=json.loads((base/'ranking.json').read_text())
accepted={a:[] for a in 'BCDEF'}
for file in sorted((base/'cases').glob('*.json')):
    p=file.stem
    case=json.loads(file.read_text())
    cards={c['id']:c['text'] for c in case['notes']}
    required={r['card']:sha256(cards[r['card']].encode()).hexdigest() for r in case['rules']}
    for arm,result in ranking[f'{p}-{(int(p)-1)%3}'].items():
        rows=[dict(project=p,version=1,rule=k,body=cards[k],state='current') for k in result['ids']]
        try:
            release(p,1,required,rows)
        except ValueError:
            continue
        accepted[arm].append(p)
print(json.dumps(accepted,indent=1))
