"""Only on the fixed public gate and reviewed probes, in disposable copies."""
import hashlib, json, os, re, subprocess, sys, tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
gate = Path(sys.argv[1]).read_text()
assert hashlib.sha256(gate.encode()).hexdigest() == '0e661326bddd85bfd89e77a41261798def9874b1cc7915feb23b3c15765c40dd'
gate = re.search(r'export function reviewValid\(.*?\n}', gate, re.S).group()+'\n'
faults = json.loads((here / 'faults.json').read_text())
assert len(faults)==26 and all(gate.count(x['find'])==1 for x in faults)
additional=json.loads((here / 'holdout.json').read_text())
assert len(additional)==10 and all(gate.count(x['find'])==1 for x in additional)
faults.extend({**x,'split':'independent','why':'independent-'+str(i)} for i,x in enumerate(additional,1))
runner = """
import {probes} from './rules.mjs'
import {reviewValid} from './gate.mjs'
let n=0
const ok=probes((...args)=>{n++;return reviewValid(...args)})
if(n>24||n<1)throw Error('budget')
console.log(n)
if(ok!==true)process.exitCode=1
"""
def run(*cmd, expect=0):
    p = subprocess.run(cmd, cwd=d, capture_output=True, timeout=70, text=True)
    if p.returncode!=expect: raise RuntimeError([cmd,p.returncode,p.stdout[-450:],p.stderr[-450:]])
    return p.stdout

results={}
for arm in ['KITE','FJORD','ORBIT']:
    with tempfile.TemporaryDirectory() as temp:
        d=Path(temp)
        rule=(here/'arms'/arm/'rules.mjs').read_bytes()
        assert len(rule)<=6000
        (d/'rules.mjs').write_bytes(rule)
        (d/'gate.mjs').write_text(gate)
        (d/'runner.mjs').write_text(runner)
        (d/'edits.json').write_text(json.dumps([{k:x[k] for k in ('file','find','replace','why')} for x in faults]))
        run('git','init','-q')
        run('git','add','.')
        run('git','-c','user.name=Lab','-c','user.email=lab@localhost.invalid','commit','-qm','sealed')
        count=int(run('node','runner.mjs'))
        run('100x','verify','add','gate','--kind','postcondition','--property','Both bound approvals','--level','sampled','--covers','gate.mjs','--command','node runner.mjs')
        run('100x','verify','run','gate')
        run('100x','verify','mutate','gate','--edits','edits.json')
        report=(d/'verify/mutation/gate.txt').read_text()
        observed=re.findall(r'^  (survived|killed) +gate.mjs:\d+  edit: (.+?)(?:\. exit \d+)?$',report,re.M)
        assert len(observed)==len(faults),report[:440]
        checked={}
        for label,name in observed:
            f=next(t for t in faults if t['why']==name)
            (d/'gate.mjs').write_text(gate.replace(f['find'],f['replace']))
            n=int(run('node','runner.mjs',expect=int(label=='killed')))
            checked[name]=dict(split=f['split'],detected=label=='killed',calls=n)
        assert len(checked)==len(faults)
        (d/'gate.mjs').write_text(gate)
        status=run('100x','verify','status').split()[0]
        (d/'gate.mjs').write_text(gate+'// changed\n')
        stale=run('100x','verify','status',expect=1).split()[0]
        results[arm]=dict(sha256=hashlib.sha256(rule).hexdigest(),calls=count,bytes=len(rule),cases=checked,ledger=[status,stale])
        print(arm,count,[k for k,v in checked.items() if not v['detected']],status,stale)
(here/'r29.json').write_text(json.dumps(results,indent=2)+'\n')
