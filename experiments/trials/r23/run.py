"""R23 deterministic, non-preemptive, three-worker dispatch experiment."""
import json
from random import Random

ROLES=(0,1,2,0)  # Design, implementation, independent test, final review
POLICIES={'fifo':None,'priority':None,'borrow':1,'expensive':3}
FOLLOWUP={'fifo':None,'priority':None,'borrow':1,'capped':1,'capped3':3}
FAMILIES=('steady','burst','specialist')


def batch(family, seed):
    rng=Random(17000+100*FAMILIES.index(family)+seed)
    jobs=[]
    arrival=0
    for i in range(12):
        if family=='burst':
            arrival=14*(i//4)
        elif i:
            arrival+=rng.randint(2,7)
        times=(rng.randint(1,4),rng.randint(6,10) if family=='specialist' else rng.randint(2,6),
               rng.randint(1,4),rng.randint(1,2))
        urgent=(seed+i)%4==0
        due=arrival+sum(times)+(rng.randint(3,8) if urgent else rng.randint(10,22))
        jobs.append(dict(arrival=arrival,due=due,urgent=urgent,times=times))
    return jobs


def simulate(jobs,policy,*,reserve=True):
    """Trace entries are (start,end,worker). All events at a shared tick finish before dispatch."""
    penalty=(POLICIES | FOLLOWUP)[policy]
    overhead=0
    held=set()
    work=[[] for _ in jobs]
    free=[0]*3
    tick=0
    while any(len(w)<4 for w in work):
        ready=[i for i,w in enumerate(work) if len(w)<4 and jobs[i]['arrival']<=tick
               and (not w or w[-1][1]<=tick)]
        idle={n for n,t in enumerate(free) if t<=tick}

        def rank(i):
            job=jobs[i]
            return (job['arrival'],i) if policy=='fifo' else (not job['urgent'],job['due'],job['arrival'],i)

        for i in sorted(ready,key=rank):
            w=work[i]
            step=len(w)
            primary=ROLES[step]
            # Both quality stages must stay independent of implementation.
            available=idle-{w[1][2]} if step>=2 else idle
            if primary in available:
                chosen=primary
            elif penalty is not None and available:
                if policy in ('capped','capped3'):
                    mandatory=step>=2 and w[1][2]==primary
                    if not mandatory:
                        if free[primary]-tick<=penalty:
                            continue
                    revealed=sum(sum(j['times']) for j in jobs if j['arrival']<=tick)
                    # The substitute builder will be ineligible for one later step.
                    future=reserve and step==1
                    claims=len(held)+int(future)-int(mandatory and i in held)
                    if 10*(overhead+(1+claims)*penalty)>revealed:
                        continue
                    if future:
                        held.add(i)
                    elif mandatory:
                        held.discard(i)
                overhead+=penalty
                chosen=min(available)
            else:
                continue
            duration=jobs[i]['times'][step]+(penalty if chosen!=primary else 0)
            free[chosen]=tick+duration
            w.append((tick,free[chosen],chosen))
            idle.remove(chosen)
        tick+=1
        assert tick<500
    assert not held
    return work


def summary(jobs,work):
    ontime=[w[-1][1]<=j['due'] for w,j in zip(work,jobs,strict=True)]
    actual=sum(e-s for w in work for s,e,_ in w)
    base=sum(sum(j['times']) for j in jobs)
    return dict(delivered=len(work),timely=sum(ontime),
                urgent=sum(ok and j['urgent'] for ok,j in zip(ontime,jobs)),
                startWait=sum(w[0][0]-j['arrival'] for w,j in zip(work,jobs)),
                duration=max(w[-1][1] for w in work),work=actual,overhead=actual-base)


def report(followup=False,offset=0):
    evidence={}
    all_rows=[]
    policies=FOLLOWUP if followup else POLICIES
    for family in FAMILIES:
        groups=[]
        for seed in range(offset,offset+40):
            jobs=batch(family,seed)
            groups.append({p:summary(jobs,simulate(jobs,p)) for p in policies})
        all_rows+=groups
        evidence[family]=aggregate(groups)
    total=aggregate(all_rows)
    alternative=total['capped' if followup else 'borrow']
    accept=all(alternative['timely']>total[p]['timely'] and alternative['urgent']>=total[p]['urgent']
               for p in ('fifo','priority')) and 10*alternative['overhead']<=total['fifo']['work']
    return dict(workloads=len(all_rows),jobs_per_run=12,urgent_per_run=3,groups=evidence,
                total=total,recommend=accept)


def aggregate(rows):
    results={}
    for policy in rows[0]:
        counts={k:sum(r[policy][k] for r in rows) for k in rows[0][policy]}
        delta=[r[policy]['timely']-r['priority']['timely'] for r in rows]
        counts['vsPriority']=[sum(d>0 for d in delta),delta.count(0),sum(d<0 for d in delta)]
        results[policy]=counts
    return results


if __name__=='__main__':
    import sys
    start=80 if '--new' in sys.argv else 40 if '--followup' in sys.argv else 0
    print(json.dumps(report(start>0,start),indent=2))
