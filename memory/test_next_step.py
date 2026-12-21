import json
from pathlib import Path
from next_step import next_step

p=json.loads(Path('memory/continuation.json').read_text())
p.update(phase=38,steps=['test']*9,completed=[],active=None,paused=True)
def run(**changes):
    return next_step(dict(p,**changes),lambda r:r.get('proof'))
assert run()=='PAUSED'
p['paused']=False
for i in range(9):
    key=f'R38.{i+1}'
    assert run()=='NEXT '+key+' test'
    assert run(active=key)=='CHECK_EXISTING '+key
    for bad in [dict(step=key,verified=True),dict(step='R38.0',verified=True,proof=True)]:
        try:run(completed=p['completed']+[bad])
        except ValueError:pass
        else:raise AssertionError(bad)
    p['completed'].append(dict(step=key,verified=True,proof=True))
assert run()=='PLAN R39'
print('38 checks passed')
