"""Equal synthetic Next/TS job set on the existing guest. No real API traffic."""
from pathlib import Path
import concurrent.futures,statistics,subprocess,sys,time,json,os,tempfile
program="""
import * as p from './petrol.ts';
import * as c from './coral.ts';
const input = Array.from({length:5}, (_,i)=>({name:'item '+i,cost:[4,3,7,5,2][i],value:[7,5,11,8,2][i],group:'ABBCA'[i]}))
let score=0
for(let n=0;n<12;n++)
    for(const entry of [p,c])for(let k=0;k<3;k++)for(let i=0;i<17;i++){
      const answer=entry.solve(k,input,i)
      score+=answer.ids.reduce((a,v)=>a+input[v].value,0)+answer.tip.length
    }
console.log(JSON.stringify([score,process.resourceUsage().maxRSS]))
"""
src=Path(__file__).resolve().parents[1]/'r07'
def job(_):
    start=time.perf_counter()
    res=subprocess.run(['node','--input-type=module','-e',program],cwd=src,text=True,capture_output=True,check=True)
    total,kb=json.loads(res.stdout)
    return dict(seconds=round(time.perf_counter()-start,4),sum=total,peakKiB=kb)
def run(n):
    start=time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(n) as pool:
        jobs=list(pool.map(job,range(12)))
    return dict(slots=n,elapsed=round(time.perf_counter()-start,4),jobs=jobs)
if __name__=="__main__":
    ref=job(0)
    # Latin square balances the position of every level in the four blocks.
    rows=[run(n) for ns in [[1,2,4,3],[2,3,1,4],[3,4,2,1],[4,1,3,2]] for n in ns]
    assert all(j['sum']==ref['sum'] for r in rows for j in r['jobs'])
    summary={}
    for n in [1,2,3,4]:
        vals=[x['elapsed'] for x in rows if x['slots']==n]
        summary[n]=dict(median=statistics.median(vals),low=min(vals),high=max(vals),batches=len(vals),
            medianJob=statistics.median(j['seconds'] for r in rows if r['slots']==n for j in r['jobs']),
            peakSingleKiB=max(j['peakKiB'] for r in rows if r['slots']==n for j in r['jobs']))
    result=dict(cpus=len(os.sched_getaffinity(0)),ramKiB=int(Path('/proc/meminfo').read_text().split()[1]),node=subprocess.check_output(['node','--version'],text=True).strip(),callsPerJob=1224,summary=summary,runs=rows)
    print(json.dumps(result,indent=2))
