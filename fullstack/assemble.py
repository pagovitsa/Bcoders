"""Only trusted archived fixtures are used by this local GM simulation."""
import hashlib
import subprocess
from uuid import uuid4
import json
import sys
import zipfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from inventory import inventory,verify
from projects import Projects,snapshot,digest,dump

root=Path(__file__).parent
db=Projects('/tmp/manager/state.db')
garden=sys.argv[2]=='eight'
plan_text=(root/('eight/plan.json' if garden else sys.argv[2]+'.json')).read_text()
plan=json.loads(plan_text)
folder=Path('/tmp/manager')
request=json.loads((folder/'request.json').read_text())
if request['suite']!=sys.argv[2] or request['plan']!=digest(plan_text):
    raise ValueError('unbound plan')
project=request['project']
phase=sys.argv[1]
phases=['first','second','third'][:len(plan['releases'])]+['finish']
index=1 if phase=='checkpoint' else 0 if phase=='baseline' else phases.index(phase)
if phase=='second':
    s=db.read(project)
    if s['hash']!=request['base'] or s['status']!='delivered':
        raise ValueError('revision base')
elif index:
    s=db.read(project)
    prior=phases[index-1]
    if Path(f'/tmp/manager/{prior}.pass').read_text()!=s['hash']:
        raise ValueError('missing QA')
    record=json.loads((folder/(prior+'.inventory')).read_text())
    verify(s['files'],plan['releases'][index-1],record)
    s=db.change(project,s['version'],'review',artifact=s['hash'],reviewer=s['task']['reviewer'],passed=True,scope='isolated lab QA')
    s=db.change(project,s['version'],'deliver',artifact=s['hash'])
    print('LAB RELEASE',s['hash'])
    if phase in ('checkpoint','finish'):
        archive=hashlib.sha256((folder/(prior+'.zip')).read_bytes()).hexdigest()
        (folder/'proof.json').write_text(dump(dict(request=request,archive=archive,source=s['hash'],inventory=record)))
        sys.exit()
release=plan['releases'][index]
brief=release['brief']
if isinstance(brief,str):
    brief=json.loads((root/brief).read_text())
if index:
    s=db.change(project,s['version'],'revise',brief=brief)
else:
    base=snapshot(root/'template')
    if 'import' in plan:
        base.update(snapshot(root/plan['import']))
        if phase=='baseline':
            s=db.change(project,0,'import',files=base,brief=brief,approved=plan['approved'])
        else:
            s=db.read(project)
            if s['event']!='import' or s['hash']!=plan['approved']:
                raise ValueError('baseline')
    else:
        s=db.change(project,0,'create',files=base,brief=brief)
steps=[] if phase=='baseline' else release['steps']
allowed=json.loads((root/('eight/paths.json' if garden else 'assignments.json')).read_text())
for step,author,reviewer in steps:
    files=snapshot(root/step)
    if set(files)!=set(allowed[step]):
        raise ValueError('scope')
    attempt=str(uuid4())
    s=db.change(project,s['version'],'assign',task=dict(paths=allowed[step],step=step,author=author,reviewer=reviewer,attempt=attempt))
    binding=dict(project='office-'+project,attempt=attempt,version=s['version'],step=step,
                 lease=s['lease'],base=s['hash'],author=author)
    targets=[dict(path=p,action='update' if p in s['files'] else 'create',
                  expected=digest(s['files'][p]) if p in s['files'] else '') for p in allowed[step]]
    goal=dict(**binding,brief=dump(brief),allowed=targets)
    envelope=dict(action='exec',kind='project',expected=8,office='projectPatch',
                  project=binding['project'],attempt=attempt,goal=dump(goal))
    fixture=dict(**binding,edits=[dict(**t,content=files[t['path']]) for t in targets])
    packet=dump(dict(request=envelope,response=fixture))
    result=subprocess.run(['/opt/bcoders/node/bin/node','/opt/bcoders/office/patch-lab.mjs'],
                          input=packet,text=True,stdout=subprocess.PIPE,timeout=20,check=True)
    parsed=json.loads(result.stdout)
    if parsed!=fixture:
        raise ValueError('unexpected transport result')
    edits=[(p['path'],p['action'],p['expected'] or None,p['content']) for p in parsed['edits']]
    s=db.change(project,s['version'],'patch',step=step,base=s['hash'],lease=s['lease'],edits=edits)
    print('PASS patch contract',step,len(edits))
    if step!=steps[-1][0]:
        # Only the contract is reviewed at this point, never a release.
        required={'prisma/schema.prisma','prisma/seed.cjs'}
        if not required<=s['files'].keys() or not any(p.endswith('/migration.sql') for p in s['files']):
            raise ValueError('incomplete contract')
        s=db.change(project,s['version'],'review',artifact=s['hash'],reviewer=reviewer,passed=True,scope='synthetic completeness only')
(folder/(phase+'.inventory')).write_text(dump(inventory(s['files'],release)))
with zipfile.ZipFile(f'/tmp/manager/{phase}.zip','x',zipfile.ZIP_DEFLATED) as z:
    for name,value in sorted(s['files'].items()):
        z.writestr(name,value)
Path(f'/tmp/manager/{phase}.sha').write_text(s['hash'])
with zipfile.ZipFile(f'/tmp/manager/{phase}.zip') as z:
    if len(z.namelist())!=len(s['files']) or {name:z.read(name).decode() for name in z.namelist()}!=s['files']:
        raise ValueError('package')
print('SIMULATED',s['hash'],len(s['files']))
