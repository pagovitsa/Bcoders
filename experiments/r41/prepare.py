"""Create equal project briefs with only the assigned guidance varied."""
from pathlib import Path
import json
root = Path(__file__).parent
prior = Path('experiments/r40')
def local(i):
    return (prior/f'packages/bc-role-{i}/SKILL.md').read_text()
def external(i):
    return json.loads((prior/f'ext{(i-1)//17+1}.json').read_text())[str(i)]['method']
def route(brief):
    text = brief.casefold()
    if 'time' in text or 'minute' in text:
        return local(27)+external(40)
    if 'select' in text:
        return external(15)+external(16)
    return ''
for arm in 'ABCD':
    packet = {}
    for case in 'abc':
        brief = (root/f'{case}.md').read_text()
        instruction = dict(A='',B=local(27)+local(19),C=external(15)+external(40),D=route(brief))[arm]
        packet[case] = dict(brief=brief, guidance=instruction)
    path=root/f'{arm}-input.json'
    data=json.dumps(packet,indent=1,ensure_ascii=False)+'\n'
    if path.exists():
        assert path.read_text()==data
    else:
        path.write_text(data)
