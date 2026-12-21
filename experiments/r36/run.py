"""Invoke as an ordinary user in a transient, private, resource-limited VM job."""
from pathlib import Path
import tempfile
import json
import re
import hashlib
import subprocess as sp
import sys

def read(name):
    return json.loads(Path(name+'.json').read_text())

def run(argv,folder,data=b''):
    return sp.run(argv,cwd=folder,timeout=12,input=data,capture_output=True)

responses=[]
transfer=[]
log=[]
extra=read('extra')
for row in sorted(read('mapping'),key=lambda r:r['id']):
    key,name=row['project'],row['id']
    assert key in extra and re.fullmatch('[a-z]{4}',name)
    doc=read(key)
    inputs=[item['x'] for item in doc['tests']+extra[key]]
    assert len(inputs)==21
    source=Path('submissions',name+'.ts').read_bytes()
    receipt=dict(id=name,project=key,bytes=len(source),compiled=False,output=None,replay=None)
    audit=dict(id=name,sha256=hashlib.sha256(source).hexdigest())
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)
        (folder/'submission.ts').write_bytes(source)
        (folder/'execute.mjs').write_bytes(Path('execute.mjs').read_bytes())
        compiler=['node','/opt/bcoders/base/node_modules/typescript/bin/tsc','--strict','--target','ES2022',
           '--module','commonjs','--lib','ES2022','--exactOptionalPropertyTypes','--noUncheckedIndexedAccess',
           '--noEmitOnError','--outDir','out','submission.ts']
        if not (0<len(source)<=4096) or re.search(rb'@ts-|\b(?:import|require|eval|process|fetch)\s*[(.]',source):
            audit['error']='envelope'
        else:
            c=run(compiler,folder)
            if c.returncode:
                audit['error']=c.stdout.decode()[:500]
            else:
                receipt['compiled']=True
                for field,items in [('output',inputs),('replay',inputs[::-1])]:
                    proc=run(['node','--permission','--allow-fs-read=./','execute.mjs'],folder,json.dumps(items).encode())
                    if proc.returncode:
                        raise RuntimeError(proc.stderr.decode()[-1500:])
                    values=json.loads(proc.stdout)
                    assert len(values)==21
                    receipt[field]=values if field=='output' else values[::-1]
    hold=dict(id=name,project=key)
    for field in ('output','replay'):
        values=receipt[field]
        hold[field]=values[15:] if values else None
        receipt[field]=values[:15] if values else None
    responses.append(receipt)
    transfer.append(hold)
    log.append(audit)
    print(name,len(source),audit.get('error','ok'),file=sys.stderr,flush=True)
print(json.dumps(dict(responses=responses,transfer=transfer,compilation=log),indent=2))
