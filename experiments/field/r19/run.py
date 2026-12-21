"""Offline pilot. Call with python3 -ISB run.py in a disposable Ubuntu network namespace."""
import hashlib
import json
import runpy
import sqlite3
import tempfile
from collections import Counter
from contextlib import closing
from pathlib import Path

root = Path(__file__).resolve().parents[1]
race = runpy.run_path(str(root / 'r16/run.py'))['race']
scheduler = runpy.run_path(str(root / 'r17/run.py'))
decide = runpy.run_path(str(root / 'r18/run.py'))['decide']


def reviewed(entry):
    """Use all three recorded reviews, whose input contains no author names."""
    verdicts = []
    for n in range(3):
        ballots = json.loads((root/f'r14/votes/{n}.json').read_text())
        votes = ballots[entry['blind']]['scores']
        verdicts.append(min(votes) >= 2)
    return entry['accepted'] and sum(verdicts) >= 2


def flow(entry, event, *, guarded=True):
    code = entry['id']
    project = 'internal-' + entry['kind']
    review = dict(project=project, author=code, reviewer='independent-panel',
                  digest=entry['sha256'], passed=reviewed(entry))
    caller = 'internal' if event != 'external' else 'external'
    if caller != 'internal' or event == 'stop':
        return 'stopped'
    if event == 'self':
        review['reviewer'] = code
    if event == 'no':
        review['passed'] = False
    if event == 'different':
        review['project'] += '-other'
    if event == 'unknown':
        review['digest'] = None
    content = (root / 'r14/apps' / (code+'.tsx')).read_text().encode()
    if event == 'changed':
        content += b' '
    digest = hashlib.sha256(content).hexdigest()
    separate = review['reviewer'] != review['author']
    if (review['project'] != project or review['digest'] != digest
            or not separate or review['passed'] is not True):
        return 'review_hold'
    plan = dict(budget=10, demand=3, evidence=0 if event=='evidence' else 2,
                independent=separate, cost=[3,6,9], quality=[7,9,10])
    if event=='reuse':
        plan['quality'] = [9,9,10]
    if event=='pilot':
        plan['quality'] = [6,7,10]
    role = decide(plan)
    if role in ('pause','pilot'):
        return 'staff_'+role
    args = (True, (4,1,2), 1, 2, 6)
    with tempfile.TemporaryDirectory() as tmp:
        dbfile = Path(tmp)/'schedule.db'
        with closing(sqlite3.connect(dbfile)) as db, db:
            scheduler['init'](db)
            db.execute('CREATE TABLE frozen(plan TEXT NOT NULL)')
            db.execute('INSERT INTO frozen VALUES(?)',(json.dumps(args),))
        phase = 'before' if event=='before' else 'after'
        prefix = scheduler['run_worker'](dbfile,args,1,phase)
        if prefix != (['R1.1'] if phase=='before' else ['R1.1','P.1']):
            raise RuntimeError('wrong recovery point',prefix)
        restart = (*args[:-1],1) if event=='replan' else args
        with closing(sqlite3.connect(dbfile)) as db:
            if db.execute('SELECT plan FROM frozen').fetchall() != [(json.dumps(restart),)]:
                if scheduler['history'](db)!=prefix:
                    raise RuntimeError('unexpected write')
                return 'plan_hold'
            if phase == 'before' and scheduler['step'](db,*restart) != 'P.1':
                raise RuntimeError('failed to resume')
        disposition = handoff(project,role,digest,event,guarded)
        trace = scheduler['run_worker'](dbfile,restart)
        summary = scheduler['measure'](trace,*restart)
        if summary['delay'] or not summary['preempted'] or trace[1:3]!=['P.1','P.2']:
            raise RuntimeError('wrong scheduling',summary)
        return disposition


def handoff(project,role,digest,event,guarded):
    case=event if event in ('after','before','conflict','both_expired') else 'same'
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'staging.db'
        res = race(path, project=project, task=role, payload=digest,
                   other='disputed' if case=='conflict' else None, guarded=guarded, case=case)
        with closing(sqlite3.connect(path)) as db:
            rows = db.execute('SELECT project,task,generation,payload FROM delivery').fetchall()
            if [list(r) for r in rows] != res['rows']:
                raise RuntimeError('state mismatch')
            confirmed = res['statuses'] in (['duplicate','written'],['absent+written','killed'],
                                             ['confirmed','killed'])
            accepted = confirmed and rows == [(project,role,2,digest)]
            with db:
                db.execute('CREATE TABLE archive(project,task,generation,payload, UNIQUE(project,task,generation))')
                if accepted:
                    db.execute('INSERT INTO archive SELECT * FROM delivery')
        with closing(sqlite3.connect(path)) as db:
            actual = db.execute('SELECT * FROM archive').fetchall()
            if actual != ([(project,role,2,digest)] if accepted else []):
                raise RuntimeError('archive mismatch')
        if len(rows)>1:
            return 'duplicate_hold'
        return role if accepted else ('quarantine' if rows else 'expired')


def main():
    apps = json.loads((root/'r14/results.json').read_text())['apps']
    assert len(apps)==12 and len({e['id'] for e in apps})==12
    first = next(e for e in apps if reviewed(e))
    outputs = {}
    for entry in apps:
        value = flow(entry,'same')
        if value != ('team' if reviewed(entry) else 'review_hold'):
            raise RuntimeError('bad check',entry)
        outputs[entry['id']] = value
    expected = dict(same='team',after='team',before='team',conflict='quarantine',
                    both_expired='expired',no='review_hold',self='review_hold',
                    changed='review_hold',different='review_hold',unknown='review_hold',
                    evidence='staff_pause',pilot='staff_pilot',reuse='reuse',
                    external='stopped',stop='stopped',replan='plan_hold')
    outcomes = {}
    for name,want in expected.items():
        n = 20 if name in ('same','after','before','conflict','both_expired') else 1
        counts = Counter(flow(first,name) for _ in range(n))
        if counts != {want:n}:
            raise RuntimeError(name,counts)
        outcomes[name] = counts
    control = flow(first,'same',guarded=False)
    if control != 'duplicate_hold':
        raise RuntimeError('control missed')
    print(json.dumps(dict(apps=outputs, selected=first['id'], scenarios=outcomes,control=control),indent=2))


if __name__ == '__main__':
    main()
