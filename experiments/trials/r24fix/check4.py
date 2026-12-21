"""Compare the same synthetic assignment before and after the writer guard."""
from contextlib import closing, redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
import io
import json
import runpy
import sqlite3

root = Path(__file__).parent
trial = runpy.run_path(str(root / 'run.py'))
base, a = trial['base'], trial['a']


def check(version):
    engine = runpy.run_path(str(root / f'{version}.py'))
    with TemporaryDirectory() as name:
        d = Path(name)
        base['seed'](d, 'clean')
        engine['install'](d, [*trial['roster'], (*a[:3], '1', 'writer')])
        with closing(sqlite3.connect(d/'queue.db')) as q, q:
            q.execute("UPDATE jobs SET author='1' WHERE project='north'")

        def attempt(author, row=a):
            return engine['deliver'](d, row, author, lambda: 9)

        def probe():
            state = base['snapshot'](d)
            results = {label: attempt(actor) for label, actor in
                       [('integer', 1), ('boolean', True), ('other_writer', 'maker')]}
            assert base['snapshot'](d) == state
            return results

        before = probe()
        assert attempt('1') == 'written'
        after = probe()
        assert attempt('1') == 'confirmed'
        assert base['snapshot'](d)['archive'] == [a]
        if version == 'v4':
            for key in [2.0, '2', b'2']:
                assert attempt('1', (*a[:2], key, a[3])) == 'roster_hold'
            with closing(sqlite3.connect(d/'queue.db')) as q, q:
                q.execute("UPDATE jobs SET generation=3 WHERE project='north'")
            assert attempt('1') == 'stale_hold'
        return dict(before=before, after=after)


observed = check("v3")
assert set(observed['after'].values()) == {'confirmed'}
protected = check("v4")
assert protected['before'] == protected['after'] == {
    'integer': 'roster_hold', 'boolean': 'roster_hold', 'other_writer': 'stale_hold'}
trial['fixed'].update(runpy.run_path(str(root/'v4.py')))
buffer = io.StringIO()
with redirect_stdout(buffer):
    trial['main']()
assert json.loads(buffer.getvalue()) == json.loads((root/'results.json').read_text())
print(json.dumps(dict(v3=observed, v4=protected, wrong_generation_types=3,
                      reassignment='stale_hold', v2_matrix='identical'), indent=2))
