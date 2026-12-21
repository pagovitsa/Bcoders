"""R19 v2. Local regression for the independent review of v1."""
import json
import runpy
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
r14 = runpy.run_path(str(root / 'r14/score.py'))
race = runpy.run_path(str(root / 'r16/run.py'))['race']
scheduler = runpy.run_path(str(root / 'r17/run.py'))
decide = runpy.run_path(str(root / 'r18/run.py'))['decide']
args = (True, *scheduler['CASES']['arrival'][:-1])
cases = ('same', 'before', 'after', 'conflict', 'both_expired')


def frozen():
    if not __debug__:
        raise RuntimeError('R14 requires assertions')
    read = r14['read']
    if r14['score']() != read('results'):
        raise RuntimeError('R14 evidence changed')
    apps = read('results')['apps']
    votes = [read(f'votes/{i}') for i in range(3)]
    return {a['id']: a for a in apps if a['accepted'] is True
            and sum(min(v[a['blind']]['scores']) >= 2 for v in votes) >= 2}


catalog = frozen()


def receipt(app):
    return ('internal-' + app['kind'], app['id'], 2, app['sha256'])


def stage(path, row, event, guarded, role):
    project, task, _, digest = row
    result = race(path, project, task, digest, 'disputed' if event == 'conflict' else None,
                  guarded, event if event in cases else 'same')
    with closing(sqlite3.connect(path)) as db:
        rows = db.execute('SELECT * FROM delivery ORDER BY rowid').fetchall()
    if [list(r) for r in rows] != result['rows']:
        raise RuntimeError('staging mismatch')
    if len(rows) > 1:
        return 'duplicate_hold'
    if not rows:
        return 'expired'
    good = (['duplicate', 'written'], ['absent+written', 'killed'], ['confirmed', 'killed'])
    return role if rows == [row] and result['statuses'] in good else 'quarantine'


def flow(entry, event, *, folder=None, guarded=True, interrupt=None):
    if event in ('self', 'no', 'different', 'changed', 'unknown'):
        return 'review_hold'
    if event not in (*cases, 'evidence', 'pilot', 'reuse', 'replan'):
        return 'stopped'
    if type(entry) is not dict or type(entry.get('id')) is not str:
        return 'review_hold'
    app = catalog.get(entry['id'])
    if not app or entry != app or entry.get('accepted') is not True:
        return 'review_hold'
    quality = {'pilot': [6, 7, 10], 'reuse': [9, 9, 10]}.get(event, [7, 9, 10])
    role = decide(dict(budget=10, demand=3, evidence=0 if event == 'evidence' else 2,
                       independent=True, cost=[3, 6, 9], quality=quality))
    if role not in ('reuse', 'team'):
        return 'staff_' + role
    if folder is None:
        with TemporaryDirectory() as tmp:
            return flow(entry, event, folder=Path(tmp), guarded=guarded, interrupt=interrupt)
    path = folder / 'schedule.db'
    with closing(sqlite3.connect(path)) as db, db:
        scheduler['init'](db)
        db.executescript("""
            CREATE TABLE frozen(plan, app, disposition);
            CREATE TABLE pending(project, task, generation, payload);
            -- One verified receipt per disposable pilot. Protect it until P.2.
            CREATE TRIGGER immutable_update BEFORE UPDATE ON pending
            BEGIN SELECT RAISE(ABORT,'pending mismatch'); END;
            CREATE TRIGGER immutable_delete BEFORE DELETE ON pending
            BEGIN SELECT RAISE(ABORT,'pending mismatch'); END;
            CREATE TRIGGER single_receipt BEFORE INSERT ON pending
            WHEN EXISTS(SELECT 1 FROM pending)
                 OR NOT EXISTS(SELECT 1 FROM frozen WHERE disposition IN ('team','reuse'))
            BEGIN SELECT RAISE(ABORT,'pending mismatch'); END;
            CREATE TABLE archive(project, task, generation, payload,
                                 PRIMARY KEY(project, task, generation));
            CREATE TRIGGER finish AFTER INSERT ON log WHEN NEW.token='P.2'
            BEGIN
                INSERT INTO archive SELECT * FROM pending;
            END;
        """)
        db.execute('INSERT INTO frozen VALUES(?,?,NULL)', (json.dumps(args), app['id']))
    scheduler['run_worker'](path, args, 1, 'before' if event == 'before' else 'after')
    restart = (*args[:-1], 1) if event == 'replan' else args
    with closing(sqlite3.connect(path)) as db:
        if db.execute('SELECT plan FROM frozen').fetchall() != [(json.dumps(restart),)]:
            return 'plan_hold'
        if event == 'before':
            scheduler['step'](db, *args)
        if scheduler['history'](db) != ['R1.1', 'P.1']:
            raise RuntimeError('unexpected prefix')
        row = receipt(app)
        disposition = stage(folder / 'staging.db', row, event, guarded, role)
        with db:
            db.execute('UPDATE frozen SET disposition=?', (disposition,))
            if disposition == role:
                db.execute('INSERT INTO pending VALUES(?,?,?,?)', row)
    return resume(folder, interrupt=interrupt)


