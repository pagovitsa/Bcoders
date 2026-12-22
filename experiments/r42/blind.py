from pathlib import Path
import secrets,json,shutil
root=Path(__file__).parent
evidence=Path((root/'lastserver').read_text().strip())/'evidence'
order={}
data={}
for c in 'abc':
    ids=[a+r+c for a in 'ABCDE' for r in '123']
    secrets.SystemRandom().shuffle(ids)
    packet={}
    for n,k in enumerate(ids,1):
        alias=c+str(n)
        order[alias]=k
        data[k]=json.loads((evidence/f'{k}.json').read_text())
        packet[alias]=(root/f'{k}.js').read_text()
        shutil.copy(evidence/f'{k}.jpg',root/f'{alias}.jpg')
    (root/f'blind-{c}.json').write_text(json.dumps(packet,ensure_ascii=False,indent=1)+'\n')
for name,value in [('records',data),('order',order)]:
    (root/f'{name}.json').write_text(json.dumps(value,indent=1,sort_keys=True)+'\n')
