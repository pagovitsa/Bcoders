"""Launch from a disposable copy of experiments/r35 on the HQ; the parent owns no credentials."""
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess as sp
import sys
import zipfile

transfer = sys.argv[2:] == ['transfer']
root = Path(sys.argv[1])
root.mkdir(exist_ok=False)
env = dict(PATH='/usr/bin:/bin', HOME=os.environ['HOME'], PLAYWRIGHT_BROWSERS_PATH='/opt/bcoders/browsers',
           PYTHONPATH='/opt/bcoders/python', LANG='C.UTF-8')


def judge(folder):
    run = sp.run(['python3', '-B', 'transfer.py' if transfer else 'judge.py', str(folder)], env=env, stdout=sp.PIPE, timeout=70)
    result = json.loads(run.stdout)
    if run.returncode or not result['completed']:
        raise RuntimeError('invalid test environment')
    return result


for name in (['dove','swift','owl','control'] if transfer else ['cedar','olive','pine','control']):
    folder = root / name
    folder.mkdir()
    if name == 'control':
        # Valid initial UI but always decrements twice and omits persistent state.
        source = b'''"use client"
import {useState} from "react"
export default function Studio(){
const [n,setN]=useState(4)
return <main><h1>Stock</h1><p data-testid="stock">{n}</p><button data-testid="take" onClick={()=>setN(n-2)}>Take</button><button data-testid="give">Give</button><button data-testid="undo">Undo</button></main>
}'''
    else:
        source = Path(name + '.tsx').read_bytes()
    run = sp.run(['sudo','-n','-u','bc-core','env','-i','PATH=/opt/bcoders/node/bin:/usr/bin:/bin',
                  '/opt/bcoders/node/bin/node', '/opt/bcoders/hq-test35/compile.mjs','transfer' if transfer else 'initial'],
                 input=source, stdout=sp.PIPE, timeout=200)
    if run.returncode:
        raise RuntimeError('compiler transport or submission envelope failure')
    report = json.loads(run.stdout)
    if report['built']:
        archive = base64.b64decode(report.pop('zip'))
        assert hashlib.sha256(archive).hexdigest() == report['digest']
        with zipfile.ZipFile(io.BytesIO(archive)) as z:
            assert z.read('app/studio/Studio.tsx') == source
            (folder/'index.html').write_bytes(z.read('index.html'))
        (folder/'project.zip').write_bytes(archive)
        for key in ['desktop','mobile']:
            if img := report.pop(key,None):
                (folder/(key+'.png')).write_bytes(base64.b64decode(img))
        report['hidden'] = judge(folder)
        if name == 'control':
            assert report['qa']==0 and not report['hidden']['quality']['cases']['320_basic' if transfer else '320_controls']
    elif name == 'control':
        raise RuntimeError('no compiled control')
    (folder/'result.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    print(name,report['built'],report.get('qa'),report.get('failure'),
          [report.get('hidden',{}).get(k,{}).get('passed') for k in ('quality','innovation')],flush=True)
