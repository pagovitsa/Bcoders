"""One owner-started, sequential, finite screening. No service activation or retries."""
import fcntl
import json
import os
import socket
import subprocess
import sys
import time
from hashlib import sha256
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT / 'fullstack/team'))
from catalog import catalog
from exams import PROJECT, digest, encode, packet, prepare, record

GATE = Path('/opt/bcoders/office/pro')
PERMIT = Path('/etc/bcoders/patch-permit.json')
PIN = Path('/opt/bcoders/current/runtime/revision')
FILES = 'isolated.mjs gate.mjs office.mjs role.mjs assessment.mjs exam.mjs exam-roster.json protocol.mjs policy.mjs runner.mjs turn.mjs egress.mjs config.toml'.split()


def save(path, data):
    with path.open('xb') as f:
        f.write(encode(data))
        f.flush()
        os.fsync(f.fileno())
    fd = os.open(path.parent,os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def require_mass_exams(office):
    # Plan 8. Reopening either campaign needs a new decision and reconciliation.
    if office in ('roleExam', 'workSample'):
        raise RuntimeError('mass exams paused')


def invoke(req, revision, actor, marker):
    require_mass_exams(req['office'])
    if PIN.read_text().strip()!=revision or (ROOT/'STOP').exists():
        raise RuntimeError('operator hold')
    if (GATE/'role-client.mjs').read_bytes() != (ROOT/'office/pro/role-client.mjs').read_bytes():
        raise RuntimeError('client drift')
    bundle=sha256()
    for name in FILES:
        data=(GATE/name).read_bytes()
        source=ROOT/'office/pro'/name
        if data != (source if source.exists() else ROOT/'runtime/pro'/name).read_bytes():
            raise RuntimeError('bundle drift')
        bundle.update(f'{name}|{len(data)}|'.encode()+data)
    now=int(time.time()*1000)
    proof={'from':now,'until':now+540000,'scope':'blind-exam','examiner':actor,
           'project':PROJECT,'revision':revision,'digest':digest(req),'bundle':bundle.hexdigest()}
    if req['office']=='workSample':
        proof.update(scope='work-sample',project=req['project'])
    save(PERMIT,proof)
    try:
        PERMIT.chmod(0o644)
        save(marker,req)
        run=subprocess.run(['/usr/sbin/runuser','-u','bc-core','--','/opt/bcoders/node/bin/node',
                            'role-client.mjs'],cwd=GATE,input=encode(req),stdout=subprocess.PIPE,
                           stderr=subprocess.PIPE,timeout=490)
        if run.returncode:
            raise RuntimeError('unconfirmed gateway result; reconcile before continuing')
        return json.loads(run.stdout)
    finally:
        if PERMIT.read_bytes()==encode(proof):
            PERMIT.unlink()


def campaign(folder,revision,cases,call):
    sessions=set()
    for row in cases:
        role=row['case']['role']
        prior=None
        for mode in ('author','reviewer'):
            key=f'{role:02}-{mode}'
            marker=folder/(key+'.start')
            final=folder/(key+'.json')
            actor=row['case']['role' if prior is None else 'reviewer']
            if final.exists():
                req=json.loads(marker.read_bytes())
                stored=json.loads(final.read_bytes())
                result={k:stored[k] for k in ('revision','role','session','body')}
                if record(row,req,result,revision,sessions,prior)!=stored:
                    raise RuntimeError('receipt drift')
                prior=stored
            else:
                if marker.exists():
                    raise RuntimeError('reconciliation required: '+key)
                req=packet(row,prior)
                result=call(req,revision,actor,marker)
                prior=record(row,req,result,revision,sessions,prior)
                save(final,prior)
                print(key,prior['matched'],prior['body']['verdict'],flush=True)
            sessions.add(prior['session'])


def main():
    require_mass_exams('roleExam')
    if os.getuid()!=0 or socket.gethostname()!='bcoders-patch' or not sys.flags.isolated:
        raise RuntimeError('dedicated operator only')
    os.umask(0o077)
    revision=PIN.read_text().strip()
    if ROOT!=Path('/opt/bcoders/exams')/revision or sys.argv[1:]!=[PROJECT]:
        raise RuntimeError('wrong campaign')
    folder=Path('/var/lib/bcoders-assessment')/PROJECT
    folder.mkdir(mode=0o700,parents=True,exist_ok=True)
    with (folder/'lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        path=folder/'cases.json'
        if not path.exists():
            if list(folder.glob('*.start')):
                raise RuntimeError('missing campaign')
            save(path,prepare(catalog(ROOT),json.loads((GATE/'exam-roster.json').read_bytes())))
        cases=json.loads(path.read_bytes())
        if [r['case']['role'] for r in cases]!=list(range(1,52)):
            raise RuntimeError('incomplete campaign')
        campaign(folder,revision,cases,invoke)


if __name__=='__main__':
    main()
