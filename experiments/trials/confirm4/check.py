"""Independent R24 writer checks on local SQLite, Linux only."""
import json
import multiprocessing
import runpy
import sqlite3
from contextlib import closing, nullcontext
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

root = Path(__file__).resolve().parents[1]
initialize = runpy.run_path(str(root / 'r24/engine.py'))['initialize']
v3, v4 = [runpy.run_path(str(root / f'r24fix/v{i}.py')) for i in (3, 4)]
A, B = ('1', '2', 1, '3'), ('2', '2', 1, '3')
roles = {A: ('1', 'alt', '2', 'j'), B: ('alt', '2', '1', 'j')}


def seed(d, pending=False):
    initialize(d)
    v4['install'](d, [(*row[:3], actor, role) for row, actors in roles.items()
                      for actor, role in zip(actors, ('writer', 'writer', 'judge', 'judge'))])
    with closing(sqlite3.connect(d/'queue.db')) as q, q:
        for row, (writer, _, judge, other) in roles.items():
            q.execute('INSERT INTO jobs VALUES(?,?,?,?,?,10)', (*row, writer))
            q.executemany('INSERT INTO votes VALUES(?,?,?,?,?,1)', [(*row, judge), (*row, other)])
        if pending:
            with closing(sqlite3.connect(d/'staging.db')) as s, s:
                s.executemany('INSERT INTO delivery VALUES(?,?,?,?)', [A, B])
            q.executemany('INSERT INTO pending VALUES(?,?,?,?)', [A, B])


def state(d, pending=(), done=()):
    for db, tables in [('staging', ['delivery']), ('queue', ['pending', 'p2', 'archive'])]:
        with closing(sqlite3.connect(d/f'{db}.db')) as conn:
            for table in tables:
                rows = conn.execute(f'SELECT * FROM {table} ORDER BY project').fetchall()
                assert rows == list(pending if table in ('delivery', 'pending') else done), (table, rows)


def update(d, sql):
    with closing(sqlite3.connect(d/'queue.db')) as q, q:
        assert q.execute(sql + " WHERE project='1'").rowcount == 1


def compare(version):
    with TemporaryDirectory() as name:
        d = Path(name)
        seed(d)

        def claim(actor, row=A):
            return version['deliver'](d, row, actor, lambda: 5)

        def probes():
            return {label: claim(actor) for label, actor in
                    [('integer', 1), ('boolean', True), ('backup', 'alt'), ('reviewer', '2')]}

        before = probes()
        state(d)
        assert claim('1') == 'written'
        after = probes()
        assert claim('1') == 'confirmed'
        update(d, "UPDATE jobs SET author='alt'")
        swap = {actor: claim(actor) for actor in ('1', 'alt')}
        update(d, 'UPDATE jobs SET generation=2')
        stale = claim('alt')
        state(d, [A], [A])
        return dict(before=before, after=after, reassigned=swap, old_generation=stale)


def compete(args):
    return v4['deliver'](*args, lambda: 5, gate=gate)


def race(pending):
    with TemporaryDirectory() as name:
        d = Path(name)
        seed(d, pending)
        tasks = [(d, row, actor) for row, (writer, backup, judge, _) in roles.items()
                 for actor in (writer, writer, backup, judge)]
        ctx = multiprocessing.get_context('fork')
        global gate
        gate = ctx.Barrier(len(tasks), timeout=15)
        receipts = leaks = 0
        with ctx.Pool(len(tasks)) as workers:
            for replay in (False, True):
                result = workers.map(compete, tasks, chunksize=1)
                receipts += result.count('written')
                for i in (0, 4):
                    written = 'confirmed' if replay else 'written'
                    assert sorted(result[i:i+2]) == ['confirmed', written], result
                    leaks += result[i+2:i+4].count('confirmed')
                    assert result[i+2:i+4] == ['stale_hold', 'roster_hold'], result
                state(d, [A, B], [A, B])
        return dict(processes=len(tasks), waves=2, receipts=receipts, unauthorized_confirmations=leaks)


def handoff(skip_guard=False):
    """Interleave a real second connection just before the first caller takes its second lock."""
    with TemporaryDirectory() as name:
        d = Path(name)
        seed(d)
        deliver = v4['deliver']
        connect = sqlite3.connect
        begins = 0

        class Intercept(sqlite3.Connection):
            def execute(self, sql, *params):
                nonlocal begins
                if sql == 'BEGIN IMMEDIATE':
                    begins += 1
                    if begins == 2:
                        with patch.object(sqlite3, 'connect', connect):
                            state(d, [A])
                            update(d, "UPDATE jobs SET author='alt'")
                            assert deliver(d, A, 'alt', lambda: 5) == 'written'
                return super().execute(sql, *params)

        def first_queue(path):
            return connect(path, factory=Intercept if path.name == 'queue.db' else sqlite3.Connection)

        def faulty(q, row, actor):
            if begins != 2:
                return v4['assignment'](q, row, actor)

        control = patch.dict(deliver.__globals__, assignment=faulty) if skip_guard else nullcontext()
        with patch.object(sqlite3, 'connect', first_queue), control:
            result = deliver(d, A, '1', lambda: 5)
        assert begins == 2
        assert deliver(d, A, 'alt', lambda: 5) == 'confirmed'
        state(d, [A], [A])
        return result


def boundaries():
    with TemporaryDirectory() as name:
        d = Path(name)
        seed(d)
        cases = [(A, x) for x in (1, True, 1.0, b'1', None)]
        for index, values in enumerate(([1, b'1'], [2, b'2'], [True, 1.0, '1', b'1'], [3, b'3'])):
            cases.extend((A[:index] + (x,) + A[index+1:], '1') for x in values)
        for done in (False, True):
            for row, actor in cases:
                assert v4['deliver'](d, row, actor, lambda: 5) == 'roster_hold'
            rows = [A] if done else []
            state(d, rows, rows)
            if not done:
                assert v4['deliver'](d, A, '1', lambda: 5) == 'written'
        try:
            v4['deliver'](d, ('1', '2', 2**63, '3'), '1', lambda: 5)
        except OverflowError:
            overflow = 'OverflowError'
        else:
            raise AssertionError('Check the new generation bound')
        update(d, "UPDATE jobs SET payload='4'")
        previous = v4['deliver'](d, A, '1', lambda: 5)
        assert previous == 'confirmed'
        state(d, [A], [A])
        return dict(type_denials=2*len(cases), oversized_generation=overflow,
                    previous_payload_same_generation=previous)


if __name__ == '__main__':
    old, new = compare(v3), compare(v4)
    assert old['after'] == dict(integer='confirmed', boolean='confirmed',
                                backup='confirmed', reviewer='roster_hold')
    assert old['reassigned']['1'] == old['old_generation'] == 'confirmed'
    assert new['before'] == new['after'] == dict(integer='roster_hold', boolean='roster_hold',
                                                backup='stale_hold', reviewer='roster_hold')
    assert new['reassigned'] == {'1': 'stale_hold', 'alt': 'confirmed'}
    assert new['old_generation'] == 'stale_hold'
    outcome, mutant = handoff(), handoff(skip_guard=True)
    assert outcome == 'stale_hold' and mutant == 'confirmed'
    print(json.dumps(dict(v3=old, v4=new, before_pending=race(False), after_pending=race(True),
                          second_lock=outcome, missing_second_guard=mutant, bounds=boundaries()), indent=2))
