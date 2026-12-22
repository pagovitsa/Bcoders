from pathlib import Path
from base64 import b64decode
import json,secrets
root=Path(__file__).parent
records={}
order={}
for case in 'abc':
    ids=[a+r+case for a in 'ABCD' for r in '123']
    secrets.SystemRandom().shuffle(ids)
    review={}
    for n,key in enumerate(ids,1):
        alias=case+str(n)
        row=json.loads((root/'runs'/f'{key}.json').read_text())
        (root/f'{alias}.jpg').write_bytes(b64decode(row.pop('image')))
        records[key]=row
        order[alias]=key
        review[alias]=(root/f'{key}.js').read_text()
    (root/f'blind-{case}.json').write_text(json.dumps(review,ensure_ascii=False,indent=1)+'\n')
for name,data in [('order',order),('records',records)]:
    (root/f'{name}.json').write_text(json.dumps(data,sort_keys=True,indent=1)+'\n')
