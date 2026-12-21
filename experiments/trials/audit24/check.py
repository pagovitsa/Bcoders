"""Independent fixtures and persisted-state assertions for the original R24 engine."""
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


SOURCE = Path(__file__).resolve().parents[1] / 'r24' / 'engine.py'
engine = runpy.run_path(str(SOURCE))
advance = engine['advance']
A = ('east', 'publish', 7, 'identical')
B = ('west', *A[1:])
NEW = (*A[:2], 8, A[3])
WRONG = (*A[:3], 'different')
YES = (('first', 1), ('second', 1))


@contextmanager
def fixture(votes=YES, author='owner'):
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        engine['initialize'](folder)
        with closing(sqlite3.connect(folder / 'queue.db')) as db, db:
            for row, writer, reviewers in [(A, author, votes), (B, 'owner', (('x', 1), ('y', 1)))]:
                db.execute('INSERT INTO jobs VALUES(?,?,?,?,?,10)', (*row, writer))
                db.executemany('INSERT INTO votes VALUES(?,?,?,?,?,?)', [(*row, *v) for v in reviewers])
        yield folder


def verify(folder, levels):
    """0 absent, 1 staged, 2 pending, 3 complete. Compare full rows, including duplicates."""
    for file, tables in [('queue', [('archive', 3), ('p2', 3), ('pending', 2)]),
                         ('staging', [('delivery', 1)])]:
        with closing(sqlite3.connect(folder / (file + '.db'))) as db:
            for table, threshold in tables:
                rows = sorted(db.execute(f'SELECT * FROM {table}'))
                expected = sorted(row for row, level in levels.items() if level >= threshold)
                assert rows == expected, (table, rows, expected)


def race(folder, expected):
    rows = [row for row, states in expected.items() for _ in states]
    gate = Barrier(len(rows), timeout=10)

    def claim(row):
        return row, advance(folder, row, 'owner', lambda: 9, gate=gate)

    with ThreadPoolExecutor(max_workers=len(rows)) as pool:
        actual = sorted(pool.map(claim, rows))
    assert actual == sorted((row, state) for row, states in expected.items() for state in states), actual


def interrupt(folder, phase):
    child = multiprocessing.get_context('fork').Process(
        target=advance, args=(folder, A, 'owner', lambda: 9), kwargs={'kill': phase})
    child.start()
    child.join(10)
    if child.is_alive():
        child.kill()
        child.join()
        raise TimeoutError(phase)
    assert child.exitcode == -signal.SIGKILL, (phase, child.exitcode)


def restarts():
    levels = dict(before_stage=0, after_stage=1, before_pending=1, after_pending=2,
                  before_p2=2, after_p2=3)
    fresh = ['written', 'confirmed']
    repeated = ['confirmed', 'confirmed']
    for phase, level in levels.items():
        with fixture() as folder:
            interrupt(folder, phase)
            verify(folder, {A: level})
            race(folder, {A: repeated if level == 3 else fresh, B: fresh})
            verify(folder, {A: 3, B: 3})
            race(folder, {A: repeated, B: repeated, WRONG: ['conflict']})
            verify(folder, {A: 3, B: 3})
    return levels


def succession():
    with fixture() as folder:
        interrupt(folder, 'after_pending')
        verify(folder, {A: 2})
        with closing(sqlite3.connect(folder / 'queue.db')) as db, db:
            assert db.execute('UPDATE jobs SET generation=8 WHERE project=?', (A[0],)).rowcount == 1
            db.execute("INSERT INTO votes VALUES(?,?,?,?,'third',1)", NEW)
        race(folder, {A: ['stale_hold'], NEW: ['review_hold'], B: ['written']})
        verify(folder, {A: 2, B: 3})
        with closing(sqlite3.connect(folder / 'queue.db')) as db, db:
            db.execute("INSERT INTO votes VALUES(?,?,?,?,'fourth',1)", NEW)
        race(folder, {A: ['stale_hold'] * 2, NEW: ['written', 'confirmed'], B: ['confirmed']})
        verify(folder, {A: 2, NEW: 3, B: 3})
        race(folder, {A: ['stale_hold'], NEW: ['confirmed'], B: ['confirmed']})
        verify(folder, {A: 2, NEW: 3, B: 3})
        return dict(old='pending', new_one_vote='review_hold', receipts=[NEW, B])


def conflict():
    with fixture() as folder:
        with closing(sqlite3.connect(folder / 'staging.db')) as db, db:
            db.execute('INSERT INTO delivery VALUES(?,?,?,?)', WRONG)
        race(folder, {A: ['conflict'] * 2, B: ['written', 'confirmed']})
        verify(folder, {WRONG: 1, B: 3})
        return 'conflict'


def deadline(write):
    with fixture() as folder:
        result = write(folder, A, 'owner', iter((9, 10)).__next__)
        verify(folder, {A: 2})
        assert result == 'expired'
        return result


def mutant():
    source = SOURCE.read_text(encoding='utf-8')
    assert source.count('now >= job[3]') == 1
    broken = {}
    exec(source.replace('now >= job[3]', 'now > job[3]'), broken)
    try:
        deadline(broken['advance'])
    except AssertionError as error:
        assert error.args == (('archive', [A], []),), error
        return 'late_receipt_detected'
    raise AssertionError('late receipt missed')


def approvals(votes, author='owner'):
    with fixture(votes, author) as folder:
        result = advance(folder, A, author, lambda: 9)
        assert result in ('written', 'review_hold')
        assert advance(folder, B, 'owner', lambda: 9) == 'written'
        verify(folder, {A: 3 if result == 'written' else 0, B: 3})
        return result


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('checks require assertions')
    checks = dict(interrupted_at_level=restarts(), generation=succession(), staged_conflict=conflict(),
                  final_deadline=deadline(advance), mutation=mutant())
    for case, votes in [('one_positive', YES[:1]), ('self', (YES[0], ('owner', 1))),
                        ('one_rejection', (YES[0], ('second', 0)))]:
        checks[case] = approvals(votes)
        assert checks[case] == 'review_hold'
    observations = {case: approvals((YES[0], (reviewer, 1))) for case, reviewer in [
        ('empty_reviewer', ''), ('space_reviewer', ' '), ('padded_author_as_reviewer', 'owner '),
        ('padded_duplicate', 'first ')]}
    observations['empty_author'] = approvals(YES, '')
    observations['two_positive_one_negative'] = approvals((*YES, ('third', 0)))
    print(json.dumps(dict(checks=checks, observations=observations), indent=2))
