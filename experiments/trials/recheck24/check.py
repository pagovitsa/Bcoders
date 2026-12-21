"""Independent fixtures for R24 v2. Preserve the mixed-type roster counterexample."""
import json
import multiprocessing
import runpy
import signal
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier


ROOT = Path(__file__).resolve().parents[1]
initialize = runpy.run_path(str(ROOT / 'r24/engine.py'))['initialize']
v2 = runpy.run_path(str(ROOT / 'r24fix/v2.py'))
deliver = v2['deliver']
A = ('west', 'scan', 3, 'same')
B = ('east', 'print', 3, 'same')
OTHER = [('project', 'east', 'scan', 3), ('task', 'west', 'print', 3),
         ('generation', 'west', 'scan', 2)]


@contextmanager
def queue(folder):
    with closing(sqlite3.connect(folder / 'queue.db')) as db, db:
        yield db


@contextmanager
def fixture(second='two'):
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        initialize(folder)
        grants = []
        with queue(folder) as db:
            for row, writer, pair in [(A, 'writer', ('one', second)), (B, 'editor', ('x', 'y'))]:
                db.execute('INSERT INTO jobs VALUES(?,?,?,?,?,9)', (*row, writer))
                grants.append((*row[:3], writer, 'writer'))
                for judge in pair:
                    grants.append((*row[:3], judge, 'judge'))
                    db.execute('INSERT INTO votes VALUES(?,?,?,?,?,1)', (*row, judge))
        for key, *scope in OTHER:
            grants.extend([(*scope, key, 'judge'), (*scope, key + '-author', 'writer')])
        v2['install'](folder, grants)
        yield folder


def verify(folder, level, other=False):
    for file, tables in [('queue', [('archive', 3), ('p2', 3), ('pending', 2)]),
                         ('staging', [('delivery', 1)])]:
        with closing(sqlite3.connect(folder / (file + '.db'))) as db:
            for table, threshold in tables:
                actual = sorted(db.execute(f'SELECT * FROM {table}'))
                expected = sorted(([A] if level >= threshold else []) + ([B] if other else []))
                assert actual == expected, (table, actual, expected)


def race(folder, author, level, expected_a, expected_b=('confirmed', 'written')):
    gate = Barrier(4, timeout=10)

    def claim(row):
        return deliver(folder, row, author if row == A else 'editor', lambda: 8, gate=gate)

    with ThreadPoolExecutor(max_workers=4) as pool:
        states = list(pool.map(claim, (A, A, B, B)))
    verify(folder, level, other=True)
    assert sorted(states[:2]) == sorted(expected_a), states
    assert sorted(states[2:]) == sorted(expected_b), states


def stop_at_pending(folder):
    child = multiprocessing.get_context('fork').Process(
        target=deliver, args=(folder, A, 'writer', lambda: 8), kwargs={'kill': 'after_pending'})
    child.start()
    child.join(10)
    if child.is_alive():
        child.kill()
        child.join()
        raise TimeoutError('after_pending')
    assert child.exitcode == -signal.SIGKILL, child.exitcode
    verify(folder, 2)


def blocked(field, value, late, *, mutant=False):
    with fixture() as folder:
        if late:
            stop_at_pending(folder)
        author = 'writer'
        expected = 'roster_hold'
        with queue(folder) as db:
            if mutant:
                db.execute('DROP TRIGGER check_p2')
            if field == 'author':
                author = value
                updated = db.execute("UPDATE jobs SET author=? WHERE project='west'", (author,))
            else:
                if field != 'reviewer' or value == 'writer':
                    expected = 'review_hold'
                updated = db.execute(f"UPDATE votes SET {field}=? WHERE reviewer='two'", (value,))
            assert updated.rowcount == 1
        # A failed queue trigger cannot undo a separately committed staging row.
        level = 2 if late else int(expected == 'roster_hold')
        race(folder, author, level, [expected] * 2)
        race(folder, author, level, [expected] * 2, ['confirmed'] * 2)
        return expected


def substitutions():
    cases = {
        'empty_author': ('author', ''), 'unknown_author': ('author', 'editor'),
        'empty': ('reviewer', ''), 'space': ('reviewer', ' '), 'alias': ('reviewer', 'one '),
        'self': ('reviewer', 'writer'), 'padded_self': ('reviewer', 'writer '),
        'case': ('reviewer', 'TWO'), 'nul': ('reviewer', 'two\x00'),
        'blob_self': ('reviewer', b'writer'), 'blob_duplicate': ('reviewer', b'one'),
        'blob_space': ('reviewer', b' '), 'rejected': ('accepted', 0),
        'different_payload': ('payload', 'other'),
    }
    for key, *_ in OTHER:
        cases[key + '_judge'] = ('reviewer', key)
        cases[key + '_writer'] = ('author', key + '-author')
    return {stage: {key: blocked(*args, late) for key, args in cases.items()}
            for stage, late in [('before_pending', False), ('after_pending', True)]}


def controls():
    with fixture() as folder:
        race(folder, 'writer', 3, ['confirmed', 'written'])
        race(folder, 'writer', 3, ['confirmed'] * 2, ['confirmed'] * 2)
        assert deliver(folder, (*A[:3], 'other'), 'writer', lambda: 8) == 'conflict'
        assert deliver(folder, A, 'editor', lambda: 9) == 'confirmed'
        verify(folder, 3, other=True)
    with fixture() as folder:
        assert deliver(folder, A, 'editor', lambda: 8) == 'stale_hold'
        assert deliver(folder, A, 'writer', lambda: 9) == 'expired'
        verify(folder, 0)
    with fixture() as folder:
        assert deliver(folder, A, 'writer', iter((8, 9)).__next__) == 'expired'
        verify(folder, 2)
    try:
        blocked('reviewer', 'generation', True, mutant=True)
    except AssertionError as error:
        assert error.args == (('archive', sorted([A, B]), [B]),), error
    else:
        raise AssertionError('missing final gate went undetected')
    return dict(valid_receipts=[A, B], replay='confirmed', changed_payload='conflict',
                wrong_caller_before='stale_hold', wrong_caller_after='confirmed',
                deadline=['expired', 'expired'],
                mutation='unexpected_archive_row_detected')


def mixed_roster():
    observations = {}
    for key, actor in [('blob_self', b'writer'), ('blob_duplicate', b'one'), ('blob_space', b' ')]:
        with fixture(second=actor) as folder:
            with queue(folder) as db:
                types = db.execute("SELECT typeof(actor),role FROM roster WHERE project='west' "
                                   "AND task='scan' AND generation=3 ORDER BY 1,2").fetchall()
                assert types == [('blob', 'judge'), ('text', 'judge'), ('text', 'writer')]
            race(folder, 'writer', 3, ['confirmed', 'written'])
            observations[key] = dict(judge_storage='blob', unexpected_receipt=A)
    return observations


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('checks require assertions')
    print(json.dumps(dict(controls=controls(), trusted=substitutions(),
                          malformed_roster_v2=mixed_roster()), indent=2))
