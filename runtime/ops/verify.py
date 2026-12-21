"""Local-only release checks. No account requests, even in the guard suite."""
from datetime import datetime, timezone
from pathlib import Path
import json
import os
import platform
import re
import subprocess
import sys
import time

os.umask(0o077)
root = Path('/opt/bcoders/current/runtime').resolve(strict=True)
os.chdir(root)
revision = Path('revision').read_text().strip()
assert re.fullmatch('[a-f0-9]{40}', revision)
assert root.parent.name == revision
suite = sys.argv[1]
assert suite in ('local', 'recovery', 'pro-guards')
base = Path.home() / 'work/bcoders/r27/reports' / revision
base.mkdir(parents=True, exist_ok=True)
report = base / (suite + '-' + str(time.time_ns()) + '.json')
checks = {}
for row in Path('PLAN.md').read_text().splitlines():
    if re.match(r'\| T\d\d \|', row):
        _, case, goal, expected, _ = [s.strip() for s in row.split('|')]
        checks[case] = dict(id=case, goal=goal, expected=expected, status='NOT_RUN', observed='Εκτός επιλεγμένου συνόλου')
assert list(checks)==[f'T{i:02}' for i in range(1,25)]
data = dict(revision=revision, uncommitted='excluded by git archive', suite=suite, environment=platform.platform(),
            path=str(report), real='Ubuntu guest, local processes and tools. PostgreSQL for state tests.',
            simulated='AI, auth, billing, context, reset, guest sleep. No billable endpoint.',
            tests=list(checks.values()))
node = ['sudo','-n','-u','bc-core','/opt/bcoders/node/bin/node']
def save():
    temp = report.with_suffix('.tmp')
    temp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    temp.replace(report)

def now():
    return datetime.now(timezone.utc).isoformat()

def batch(ids, cmd, kind='json'):
    start = time.monotonic()
    for case in ids:
        checks[case].update(status='RUNNING',started=now(),command=' '.join(cmd),evidence=str(report)+'#'+case)
    save()
    print(' '.join(ids), 'running',flush=True)
    parsed = {}
    code = None
    try:
        p = subprocess.run(cmd,text=True,capture_output=True,timeout=600)
        code = p.returncode
        if kind=='json':
            parsed = json.loads(p.stdout)
        elif kind=='tap':
            assert not code and 'not ok' not in p.stdout and re.search(r'^# tests (?:19|[2-9][0-9])
            for case in ids:
                n=len(re.findall(r'^ok \d+ - '+case+r' ',p.stdout,re.M))
                assert n>0
                parsed[case]={'pass':True,'observed':f'{n} successful Node tests with synthetic account, isolated CLI fixtures and no external action.'}
            data['guardChecks']=[line for line in p.stdout.splitlines() if line.startswith('ok ')]
        elif kind=='backup':
            assert not code and p.stdout.strip().endswith('T13 · OK')
            s=next(json.loads(line) for line in p.stdout.splitlines() if 'events_lost' in line)
            assert s['events_lost']==1 and s['within_target'] and s['deliveries'] and s['rollback'] and s['incompatible_rejected']
            parsed['T13']={'pass':True,'observed':'Isolated restored snapshot, simulated one-event loss, rollback, invalid backup and QA rejected.', 'metrics':s}
        assert set(parsed)==set(ids)
    except Exception as e:
        if not isinstance(parsed,dict): parsed={}
        print('Incomplete evidence',type(e).__name__,code,flush=True)
        if code is not None and p.stderr: print(p.stderr[-400:],file=sys.stderr)
        code=-1
    for case in ids:
        item=parsed.get(case,{})
        ok=item.get('pass') is True and bool(item.get('observed')) and code==0
        # A partial recovery drill cannot certify a guest boot.
        partial=case=='T12' and code==0 and item.get('pass') is False and 'guest' in item.get('observed','')
        checks[case].update(status='BLOCKED' if partial else 'PASS' if ok else 'FAIL',
            observed=item.get('observed','Missing evidence'),exit=code,ended=now(),seconds=round(time.monotonic()-start,3),
            extra={k:v for k,v in item.items() if k not in ('pass','observed')})
    save()
    print(' '.join(i+':'+checks[i]['status'] for i in ids),flush=True)

print(report,flush=True)
if suite!='recovery':
    batch('T17 T18 T19 T20 T21 T22'.split(),node+['--test','--test-reporter=tap','pro/policy.test.mjs','pro/protocol.test.mjs','pro/egress.test.mjs','pro/permit.test.mjs'],'tap')
    if len([line for line in data.get('guardChecks',[]) if ' T06 ' in line])<2:
        for i in ['T17','T22']:checks[i]['status']='FAIL'
if suite!='pro-guards':
    batch(['T24'],node+['tests/time.mjs'])
    batch(['T01','T02','T12','T16'],['bash','ops/lab.sh'])
    batch('T03 T04 T05 T07 T09 T10 T23'.split(),['bash','ops/test-db.sh','queue'])
    batch(['T13'],['bash','ops/test-backup.sh'],'backup')
    if suite=='local':
        batch(['T06'],['bash','ops/test-db.sh','outage'])
        if len([line for line in data.get('guardChecks',[]) if ' T06 ' in line])<2: checks['T06']['status']='FAIL'
        batch(['T08','T15'],node+['tests/isolation.mjs'])
        batch(['T11','T14'],['bash','ops/test-db.sh','learn'])
assert root==Path('/opt/bcoders/current/runtime').resolve(strict=True)
ok=all(c['status']=='PASS' for key,c in checks.items() if (key!='T12' or c['status']!='BLOCKED') and (suite=='local' or c['status']!='NOT_RUN'))
data['level']='L1' if ok and suite=='local' else 'L0' if checks['T01']['status']=='PASS' else None
save()
if suite=='local':
    subprocess.run(['sudo','-n','install','-m0644',str(report),'/etc/bcoders/verify-new'],check=True)
    subprocess.run(['sudo','-n','mv','-T','/etc/bcoders/verify-new','/etc/bcoders/verified.json'],check=True)
print('Local evidence',data['level'],flush=True)
sys.exit(0 if ok and suite!='recovery' else 1),p.stdout,re.M)
            assert 'reject before DNS and TCP' in p.stdout and 'permit each CLI operation' in p.stdout
            for case in ids:
                n=len(re.findall(r'^ok \d+ - '+case+r' ',p.stdout,re.M))
                assert n>0
                parsed[case]={'pass':True,'observed':f'{n} successful Node tests with synthetic account, isolated CLI fixtures and no external action.'}
            data['guardChecks']=[line for line in p.stdout.splitlines() if line.startswith('ok ')]
        elif kind=='backup':
            assert not code and p.stdout.strip().endswith('T13 · OK')
            s=next(json.loads(line) for line in p.stdout.splitlines() if 'events_lost' in line)
            assert s['events_lost']==1 and s['within_target'] and s['deliveries'] and s['rollback'] and s['incompatible_rejected']
            parsed['T13']={'pass':True,'observed':'Isolated restored snapshot, simulated one-event loss, rollback, invalid backup and QA rejected.', 'metrics':s}
        assert set(parsed)==set(ids)
    except Exception as e:
        if not isinstance(parsed,dict): parsed={}
        print('Incomplete evidence',type(e).__name__,code,flush=True)
        if code is not None and p.stderr: print(p.stderr[-400:],file=sys.stderr)
        code=-1
    for case in ids:
        item=parsed.get(case,{})
        ok=item.get('pass') is True and bool(item.get('observed')) and code==0
        # A partial recovery drill cannot certify a guest boot.
        partial=case=='T12' and code==0 and item.get('pass') is False and 'guest' in item.get('observed','')
        checks[case].update(status='BLOCKED' if partial else 'PASS' if ok else 'FAIL',
            observed=item.get('observed','Missing evidence'),exit=code,ended=now(),seconds=round(time.monotonic()-start,3),
            extra={k:v for k,v in item.items() if k not in ('pass','observed')})
    save()
    print(' '.join(i+':'+checks[i]['status'] for i in ids),flush=True)