def resume(folder, *, interrupt=None):
    path = folder / 'schedule.db'
    with closing(sqlite3.connect(path)) as db:
        (plan, code, disposition), = db.execute('SELECT * FROM frozen')
        if plan != json.dumps(args) or code not in catalog or not disposition:
            return 'plan_hold'
        expected = [receipt(catalog[code])] if disposition in ('reuse', 'team') else []
        if db.execute('SELECT * FROM pending').fetchall() != expected:
            return 'review_hold'
    if interrupt in ('before', 'after'):
        scheduler['run_worker'](path, args, 2, interrupt)
        return 'interrupted'
    trace = scheduler['run_worker'](path, args)
    scheduler['measure'](trace, *args)
    with closing(sqlite3.connect(path)) as db:
        if db.execute('SELECT * FROM archive').fetchall() != expected:
            raise RuntimeError('wrong final receipt')
    return disposition


def main():
    apps = r14['read']('results')['apps']
    first = apps[0]
    keys = set()
    for app in apps:
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            assert flow(app, 'same', folder=folder) == 'team'
            with closing(sqlite3.connect(folder / 'schedule.db')) as db:
                keys.add(db.execute('SELECT project,task,generation FROM archive').fetchone())
    assert len(keys) == len(apps) == 12
    checks = {}
    for field, value in [('kind', 'other'), ('blind', apps[1]['blind']),
                         ('sha256', apps[1]['sha256']), ('accepted', 1), ('id', '../other')]:
        checks[field] = flow(first | {field: value}, 'same')
        assert checks[field] == 'review_hold'
    checks['extern'] = flow(first, 'extern')
    assert checks['extern'] == 'stopped'
    original = json.loads((root / 'r19/results.json').read_text())
    for event, counts in original['scenarios'].items():
        assert flow(first, event) == next(iter(counts)), event
    assert flow(first, 'same', guarded=False) == 'duplicate_hold'
    recovery = {}
    for phase in ('before', 'after'):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            assert flow(first, 'same', folder=folder, interrupt=phase) == 'interrupted'
            snapshots = []
            for attempt in range(3):
                if attempt:
                    assert resume(folder) == 'team'
                with closing(sqlite3.connect(folder / 'schedule.db')) as db:
                    snapshots.append([len(scheduler['history'](db)),
                                      db.execute('SELECT count(*) FROM archive').fetchone()[0]])
            assert snapshots == [[2, 0] if phase == 'before' else [3, 1], [7, 1], [7, 1]]
            recovery[phase] = snapshots
    print(json.dumps(dict(keys=len(keys), checks=checks, original_events=len(original['scenarios']),
                          control='duplicate_hold', steps_and_receipts=recovery), indent=2))


if __name__ == '__main__':
    main()
