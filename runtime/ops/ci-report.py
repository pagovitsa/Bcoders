import re,json,hashlib
from pathlib import Path
if not __debug__: raise RuntimeError("CI requires assertions")
rev,tree=Path("revision").read_text().split()
assert all(re.fullmatch('[a-f0-9]{40}',x) for x in (rev,tree))
logs={n:Path(n+'.log').read_text() for n in ('hotel','lab','queue','qa','unit','eight-demo','hotel-browser')}
for k,v in logs.items():
 assert rev in v.splitlines()
 assert sorted(re.findall('^START (.*)$',v,re.M))==sorted(re.findall('^END (.*)$',v,re.M)),k
cases={}
snapshots=[]
for line in '\n'.join(logs.values()).splitlines():
 if not line.startswith('{'):continue
 try: obj=json.loads(line)
 except ValueError: continue
 if 'events_lost' in obj:snapshots.append(obj)
 if 'samples' in obj:capacity=obj['samples']
 for k,v in obj.items():
  if re.fullmatch('T[0-9]{2}',k):
   assert k not in cases
   assert v['pass']==(k!='T12'), (k,v)
   cases[k]=v
for key,end in dict(hotel='hotel',lab='lab',queue='learn',unit='intake',qa='capacity').items():
 assert logs[key].rstrip().endswith('END '+end)
assert logs['eight-demo'].rstrip().endswith('END eight-demo')
assert 'PASS 8 synthetic technical acceptance' in logs['eight-demo']
assert logs['eight-demo'].count('\nPLAN8_ZIP ')==logs['eight-demo'].count('\nPLAN8_RECEIPT ')==4
assert logs['eight-demo'].count('\nPLAN8_EVIDENCE ')==logs['eight-demo'].count('\nPLAN8_QA ')==2
assert logs['hotel-browser'].rstrip().endswith('END skills8')
assert 'PASS RV02 RV10 browsers' in logs['hotel-browser'] and 'Replay OK' in logs['hotel-browser']
assert all(marker in logs['queue'] for marker in ('PASS RV-01','PASS RV02','PASS RV-04','RV-05 · OK'))
assert 'Εκκρεμεί επανεκκίνηση guest' in cases['T12']['observed']
assert logs['lab'].count('PASS ')==6
assert 'T13 · OK' in logs['queue'] and 'columns OK' in logs['queue']
assert [v['events_lost'] for v in snapshots]==[1,0,1]
assert all(s['integrity'] and s['within_target'] and s['rollback'] and s['paused'] for s in snapshots)
assert len(snapshots[1]['office'])==6 and all(v==dict(missing=1,changed=0,backup_only=0) for v in snapshots[1]['office'].values())
assert [r['accepted'] for r in capacity]==[3,6,12,30]
u=logs['unit']
assert 'Pair · OK' in u and 'PASS root CLI' in u and 'staleCertificates: 0' in u
assert u.count('sends: 10, exec: 9')==3 and u.count('"staleSubmissions":0')==3
assert 'T13 HQ · OK' in logs['queue'] and 'T13 · OK' in logs['queue']
office_tests=51
assert re.search(r'^# pass 29$',u,re.M) and f'ℹ pass {office_tests}' in u.splitlines()
assert not re.search(r'^(not ok|[#ℹ] (fail|cancelled|skipped|todo) [1-9])',u,re.M)
assert logs['qa'].count(' PASS ')==30
cases['T13']={'pass':True,'snapshots':snapshots}
for i in range(17,23):
 k='T'+str(i)
 n=len(re.findall(r'^ok \d+ - '+k+' ',u,re.M))
 assert n>0
 cases[k]={'pass':True,'synthetic':n}
assert set(cases)=={f'T{i:02}' for i in range(1,25)}
assert all(k in cases['T12']['observed'] for k in ('SIGKILL','νέα ανάθεση','χωρίς επανυποβολή'))
assert 'PASS Z,' in logs['lab'] and 'PASS isolated office' in logs['lab']
assert 'PASS design persisted' in u and 'PASS isolated probe' in u and 'PASS worse skill' in u
assert re.findall(r'^END (.*)$',u,re.M)==['unit','pair','operator','counter','lease-lab','lease-lab','pilot','pilot','pilot','probe-lab','evolution-lab','rv09-lab','transition8-lab','intake']
assert 'PASS RV09' in u and 'PASS Plan8 fresh' in u and 'PASS Plan8 duplicate' in u
evidence=dict(revision=rev,tree=tree,scope="Isolated. Simulated Pro. T12 guest reboot BLOCKED.",cases=cases,capacity=capacity,qa=30,office=office_tests,guards=29,
 summaries=[l for l in u.splitlines()+logs['lab'].splitlines() if l.startswith(('PASS','Paired manifest','Pair ·','{"stale'))],
 logs={k:hashlib.sha256(v.encode()).hexdigest() for k,v in logs.items()})
garden=json.loads(Path('garden/proof.json').read_text())
assert garden['revision']==rev and len(garden['versions'])==2
for phase,row in zip(('first','second'),garden['versions']):
 assert hashlib.sha256(Path('garden',phase+'.zip').read_bytes()).hexdigest()==row['archive']
prototypes=[json.loads(line.split(' ',1)[1]) for line in logs['eight-demo'].splitlines() if line.startswith('PLAN8_QA ')]
assert [p['project'] for p in prototypes]==['repairs','library'] and all(p['passed'] for p in prototypes)
evidence['plan8']=dict(garden=garden,prototypes=prototypes,livePro=False,synthetic=True)
Path('p1-evidence.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
print(len(cases),[k for k,v in cases.items() if not v['pass']])
for s in snapshots:print(s['snapshot'],s['rpo_ms'],s['rto_ms'])
print(cases['T12'])
