"""Mutate copies only. Never change service policy or recorded submissions."""
from tempfile import TemporaryDirectory
from pathlib import Path
import shutil
import json
import audit

source = audit.HERE
audit.audit()
with TemporaryDirectory() as tmp:
    root = Path(tmp)
    audit.HERE = root/'experiments/r39'
    audit.HERE.mkdir(parents=True)
    (root/'office').mkdir()
    shutil.copy(source/'../../office/registry.json', root/'office')
    for f in source.glob('*.json'):
        shutil.copy(f,audit.HERE)
    mutations = [
        ('s0',lambda x:x[0].update(skill='stale')),
        ('p1',lambda x:x[0].update(checks=['leak'])),
        ('blind1',lambda x:x['1A'].update(L='changed')),
        ('v2',lambda x:x.update({'18A':['0001','1110']})),
        ('results',lambda x:x['1'].update(decision='activate')),
        ('a3',lambda x:x.pop('51A')),
    ]
    for name,change in mutations:
        path = audit.HERE/(name+'.json')
        previous = path.read_bytes()
        value = json.loads(previous)
        change(value)
        path.write_text(json.dumps(value))
        try:
            audit.audit()
        except AssertionError:
            pass
        else:
            raise RuntimeError('missed '+name)
        path.write_bytes(previous)
        audit.audit()
    print('6/6 invalid copies rejected and clean versions restored')
