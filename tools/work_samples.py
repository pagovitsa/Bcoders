"""Finite private static assessments. No grants, retries or production assignments."""
import fcntl
import json
import os
import socket
import sys
import uuid
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parent))
from role_exam import ROOT, PIN, GATE, PERMIT, catalog, digest, encode, invoke, require_mass_exams, save

PROJECTS = dict(zip(('repair','library'), ["office-cc1db05e-d146-4a05-9dcf-1573473d4c47","office-979050be-36df-48b0-8b77-a51638ea93e9"], strict=True))


def packet(project, source, card, reviewer, prior=None):
    task = dict(role=card['role'], method=card['method'], boundary=card['boundary'],
                output=card['deliverable'], criteria=card['example'], judge=reviewer['role'])
    goal = dict(role=card['id'], reviewer=reviewer['id'], version=card['version'],
                reviewerVersion=reviewer['version'], assignment=encode(task).decode(),
                source=source, mode='author' if prior is None else 'reviewer',
                dossier='' if prior is None else encode(prior['body']).decode())
    req = dict(action='exec', kind='project', office='workSample', expected=8,
               project=project, attempt=str(uuid.uuid4()), goal=encode(goal).decode())
    if len(encode(goal))>16384 or len(encode(req))>32768:
        raise ValueError('oversize')
    return req


def run(folder, rev, cards, sources, call):
    sessions = set()
    for role, card in sorted(cards.items()):
        reviewer = cards[card['reviewer']]
        for domain, project in PROJECTS.items():
            source = sources[domain]
            prior = None
            for mode, actor in [('author',role),('reviewer',reviewer['id'])]:
                name = f'{role:02}-{domain}-{mode}'
                start, end = [folder/(name+suffix) for suffix in ('.start','.json')]
                req = packet(project,source,card,reviewer,prior)
                if end.exists():
                    stored = json.loads(start.read_bytes())
                    if dict(req,attempt=stored['attempt']) != stored:
                        raise ValueError('request drift')
                    req = stored
                    receipt = json.loads(end.read_bytes())
                    if receipt['request'] != digest(req):
                        raise ValueError('receipt drift')
                    result = receipt['result']
                else:
                    if start.exists() or (folder/'STOP').exists():
                        raise RuntimeError('operator hold '+name)
                    result = call(req,rev,actor,start)
                body = result['body']
                if (result['revision']!=rev or result['role']!=actor or not result['session']
                        or result['session'] in sessions or len(body['quote'].strip())<10
                        or body['quote'] not in source or body['verdict'] not in
                        (['propose'] if prior is None else ['pass','hold'])):
                    raise ValueError('unconfirmed result '+name)
                sessions.add(result['session'])
                if not end.exists():
                    save(end,dict(request=digest(req),result=result))
                    print(name,body['verdict'],flush=True)
                prior = result


def main():
    require_mass_exams('workSample')
    rev=PIN.read_text().strip()
    if (os.getuid()!=0 or socket.gethostname()!='bcoders-patch' or not sys.flags.isolated
            or ROOT!=Path('/opt/bcoders/exams')/rev or sys.argv[1:]!=list(PROJECTS.values())):
        raise RuntimeError('wrong campaign')
    os.umask(0o077)
    cards=catalog(ROOT)
    if {str(i):dict(reviewer=c['reviewer'],version=c['version']) for i,c in cards.items()} != json.loads((GATE/'exam-roster.json').read_bytes()):
        raise RuntimeError('catalog drift')
    sources={name:name+' lib/domain.ts\n'+(ROOT/'fullstack/pair'/name/'lib/domain.ts').read_text() for name in PROJECTS}
    base=Path('/var/lib/bcoders-assessment')
    folder=base/'static-pair-v1'
    folder.mkdir(mode=0o700,exist_ok=True)
    with (base/'pair.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        if PERMIT.exists() or any(not p.with_suffix('.json').exists() for p in base.glob('*/*.start')):
            raise RuntimeError('reconcile first')
        run(folder,rev,cards,sources,invoke)


if __name__=='__main__':
    main()
