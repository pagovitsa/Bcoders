"""Verify the boundary cases uncovered after v4, and replay the existing test cases."""
import importlib.util
import sys
import io
import json
import runpy
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).parent
# The forked pool must be able to resolve the named worker by module.
spec = importlib.util.spec_from_file_location('writer_checks', root.parent / 'confirm4/check.py')
module = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = module
spec.loader.exec_module(module)
checks = vars(module)
v5 = runpy.run_path(str(root / 'v5.py'))
a = checks['A']
assert checks['compare'](v5) == checks['compare'](checks['v4'])
checks['v4'].update(v5)
assert checks['handoff']() == 'stale_hold'
assert checks['handoff'](True) == 'confirmed'
races = [checks['race'](pending) for pending in (False, True)]
assert all(r['receipts'] == 2 and r['unauthorized_confirmations'] == 0 for r in races)

with TemporaryDirectory() as name:
    d = Path(name)
    checks['seed'](d)

    def send(row):
        return v5['deliver'](d, row, '1', lambda: 5)

    for done in (False, True):
        for generation in (2**63, -2**63 - 1):
            assert send((*a[:2], generation, a[3])) == 'roster_hold'
        expected = [a] if done else []
        checks['state'](d, expected, expected)
        if not done:
            assert send(a) == 'written'
    assert send(a) == 'confirmed'
    checks['update'](d, "UPDATE jobs SET payload='4'")
    assert send(a) == 'stale_hold'
    assert send((*a[:3], '4')) == 'conflict'
    checks['state'](d, [a], [a])

trial = runpy.run_path(str(root / 'run.py'))
trial['fixed'].update(v5)
stream = io.StringIO()
with redirect_stdout(stream):
    trial['main']()
assert json.loads(stream.getvalue()) == json.loads((root / 'results.json').read_text())
print(json.dumps(dict(generation_denials=4, changed_job='stale_hold', conflicting_receipt='conflict',
                      v2_matrix='identical', writer_checks='identical', races=races), indent=2))
