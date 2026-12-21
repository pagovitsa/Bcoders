"""Run from repository root with python3 -B."""
import json
import sys
import hashlib
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, 'experiments/r38')
from loader import prepare

def read(name):
    return json.loads((here / (name+'.json')).read_text())

def save(name, value):
    data = json.dumps(value, ensure_ascii=False, indent=1)+'\n'
    path = here / (name+'.json')
    if path.exists():
        assert path.read_text() == data, name
    else:
        path.write_text(data)

roles = {r['id']: r for r in json.loads(Path('office/registry.json').read_text())}
pilot = [1,4,5,11,13,50]
others = sorted(set(roles)-set(pilot))
groups = [pilot]+[others[i:i+15] for i in range(0,45,15)]

def key(t):
    return str(t['id'])+t['case']

def freeze():
    cases = [t for i in '123' for t in read('c'+i)]
    assert len(cases)==len({t['task'] for t in cases})==102
    index = {key(t):t for t in cases}
    manifest = {}
    for g, ids in enumerate(groups):
        plain, skilled = [], []
        for i in ids:
            r = roles[i]
            if i in pilot:
                skill = prepare(i,'trial',True)[0]['skill']
            else:
                skill = '\n'.join(['# '+r['role'], *[k+': '+r[k] for k in
                    ('activation','input','method','output','accept','boundary')],
                    'Verify the weakest assumption with a counterexample. Respect the boundary.'])
            manifest[i] = hashlib.sha256(skill.encode()).hexdigest()
            tasks = {}
            for case in 'AB':
                k = str(i)+case
                t = index[k]
                assert len(t['checks'])==3 and all(t['checks'])
                assert not any(c in t['task'] for c in t['checks']), k
                tasks[k] = t['task']
            base = dict(role=r['role'], tasks=tasks)
            plain.append(base)
            skilled.append(dict(**base,skill=skill))
        save('p'+str(g),plain)
        save('s'+str(g),skilled)
    save('manifest',manifest)

def answers(g, arm):
    rows = read(arm+str(g))
    expected = {str(i)+x for i in groups[g] for x in 'AB'}
    assert set(rows)==expected
    for k,v in rows.items():
        assert isinstance(v,str) and 0<len(v.split())<=45, (k,len(v.split()))
    return rows

if __name__=='__main__':
    freeze()
    print('102 tasks, 306 checks, 51 paired profiles')
