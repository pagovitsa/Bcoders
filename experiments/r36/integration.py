"""One Next.js production export containing the unchanged decisions. No gold in the bundle."""
import json
from pathlib import Path
import shutil
import subprocess as sp
import sys
import tempfile
import zipfile

def read(n):
    return json.loads(Path(n+'.json').read_text())

with tempfile.TemporaryDirectory() as tmp:
    site=Path(tmp)/'web'
    shutil.copytree('/opt/bcoders/current/runtime/template',site)
    (site/'node_modules').symlink_to('/opt/bcoders/base/node_modules')
    studio=site/'app'/'studio'
    studio.mkdir()
    (studio/'style.css').write_text('pre{white-space:pre-wrap;overflow-wrap:anywhere}')
    imports=['"use client"', 'import {useState} from "react"']
    samples={}
    names=[]
    for arm in read('responses'):
        name=arm['id']
        key=arm['project']
        assert arm['compiled'] and name.isalpha() and len(name)==4
        names.append(name)
        samples[key]=[row['x'] for row in read(key)['tests']+read('extra')[key]]
        imports.append('import {decide as '+name+'} from "./'+name+'"')
        shutil.copyfile('submissions/'+name+'.ts',studio/(name+'.ts'))
    lines=['const cases:Record<string,Record<string,unknown>[]>= '+json.dumps(samples),
           'function evaluate(){return JSON.stringify({']
    for row in read('responses'):
        lines.append(row['id']+':cases.'+row['project']+'!.map(x=>'+row['id']+'(x)),')
    lines+=['})}', '''export default function Studio(){
 const [v,setV]=useState<string|null>(null)
 return <main><h1>Bcoders · R36</h1>
 <button onClick={()=>setV(evaluate())}>Εκτέλεση</button>
 <pre data-testid="data" data-ran={v!==null}>{v??evaluate()}</pre></main>
}''']
    (studio/'Studio.tsx').write_text('\n'.join(imports+lines)+'\n')
    for args in [['typescript/bin/tsc','--noEmit','--noUncheckedIndexedAccess','--exactOptionalPropertyTypes'],
                 ['next/dist/bin/next','build','--webpack']]:
        sp.run(['node','node_modules/'+args[0],*args[1:]],cwd=site,check=True,stdout=sys.stderr,timeout=90)
    with zipfile.ZipFile(sys.stdout.buffer,'w',zipfile.ZIP_DEFLATED) as z:
        for path in (site/'out').rglob('*'):
            if path.is_file():
                z.write(path,path.relative_to(site/'out').as_posix())
