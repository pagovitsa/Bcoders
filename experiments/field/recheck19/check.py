"""Recheck the R19 correction in disposable folders with no external services."""
import hashlib
import json
import runpy
import sqlite3
import subprocess
import sys
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

root = Path(__file__).resolve().parents[1]
pilot = root / 'r19fix/run.py'
api = runpy.run_path(str(pilot))
flow = api['flow']
trace = 'R1.1 P.1 P.2 R1.2 R1.3 R1.4 R2.1'.split()


def stored(folder):
    with closing(sqlite3.connect((folder / 'schedule.db').as_uri() + '?mode=ro', uri=True)) as db:
        log = db.execute('SELECT tick, token FROM log ORDER BY tick').fetchall()
        archive = db.execute('SELECT project, task, generation, payload FROM archive').fetchall()
        pending = db.execute('SELECT * FROM pending').fetchall()
    with closing(sqlite3.connect((folder / 'staging.db').as_uri() + '?mode=ro', uri=True)) as db:
        delivery = db.execute('SELECT project, task, generation, payload FROM delivery').fetchall()
    return log, archive, pending, delivery


def expected(entry):
    source = (root / 'r14/apps' / (entry['id'] + '.tsx')).read_text().encode()
    digest = hashlib.sha256(source).hexdigest()
    assert digest == entry['sha256']
    return ('internal-' + entry['kind'], entry['id'], 2, digest)


def restart(folder):
    # A new interpreter must recover solely from persisted state.
    code = """import runpy, sys
from pathlib import Path
print(runpy.run_path(sys.argv[1])['resume'](Path(sys.argv[2])))"""
    proc = subprocess.run([sys.executable, '-ISB', '-c', code, str(pilot), str(folder)],
                          check=True, timeout=20, capture_output=True, text=True)
    return proc.stdout.strip()


def recovery(entry, event, phase):
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        assert flow(entry, event, folder=folder, interrupt=phase) == 'interrupted'
        log, archive, pending, delivery = stored(folder)
        committed = phase == 'after'
        assert log == list(enumerate(trace[:3 if committed else 2]))
        assert pending == delivery == [expected(entry)]
        assert archive == (delivery if committed else [])
        role = 'reuse' if event == 'reuse' else 'team'
        assert restart(folder) == role
        final = stored(folder)
        assert final[0] == list(enumerate(trace))
        assert final[1] == final[3] == delivery
        assert restart(folder) == role
        assert stored(folder) == final
        return dict(steps=len(log), pending=len(pending), archived=len(archive),
                    final_steps=len(final[0]), final_archived=len(final[1]), replay_unchanged=True)


def second_writer(entry, late):
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        assert flow(entry, 'same', folder=folder, interrupt='before') == 'interrupted'

        def change():
            with closing(sqlite3.connect(folder / 'schedule.db')) as db, db:
                assert db.execute("UPDATE pending SET payload='changed'").rowcount == 1

        # Deterministic interleaving: another SQLite connection writes after validation.
        scheduler = api['scheduler']
        worker = scheduler['run_worker']

        def intervene(*args):
            change()
            return worker(*args)

        try:
            if not late:
                change()
                status = restart(folder)
                assert status == 'review_hold' and stored(folder)[1] == []
                return dict(status=status, archived=0)
            with patch.dict(scheduler, run_worker=intervene):
                api['resume'](folder)
        except sqlite3.IntegrityError as err:
            assert str(err) == 'pending mismatch'
            log, archive, pending, delivery = stored(folder)
            assert log == list(enumerate(trace[:2])) and not archive
            assert pending == delivery == [expected(entry)]
            assert restart(folder) == 'team' and stored(folder)[1] == delivery
            return dict(status=str(err), archived=0, valid_after_resume=1)
        except RuntimeError as err:
            status = str(err)
            assert late and status == 'wrong final receipt'
        else:
            raise AssertionError('Expected rejection of the changed receipt')
        archive = stored(folder)[1]
        assert archive == [(*expected(entry)[:3], 'changed')]
        return dict(status=status, archived=len(archive), changed_payload=True)


def pending_controls(entry):
    results = []
    for event, operation in [('same','DELETE FROM pending'), ('same','INSERT INTO pending VALUES(?,?,?,?)'),
                             ('conflict','INSERT INTO pending VALUES(?,?,?,?)')]:
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            assert flow(entry, event, folder=folder, interrupt='before') == 'interrupted'
            before = stored(folder)
            try:
                with closing(sqlite3.connect(folder / 'schedule.db')) as db, db:
                    db.execute(operation, expected(entry) if '?' in operation else ())
            except sqlite3.IntegrityError as exc:
                assert str(exc) == 'pending mismatch'
            else:
                raise AssertionError('unapproved change succeeded')
            assert stored(folder) == before
            results.append([event,operation.split()[0],'blocked'])
    return results


def main():
    if not __debug__:
        raise RuntimeError('Assertions required')
    apps = json.loads((root / 'r14/results.json').read_text())['apps']
    keys = set()
    for app in apps:
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            assert flow(app, 'same', folder=folder) == 'team'
            log, archive, _, delivery = stored(folder)
            assert log == list(enumerate(trace))
            assert archive == delivery == [expected(app)]
            keys.add(archive[0][:3])
    assert len(keys) == len(apps) == 12
    app = apps[0]
    blocked = {}
    for name, updates in [('kind', dict(kind='other')), ('blind', dict(blind=apps[1]['blind'])),
                          ('id', dict(id=apps[1]['id'])), ('sha256', dict(sha256=apps[1]['sha256'])),
                          ('accepted', dict(accepted=False))]:
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            blocked[name] = flow(app | updates, 'same', folder=folder)
            assert blocked[name] == 'review_hold' and not list(folder.iterdir())
    for event in ('extern', 'external', 'stop', 'self', 'different', 'unknown', 'no', 'changed'):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            blocked[event] = flow(app, event, folder=folder)
            assert blocked[event] == ('stopped' if event in ('extern','external','stop') else 'review_hold')
            assert not list(folder.iterdir())
    recovery_cases = {event: {phase: recovery(app, event, phase) for phase in ('before', 'after')}
                      for event in ('same', 'before', 'after', 'reuse')}
    limits = dict(before_check=second_writer(app, False), after_check=second_writer(app, True))
    assert all(v.get('valid_after_resume') == 1 and v['archived'] == 0 for v in limits.values())
    print(json.dumps(dict(distinct_keys=len(keys), blocked=blocked, recovery=recovery_cases,
                          second_writer=limits, pending_controls=pending_controls(app)), indent=2))


if __name__ == '__main__':
    main()
