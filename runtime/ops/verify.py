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

if not __debug__:
    raise SystemExit('Verification requires assertions')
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
data = dict(boot=Path('/proc/sys/kernel/random/boot_id').read_text().strip(),revision=revision, uncommitted='excluded by git archive', suite=suite, environment=platform.platform(),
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
            assert not code and 'not ok' not in p.stdout and not re.search(r'(?im)^ok .*# (skip|todo)',p.stdout)
            counts={key:int(value) for key,value in re.findall(r'^# (tests|pass|fail|skipped|todo|cancelled) (\d+)$',p.stdout,re.M)}
            assert counts['tests']==counts['pass']>=24 and all(counts[k]==0 for k in ('fail','skipped','todo','cancelled'))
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
            assert s['integrity'] and s['office_status'] in ('complete','not_applicable')
            assert s['events']==dict(missing=1,changed=0,backup_only=0)
            if s['office_status']=='complete':
                assert all(item==dict(missing=0,changed=0,backup_only=0) for item in s['office'].values())
            if Path('/opt/bcoders/office/schema.sql').is_file():
                assert 'T13 HQ · OK' in p.stdout
                hq=next(json.loads(line) for line in p.stdout.splitlines() if 'events_lost' in line and json.loads(line)['events_lost']==0)
                assert hq['integrity'] and hq['office_status']=='complete' and hq['within_target']
                assert set(hq['office'])=={'office_'+name for name in ('messages','records','attempts','deliveries','certificates','jobs')}
                assert all(item==dict(missing=1,changed=0,backup_only=0) for item in hq['office'].values())
                data['hqRecovery']=hq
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
            observed=item.get('observed','Missing evidence'),exit=code,ended=now(),batchSeconds=round(time.monotonic()-start,3),
            extra={k:v for k,v in item.items() if k not in ('pass','observed')})
    save()
    print(' '.join(i+':'+checks[i]['status'] for i in ids),flush=True)

print(report,flush=True)
if suite!='recovery':
    batch('T17 T18 T19 T20 T21 T22'.split(),node+['--test','--test-reporter=tap','pro/policy.test.mjs','pro/protocol.test.mjs','pro/egress.test.mjs','pro/permit.test.mjs'],'tap')
    if len([line for line in data.get('guardChecks',[]) if ' T06 ' in line])<2:
        for i in ['T17','T22']:checks[i]['status']='FAIL'
if suite!='pro-guards':
    batch(['T24'],['bash','ops/test-db.sh','time'])
    batch(['T01','T02','T12','T16'],['bash','ops/lab.sh'])
    log=root.parent/'installations.log'
    entries=log.read_text().splitlines() if log.is_file() else []
    data['installations']=entries[-2:]
    if checks['T01']['status']=='PASS':
        if (len(entries)<2 or any(not item.startswith(revision+' ') for item in entries[-2:])
                or entries[-1].split()[-1]!=entries[-2].split()[-1]):
            checks['T01'].update(status='BLOCKED',observed='Need two consistent installation records for this revision')
        else:
            checks['T01']['observed']+=' Δύο επιτυχείς εγκαταστάσεις ίδιας έκδοσης και ίδιοι μετρητές, ρόλοι και παύσεις.'
    batch('T03 T04 T05 T07 T09 T10 T23'.split(),['bash','ops/test-db.sh','queue'])
    batch(['T13'],['bash','ops/test-backup.sh'],'backup')
    if suite=='local':
        batch(['T06'],['bash','ops/test-db.sh','outage'])
        if len([line for line in data.get('guardChecks',[]) if ' T06 ' in line])<2: checks['T06']['status']='FAIL'
        batch(['T08','T15'],node+['tests/isolation.mjs'])
        try:
            capacity=['sudo','-n','-u','bc-core','/usr/bin/python3','-I','-B','tests/capacity.py']
            sample=json.loads(subprocess.check_output(capacity,timeout=80,text=True))['samples']
            assert [r['workers'] for r in sample]==[3,6,12,30] and all(r['workers']==r['accepted'] for r in sample)
            checks['T15']['extra'].update(capacity=sample,capacityCommand=' '.join(capacity))
        except Exception:
            checks['T15'].update(status='FAIL',observed='Capacity sample incomplete')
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