print(report,flush=True)
if suite!='recovery':
    batch('T17 T18 T19 T20 T21 T22'.split(),node+['--test','--test-reporter=tap','pro/policy.test.mjs','pro/protocol.test.mjs','pro/egress.test.mjs','pro/permit.test.mjs'],'tap')
    if len([line for line in data.get('guardChecks',[]) if ' T06 ' in line])<2:
        for i in ['T17','T22']:checks[i]['status']='FAIL'
if suite!='pro-guards':
    batch(['T24'],node+['tests/time.mjs'])
    batch(['T01','T02','T12','T16'],['bash','ops/lab.sh'])
    batch('T03 T04 T05 T07 T09 T10 T23'.split(),['bash','ops/test-db.sh','queue'])
    batch(['T13'],['bash','ops/test-backup.sh'],'backup')
    if suite=='local':
        batch(['T06'],['bash','ops/test-db.sh','outage'])
        if len([line for line in data.get('guardChecks',[]) if ' T06 ' in line])<2: checks['T06']['status']='FAIL'
        batch(['T08','T15'],node+['tests/isolation.mjs'])
        batch(['T11','T14'],['bash','ops/test-db.sh','learn'])
assert root==Path('/opt/bcoders/current/runtime').resolve(strict=True)
ok=all(c['status']=='PASS' for key,c in checks.items() if (key!='T12' or c['status']!='BLOCKED') and (suite=='local' or c['status']!='NOT_RUN'))
data['level']='L1' if ok and suite=='local' else 'L0' if checks['T01']['status']=='PASS' else None
save()
if suite=='local':
    subprocess.run(['sudo','-n','install','-m0644',str(report),'/etc/bcoders/verify-new'],check=True)
    subprocess.run(['sudo','-n','mv','-T','/etc/bcoders/verify-new','/etc/bcoders/verified.json'],check=True)
print('Local evidence',data['level'],flush=True)
sys.exit(0 if ok and suite!='recovery' else 1)
