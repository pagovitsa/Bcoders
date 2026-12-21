"""Controlled mutation experiment on disposable copies only, without AI or network."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile

here = Path(__file__).resolve().parent
office = here.parents[1] / 'office'
original = (office / 'selection.mjs').read_text()
asset = Path.home() / '.agents/skills/100x/assets/property-checker.mjs'
digest = hashlib.sha256(asset.read_bytes()).hexdigest()
if digest != 'a17181d4a30bef97e67e314446aa8d3b3fb102bdf5378e3e7e2cb39a4c8fd64d':
    raise ValueError('Expected the reviewed checker from 100x 0.1.9')
model = (here / 'model.mjs').read_text()
header = asset.read_text().split('// ---- The implementation', 1)[0]
engine = asset.read_text().split('// ---- ENGINE.', 1)[1].split('\n', 1)[1]
examples = (office / 'lab.mjs').read_text().split("const a={attempt:'a'", 1)[1].split('assert.equal((await overview()', 1)[0]
examples = "import {compare} from './selection.mjs'\nimport assert from 'node:assert/strict'\nconst a={attempt:'a'" + examples
faults = {
    'clean': None,
    'bonus-ignored': ('gain>=delta', 'gain>delta'),
    'prefer-larger': ('a.bytes-b.bytes', 'b.bytes-a.bytes'),
    'order-breaks-ties': ('a.source.localeCompare(b.source)', '0'),
    'allow-ineligible': ('filter(e=>e.eligible)', 'filter(e=>true)'),
}

def run(*args):
    p = subprocess.run(['node', *args], cwd=d, capture_output=True, text=True, timeout=15)
    if p.returncode not in (0, 1) or p.stderr and 'AssertionError' not in p.stderr:
        raise RuntimeError(p.stderr[:500])
    return p

with tempfile.TemporaryDirectory() as d:
    work = Path(d)
    (work / 'examples.mjs').write_text(examples)
    (work / 'model.mjs').write_text(model)
    (work / 'checker.mjs').write_text(header + model + '\n' + engine)
    rows = []
    for fault, edit in faults.items():
        if edit and original.count(edit[0]) != 1:
            raise ValueError(f'Update mutation {fault}')
        (work / 'selection.mjs').write_text(original.replace(*edit) if edit else original)
        base = run('examples.mjs')
        plain = run('model.mjs', '--plain')
        checked = run('checker.mjs', '--json')
        info = json.loads(checked.stdout)
        failed = [x['name'] for x in info['checks'] if not x['ok']]
        if not info['exhaustive'] or bool(failed) != bool(checked.returncode):
            raise RuntimeError(info)
        if not edit and (base.returncode or plain.returncode or checked.returncode):
            raise RuntimeError(info['checks'])
        rows.append(dict(case=fault, examplesFailed=bool(base.returncode),
                         enumerationFailed=bool(plain.returncode), checkerFailed=failed,
                         transitions=info['transitions'], states=info['states']))
    print(json.dumps(dict(asset=digest, source=hashlib.sha256(original.encode()).hexdigest(),
                          engine=info['engine'], results=rows), indent=2))
