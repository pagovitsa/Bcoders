"""Reject malformed roster IDs before installation and preserve v2 behavior on valid rosters."""
from contextlib import closing,redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
import io
import json
import runpy
import sqlite3

root=Path(__file__).parent
trial=runpy.run_path(str(root/'run.py'))
v3=runpy.run_path(str(root/'v3.py'))
rows=trial['roster']
samples=[b'maker',b'j1',b' ',0, True, None, ' ', 'J1', 'j1 ', 'j1\x00', 'j1\u200b']
for actor in samples:
    with TemporaryDirectory() as name:
        d=Path(name)
        trial['base']['seed'](d,'clean')
        grant=(*rows[2][:3],actor,'judge')
        try:
            v3['install'](d,[*rows,grant])
        except ValueError as exc:
            assert str(exc)=='invalid roster input'
        else:
            raise RuntimeError('invalid actor accepted')
        with closing(sqlite3.connect(d/'queue.db')) as q:
            assert not q.execute("SELECT name FROM sqlite_schema WHERE name='roster'").fetchall()
# Reuse the complete v2 regression matrix against the final installer.
trial['fixed'].update(install=v3['install'],deliver=v3['deliver'])
stream=io.StringIO()
with redirect_stdout(stream):
    trial['main']()
assert json.loads(stream.getvalue())==json.loads((root/'results.json').read_text())
with TemporaryDirectory() as name:
    folder=Path(name)
    trial['init'](folder,'clean')
    row=trial['a']
    deliver=v3['deliver']
    assert deliver(folder,row,'j1',lambda:9)=='roster_hold'
    assert deliver(folder,row,'maker',lambda:9)=='written'
    assert deliver(folder,row,'j1',lambda:9)=='roster_hold'
    assert deliver(folder,row,'maker',lambda:9)=='confirmed'
    assert trial['base']['snapshot'](folder)['archive']==[row]
print(json.dumps({'rejected_before_schema':len(samples),'v2_matrix':'identical'},indent=2))
