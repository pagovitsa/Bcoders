"""Second reading of R19. Run under Linux with python3 -ISB check.py."""
import hashlib
import json
import runpy
import sqlite3
import tempfile
from contextlib import closing, nullcontext
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

root = Path(__file__).resolve().parents[1]
flow = runpy.run_path(str(root / 'r19/run.py'))['flow']
scope = flow.__globals__


def read(name):
    return json.loads((root / 'r14' / (name + '.json')).read_text())


def rows(path, table):
    if not path.exists():
        return []
    with closing(sqlite3.connect(path.as_uri() + '?mode=ro', uri=True)) as db:
        return db.execute('SELECT * FROM ' + table).fetchall()


def observe(entry, event, expected):
    # Retain both disposable databases until our separate read-only connections finish.
    with tempfile.TemporaryDirectory() as tmp:
        files = SimpleNamespace(TemporaryDirectory=lambda: nullcontext(tmp))
        with patch.dict(scope, tempfile=files):
            decision = flow(entry, event)
        assert decision == expected, (event, decision)
        staging = Path(tmp) / 'staging.db'
        log = rows(Path(tmp) / 'schedule.db', 'log')
        archive = rows(staging, 'archive')
        delivery = rows(staging, 'delivery')
        if expected in ('team', 'reuse'):
            assert archive == delivery == [('internal-' + entry['kind'], expected, 2, entry['sha256'])]
        elif expected == 'quarantine':
            assert not archive and len(delivery) == 1
            assert delivery[0][:3] == ('internal-' + entry['kind'], 'team', 2)
            assert delivery[0][3] in (entry['sha256'], 'disputed')
        else:
            assert not archive and not delivery
        if expected == 'plan_hold':
            assert log == [(0, 'R1.1'), (1, 'P.1')] and not staging.exists()
        elif expected in ('team', 'reuse', 'expired', 'quarantine'):
            assert staging.exists()
            assert log == list(enumerate('R1.1 P.1 P.2 R1.2 R1.3 R1.4 R2.1'.split()))
        else:
            assert not log and not staging.exists()
        return dict(decision=decision, staged=len(delivery), archived=len(archive), steps=len(log))


def interrupted_after_archive(entry):
    scheduler = scope['scheduler']
    worker = scheduler['run_worker']

    def interrupt(path, args, *crash):
        if not crash:
            raise InterruptedError('before P.2')
        return worker(path, args, *crash)

    with tempfile.TemporaryDirectory() as tmp:
        files = SimpleNamespace(TemporaryDirectory=lambda: nullcontext(tmp))
        with patch.dict(scope, tempfile=files), patch.dict(scheduler, run_worker=interrupt):
            try:
                flow(entry, 'same')
            except InterruptedError as exc:
                assert str(exc) == 'before P.2'
            else:
                raise AssertionError('missing interruption')
        log = rows(Path(tmp) / 'schedule.db', 'log')
        archive = rows(Path(tmp) / 'staging.db', 'archive')
        assert log == [(0, 'R1.1'), (1, 'P.1')]
        assert archive == [('internal-' + entry['kind'], 'team', 2, entry['sha256'])]
        return dict(steps=len(log), archived=len(archive))


def main():
    if not __debug__:
        raise RuntimeError('Assertions required')
    apps, aliases = read('results')['apps'], read('aliases')
    panel = [read(f'votes/{n}') for n in range(3)]
    assert len({a['id'] for a in apps}) == len(apps) == 12
    counts = {}
    keys = set()
    for app in apps:
        code = app['id']
        assert app['blind'] == aliases[code] and app['kind'] == read(f'packets/{code}')['task']
        source = (root / f'r14/apps/{code}.tsx').read_text().encode()
        digest = hashlib.sha256(source).hexdigest()
        assert app['sha256'] == digest == read(f'evidence/{code}/resources')['sourceSha256']
        runs = read(f'evidence/{code}/report').values()
        assert len(runs) == 2 and app['accepted'] is True
        assert all(not (r['errors'] or r['primary_failure'] or r['stale']) for r in runs)
        votes = [v[aliases[code]]['scores'] for v in panel]
        assert all(len(s) == 4 and all(type(x) is int and 0 <= x <= 4 for x in s) for s in votes)
        counts[code] = sum(all(x >= 2 for x in s) for s in votes)
        assert counts[code] >= 2
        observe(app, 'same', 'team')
        keys.add(('internal-' + app['kind'], 'team', 2))
    first = apps[0]
    checks = {name: observe(first, name, want) for name, want in {
        'before': 'team', 'after': 'team', 'conflict': 'quarantine', 'both_expired': 'expired',
        'replan': 'plan_hold', 'pilot': 'staff_pilot', 'reuse': 'reuse', 'evidence': 'staff_pause',
        'external': 'stopped', 'stop': 'stopped', 'self': 'review_hold', 'different': 'review_hold',
        'changed': 'review_hold', 'unknown': 'review_hold', 'no': 'review_hold',
    }.items()}
    checks['failed_app'] = observe(first | dict(accepted=False), 'same', 'review_hold')
    with tempfile.TemporaryDirectory() as tmp, patch.dict(scope, root=Path(tmp)):
        base = Path(tmp) / 'r14'
        (base / 'votes').mkdir(parents=True)
        (base / 'apps').symlink_to(root / 'r14/apps')
        for n in (1, 2):
            for i in range(3):
                ballot = {first['blind']: dict(scores=[2, 2, 2, 2 if i < n else 1])}
                (base / f'votes/{i}.json').write_text(json.dumps(ballot))
            checks[f'{n}_votes'] = observe(first, 'same', 'team' if n == 2 else 'review_hold')
    limits = dict(
        interruption_before_P2=interrupted_after_archive(first),
        reassigned_kind=observe(first | dict(kind='other'), 'same', 'team'),
        reassigned_ballot=observe(first | dict(blind=apps[1]['blind']), 'same', 'team'),
        unlisted_scenario=observe(first, 'extern', 'team'),
        distinct_keys_in_separate_databases=len(keys),
    )
    print(json.dumps(dict(eligible_votes=counts, checks=checks, limits=limits), indent=2))


if __name__ == '__main__':
    main()
