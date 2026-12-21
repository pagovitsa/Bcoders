"""Post hoc comparison only, original policy and data are frozen."""
import json
import runpy
from pathlib import Path

here = Path(__file__).parent
govern = runpy.run_path(str(here/'run.py'))
inputs = json.loads((here.parent/'audit18/cases.json').read_text())
out = {}
for name in ['control','decide']:
    choose = govern[name]
    total = {'cost':0,'quality':0,'changes':[]}
    for key,patch,*_ in inputs['cases']:
        case = inputs['base'] | patch
        pick = choose(case)
        if pick == 'pause':
            continue
        i = govern['OPTIONS'].index(pick)
        costs,quality = case['cost'],case['quality']
        if i < 2 and costs[0] == costs[1] and quality[1-i] > quality[i]:
            i = 1-i
            total['changes'].append(key)
        total['cost'] += costs[i]
        total['quality'] += quality[i]
    out[name]=total
print(json.dumps(out,indent=2))
