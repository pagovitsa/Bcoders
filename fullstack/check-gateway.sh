#!/bin/bash
# Called only from the disposable lab with private UTS, /etc/bcoders, /var/lib and /opt.
set -euo pipefail
[[ $(readlink /proc/self/ns/uts) != "$(readlink /proc/1/ns/uts)" ]]
[[ $(findmnt -no FSTYPE -T /etc/bcoders) == tmpfs && $(findmnt -no FSTYPE -T /var/lib) == tmpfs ]]
hostname bcoders-patch
cd /opt/bcoders/office/pro
install -d -m700 -o bc-pro /var/lib/bc-pro
python3 -IB - <<'PY'
import json,time,hashlib,uuid,pathlib
def encode(obj):return json.dumps(obj,separators=(',',':')).encode()
project='office-'+str(uuid.uuid4())
attempt=str(uuid.uuid4())
goal=dict(project=project,attempt=attempt,version=1,author=27,step='source',lease='0'*32,base='1'*64,brief='Fixture',allowed=[dict(path=p,action='create',expected='') for p in ['a.ts','b.ts']])
packet=encode(dict(action='exec',kind='project',expected=8,project=project,attempt=attempt,office='projectPatch',goal=encode(goal).decode()))
bundle=hashlib.sha256()
for name in 'isolated.mjs gate.mjs office.mjs role.mjs assessment.mjs exam.mjs exam-roster.json protocol.mjs policy.mjs runner.mjs turn.mjs egress.mjs config.toml'.split():
    buf=pathlib.Path(name).read_bytes()
    bundle.update(f'{name}|{len(buf)}|'.encode()+buf)
now=int(time.time()*1000)
proof=dict(revision=pathlib.Path('../../current/runtime/revision').read_text().strip(),digest=hashlib.sha256(packet).hexdigest(),bundle=bundle.hexdigest(),until=now+30000)
proof['from']=now
pathlib.Path('/etc/bcoders/patch-permit.json').write_bytes(encode(proof))
pathlib.Path('/run/patch-test.json').write_bytes(packet)
PY
runuser -u bc-pro -- env PATH="$PATH" node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isolated} from './isolated.mjs'
const request=JSON.parse(readFileSync('/run/patch-test.json'))
const contract=isolated(request)
assert.throws(()=>isolated({...request,goal:request.goal+' '}),/CONFIG_HOLD/)
contract.claim()
assert.throws(()=>isolated(request).claim(),{code:'EEXIST'})
console.log('PASS isolated patch permission and replay rejection without CLI')
JS
