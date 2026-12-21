"""Reproduce the R24 protocol on Linux using only the Python standard library."""
import json
import multiprocessing as mp
import runpy
import shutil
import signal
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory


engine = runpy.run_path(str(Path(__file__).with_name('engine.py')))
A = ('north', 'same', 2, 'file-A')
B = ('south', 'same', 2, 'file-B')
BAD = (*A[:3], 'other-file')
STATES = ('written', 'confirmed', 'plan_hold', 'conflict', 'expired', 'stale_hold', 'review_hold')
PHASES = ('before_stage', 'after_stage', 'before_pending', 'after_pending', 'before_p2', 'after_p2')
BLOCKED = {'reassigned': 'stale_hold', 'expired': 'expired', 'self': 'review_hold',
           'rejected': 'review_hold', 'foreign_vote': 'review_hold', 'conflict': 'conflict'}


def seed(folder, case):
    engine['initialize'](folder)
    with closing(sqlite3.connect(folder / 'queue.db')) as queue, queue:
        for row in (A, B):
            queue.execute("INSERT INTO jobs VALUES(?,?,?,?,?,?)", (*row, 'maker', 10))
            for reviewer in ('j1', 'j2'):
                queue.execute("INSERT INTO votes VALUES(?,?,?,?,?,1)", (*row, reviewer))
    if case == 'conflict':
        with closing(sqlite3.connect(folder / 'staging.db')) as stage, stage:
            stage.execute("INSERT INTO delivery VALUES(?,?,?,?)", BAD)


def worker(folder, row, gate, safe_stop, kill, case, restart):
    expiry = case == 'expired' and row == A
    ticks = iter((10 if expiry and restart else 9, 10 if expiry else 9))
    status = engine['advance'](folder, row, 'maker', ticks.__next__, gate=gate, safe_stop=safe_stop, kill=kill)
    raise SystemExit(10 + STATES.index(status))


def wave(folder, case, *, restart=False, safe_stop=False):
    cut = None
    if not restart:
        if case in PHASES:
            cut = case
        elif case in ('reassigned', 'self', 'rejected', 'foreign_vote'):
            cut = 'after_pending'
    jobs = ([A] if cut else [A, A]) + [B, B]
    ctx = mp.get_context('fork')
    gate = ctx.Barrier(len(jobs), timeout=10)
    children = []
    try:
        for row in jobs:
            args = folder, row, gate, safe_stop, cut if row == A else None, case, restart
            child = ctx.Process(target=worker, args=args)
            child.start()
            children.append(child)
        statuses = []
        for i, child in enumerate(children):
            child.join(10)
            code = child.exitcode
            if cut and i == 0:
                assert code == -signal.SIGKILL, (case, code)
                statuses.append('killed')
            else:
                assert code in range(10, 10 + len(STATES)), (case, code)
                statuses.append(STATES[code-10])
        assert sorted(statuses[-2:]) == (['confirmed', 'confirmed'] if restart else ['confirmed', 'written'])
        return sorted(statuses[:-2])
    finally:
        for child in children:
            if child.is_alive():
                child.kill()
                child.join()


def snapshot(folder):
    data = {}
    for file, tables in [('staging', ['delivery']), ('queue', ['jobs', 'votes', 'pending', 'p2', 'archive'])]:
        # A writer killed before commit may leave a hot journal for SQLite to undo.
        with closing(sqlite3.connect(folder / (file + '.db'))) as db:
            for table in tables:
                data[table] = sorted(db.execute(f"SELECT * FROM {table}"))
    return data


def check(data, level, *, conflict=False):
    for i, table in [(1, 'delivery'), (2, 'pending'), (3, 'p2'), (3, 'archive')]:
        expected = [B]
        if level >= i:
            expected.insert(0, BAD if conflict else A)
        assert data[table] == expected, (table, data[table], expected)


def trial(folder, case):
    initial = folder / 'start'
    initial.mkdir()
    seed(initial, case)
    first = wave(initial, case)
    level = {'before_stage': 0, 'after_stage': 1, 'before_pending': 1,
             'after_pending': 2, 'before_p2': 2, 'after_p2': 3,
             'clean': 3, 'conflict': 1}.get(case, 2)
    expected = {'clean': ['confirmed', 'written'], 'expired': ['expired'] * 2,
                'conflict': ['conflict'] * 2}.get(case, ['killed'])
    assert first == expected, (case, first)
    check(snapshot(initial), level, conflict=case == 'conflict')
    changes = {
        'reassigned': "UPDATE jobs SET generation=3 WHERE project='north'",
        'self': "UPDATE votes SET reviewer='maker' WHERE project='north' AND reviewer='j2'",
        'rejected': "UPDATE votes SET accepted=0 WHERE project='north' AND reviewer='j2'",
        'foreign_vote': "UPDATE votes SET payload='other-file' WHERE project='north' AND reviewer='j2'",
    }
    if case in changes:
        with closing(sqlite3.connect(initial / 'queue.db')) as db, db:
            assert db.execute(changes[case]).rowcount == 1
    before = snapshot(initial)
    result = dict(initial=first, level=level)
    for name in ('safe_stop', 'reconcile'):
        branch = folder / name
        shutil.copytree(initial, branch)
        assert snapshot(branch) == before
        stopped = name == 'safe_stop' and level < 2
        hold = 'plan_hold' if stopped else BLOCKED.get(case)
        state = before
        for attempt in range(2):
            actual = wave(branch, case, restart=True, safe_stop=name == 'safe_stop')
            expected = [hold] * 2 if hold else ['confirmed', 'confirmed' if attempt or level == 3 else 'written']
            assert actual == expected, (case, name, actual, expected)
            if attempt == 0:
                first_restart = actual
            after = snapshot(branch)
            check(after, level if hold else 3, conflict=case == 'conflict')
            if hold or attempt:
                assert after == state
            state = after
        assert state['jobs'] == before['jobs'] and state['votes'] == before['votes']
        result[name] = dict(first=first_restart, second=actual, receipts=len(state['archive']))
    return result


def control(folder):
    # Replace the archive with an unconstrained copy, then replay an existing receipt.
    with closing(sqlite3.connect(folder / 'queue.db')) as queue, queue:
        queue.executescript("""
            ALTER TABLE archive RENAME TO original;
            CREATE TABLE archive AS SELECT * FROM original;
            INSERT INTO archive SELECT * FROM original WHERE project='north';
        """)
    try:
        check(snapshot(folder), 3)
    except AssertionError as error:
        assert error.args[0][0] == 'archive'
        return 'duplicate_detected'
    raise RuntimeError('missed duplicate')


def main():
    if not __debug__:
        raise RuntimeError('checks require assertions')
    report = {}
    for case in ('clean', *PHASES, *BLOCKED):
        with TemporaryDirectory() as tmp:
            report[case] = trial(Path(tmp), case)
            if case == 'clean':
                negative = control(Path(tmp) / 'reconcile')
    print(json.dumps(dict(control=negative, restarts=2, cases=report), indent=2))


if __name__ == '__main__':
    main()
