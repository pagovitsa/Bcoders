"""Replay the independent v2 matrix on v3 and check who may confirm a receipt."""
import json
import runpy
from pathlib import Path
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[1]
prior = runpy.run_path(str(ROOT / 'recheck24/check.py'))
v3 = runpy.run_path(str(ROOT / 'r24fix/v3.py'))
A, B = prior['A'], prior['B']
queue, verify = prior['queue'], prior['verify']
deliver = v3['deliver']


def race(folder, author, level, *states):
    # V3 must reject a foreign writer before even the first staging write.
    if author != 'writer' and level == 1:
        level = 0
    prior['race'](folder, author, level, *states)


def trusted():
    # Bind only the freshly loaded copy of the previous independent test.
    prior['blocked'].__globals__.update(v2=v3, deliver=deliver, race=race)
    results = prior['substitutions']()
    baseline = json.loads((ROOT / 'recheck24/results.json').read_text())['trusted']
    assert results == baseline
    with prior['fixture']() as folder:
        callers = ['editor', 'one', 'project-author', 'task-author', 'generation-author', b'writer']
        for level in (0, 3):
            if level:
                race(folder, 'writer', 3, ['confirmed', 'written'])
            for actor in callers:
                assert deliver(folder, A, actor, lambda: 8) == 'roster_hold', actor
            verify(folder, level, other=bool(level))
        assert deliver(folder, A, 'writer', lambda: 9) == 'confirmed'
        assert deliver(folder, A, 'editor', lambda: 9) == 'roster_hold'
        assert deliver(folder, (*A[:3], 'other'), 'writer', lambda: 8) == 'conflict'
        verify(folder, 3, other=True)
    return dict(matched={key: len(rows) for key, rows in results.items()},
                blocked_callers_each_phase=len(callers), editor_at_deadline='roster_hold',
                owner_at_deadline='confirmed', receipts=[A, B])


def invalid_lists():
    rejected = []
    for actor in (b'writer', b'one', b' '):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            prior['initialize'](folder)
            grants = [(*A[:3], 'writer', 'writer'), (*A[:3], 'one', 'judge'), (*A[:3], actor, 'judge')]
            try:
                v3['install'](folder, grants)
            except ValueError as exc:
                assert str(exc) == 'invalid roster input'
            else:
                raise AssertionError(('BLOB accepted', actor))
            with queue(folder) as db:
                assert not db.execute("SELECT name FROM sqlite_schema WHERE name IN "
                                      "('roster','check_pending','check_p2')").fetchall()
            verify(folder, 0)
            rejected.append(repr(actor))
    return rejected


def observe(writer, callers, *, additional_writer=None):
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        prior['initialize'](folder)
        grants = [(*A[:3], writer, 'writer')]
        if additional_writer:
            grants.append((*A[:3], additional_writer, 'writer'))
        with queue(folder) as db:
            db.execute('INSERT INTO jobs VALUES(?,?,?,?,?,9)', (*A, writer))
            for judge in ('one', 'two'):
                db.execute('INSERT INTO votes VALUES(?,?,?,?,?,1)', (*A, judge))
                grants.append((*A[:3], judge, 'judge'))
        v3['install'](folder, grants)
        before = [deliver(folder, A, actor, lambda: 8) for actor in callers]
        verify(folder, 0)
        assert deliver(folder, A, writer, lambda: 8) == 'written'
        after = [deliver(folder, A, actor, lambda: 8) for actor in callers]
        assert deliver(folder, A, writer, lambda: 8) == 'confirmed'
        verify(folder, 3)
        return {repr(actor): [first, second] for actor, first, second in zip(callers, before, after)}


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('checks require assertions')
    numeric = observe('1', [1, True])
    secondary = observe('writer', ['backup'], additional_writer='backup')
    for pair in [*numeric.values(), *secondary.values()]:
        assert pair == ['stale_hold', 'confirmed'], pair
    print(json.dumps(dict(rejected_before_schema=invalid_lists(), trusted=trusted(),
                          numeric_text_id=numeric, second_writer=secondary), indent=2))
