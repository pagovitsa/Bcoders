"""Descriptive, out-of-score challenges beyond R04's twelve groups."""
from itertools import combinations
from pathlib import Path
import json
import sys
from measure import (serve,ready,click,get,expect,check,sync_playwright,ACTS,slots,metrics,
                     cells,painted,DAYS,stored,snapshot,reload)


def schedule(p,record):
    # Check every legal subset by walking adjacent performances. Then try each of the six toggles.
    legal=set()
    for size in range(7):
        for ids in combinations(range(6),size):
            pairs=zip(ids,ids[1:])
            if all(ACTS[a][2]+10*(ACTS[a][0]!=ACTS[b][0])<=ACTS[b][1] for a,b in pairs):
                legal.add(ids)
    record.update(feasible=len(legal),transitions=0,recommendations=[])
    for ids in sorted(legal):
        for i in ids: click(p,f"pick-{i}")
        slots(p,list(ids))
        click(p,"bonus")
        text=get(p,"benefit").inner_text()
        click(p,"bonus")
        duration=lambda plan:sum(ACTS[i][2]-ACTS[i][1] for i in plan)
        best=max(duration(plan) for plan in legal if set(ids)<=set(plan))
        record["recommendations"].append(dict(plan=ids,best=best,extra=best-duration(ids),output=text))
        for i in range(6):
            nxt=tuple(sorted(set(ids)^{i}))
            click(p,f"pick-{i}")
            slots(p,list(nxt if nxt in legal else ids))
            if nxt in legal: click(p,f"pick-{i}")
            record["transitions"]+=1
        for i in ids: click(p,f"drop-{i}")
        slots(p,[])


def pattern(p,record):
    starts=[cells(p)]
    record.update(strokes=0,undos=0,redos=0)
    record["material"]=[]
    for t in range(40):
        if t in (0,20):
            click(p,"bonus")
            record["material"].append(dict(counts=[starts[-1].count(i) for i in range(4)],
                                           output=get(p,"benefit").inner_text()))
            click(p,"bonus")
        i=(7*t+2)%36
        ink=(starts[-1][i]+1)%4
        mode=t%3
        click(p,"mode-"+str(mode))
        click(p,"ink-"+str(ink))
        starts.append(painted(p,starts[-1],i,ink,mode))
        record["strokes"]+=1
    for action,states in [("undo",starts[-2::-1]),("redo",starts[1:])]:
        for state in states:
            click(p,action)
            check(cells(p)==state,action+" broke history")
            record[action+"s"]+=1
        expect(get(p,action)).to_be_disabled()


def network(p,record):
    record.update(filters=0,days=0,recommendations=[])
    last=7
    for mask in [7,6,2,3,1,5,4]:
        if mask!=last: click(p,"venue-"+str((mask^last).bit_length()-1))
        last=mask
        for period in (1,2,0):
            click(p,"range-"+str(period))
            metrics(p,mask,period)
            click(p,"bonus")
            record["recommendations"].append(dict(mask=mask,period=period,output=get(p,"benefit").inner_text()))
            click(p,"bonus")
            record["filters"]+=1
            for day in DAYS[period]:
                click(p,"day-"+str(day))
                metrics(p,mask,period,day)
                record["days"]+=1


def exercise(browser,root,code,project,fn):
    record={"completed":False}
    with serve(root/code/project/"out") as url:
        p=browser.new_page(viewport={"width":1280,"height":920},reduced_motion="reduce")
        p.set_default_timeout(4500)
        try:
            ready(p,url)
            fn(p,record)
            state=snapshot(p,project)
            check(stored(p,f"r04-{code}-{project}")==state,"storage")
            reload(p)
            check(snapshot(p,project)==state,"reload")
            record["completed"]=True
        except Exception as exc:
            record["failure"]=str(exc)[:360]
        finally:
            p.close()
    print(code,project,record,flush=True)
    (root/"review"/code/project/"challenge.json").write_text(json.dumps(record,indent=2,ensure_ascii=False))


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for directory in sys.argv[1:]:
            path=Path(directory)
            for project,fn in [("live",schedule),("tile",pattern),("flow",network)]:
                exercise(browser,path.parent,path.name,project,fn)
        browser.close()
