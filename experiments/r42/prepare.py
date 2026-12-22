from pathlib import Path
import json
root=Path(__file__).parent
src=Path('experiments/r40')
def local(i):
    return (src/f'packages/bc-role-{i}/SKILL.md').read_text()
def external(i):
    return json.loads((src/f'ext{(i-1)//17+1}.json').read_text())[str(i)]['method']
for arm in 'ABCDE':
    inputs={}
    for c in 'abc':
        brief=(root/f'{c}.md').read_text()
        adaptive=local(27) if 'order' in brief else external(15) if 'booking' in brief else ''
        inputs[c]=[brief,dict(A='',B=local(27)+local(19),C=external(15)+external(40),D=adaptive,E='')[arm]]
    path=root/(arm+'.json')
    data=json.dumps(inputs,ensure_ascii=False,indent=1)+'\n'
    if path.exists():assert data==path.read_text()
    else:path.write_text(data)
