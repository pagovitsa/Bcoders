"""Compile and evaluate anonymized workers in a networkless transient unit."""
from itertools import product
from pathlib import Path
import json, re, subprocess as sp, sys, tempfile

modules='/opt/bcoders/base/node_modules'
tsc=['node',modules+'/typescript/bin/tsc','--strict','--target','ES2020','--lib','dom,dom.iterable,esnext','--jsx','react-jsx',
    '--skipLibCheck','--module','commonjs','--esModuleInterop','--moduleResolution','node',
    '--exactOptionalPropertyTypes','--noUncheckedIndexedAccess','--noEmitOnError','--outDir','out','submission.tsx']
runner="""'use strict';
const {decide}=require('./out/submission.js')
const inputs=JSON.parse(process.argv[2])
process.stdout.write(JSON.stringify(inputs.map(x=>decide(Object.freeze(x)))))
"""
def run(row):
    name=row['id']
    assert re.fullmatch('[a-z]{5}',name)
    path=Path('submissions',name+'.tsx')
    src=path.read_bytes()
    result=dict(row,compiled=False,bytes=len(src),output=[],replay=[])
    if not 0<len(src)<=7500:
        print(name,'out of budget',len(src),file=sys.stderr)
        return result
    with tempfile.TemporaryDirectory() as td:
        root=Path(td)
        (root/'node_modules').symlink_to(modules)
        (root/'submission.tsx').write_bytes(src)
        (root/'execute.cjs').write_text(runner)
        def execute(cmd):
            return sp.run(cmd,cwd=root,check=True,timeout=18,capture_output=True,text=True).stdout
        def trial(inputs):
            return json.loads(execute(['node','--permission','--allow-fs-read='+td,
                '--allow-fs-read='+modules,'execute.cjs',json.dumps(inputs)]))
        try:
            execute(tsc)
            xs=list(product(range(3),repeat=3))
            result.update(output=trial(xs),replay=trial(xs[::-1])[::-1],compiled=True)
        except (sp.CalledProcessError,sp.TimeoutExpired,ValueError,TypeError) as err:
            print(name,str(err)[:160],str(getattr(err,'stdout',''))[:650],
                  str(getattr(err,'stderr',''))[:350],file=sys.stderr)
    return result

roster=json.loads(Path('roster.json').read_text())
selected=[r for r in roster if not sys.argv[1:] or r['id'] in sys.argv[1:]]
assert len(selected)==(len(sys.argv)-1 or 50)
print(json.dumps([run(r) for r in selected],ensure_ascii=False))
