"""Descriptive cross-checks, kept separate from the predeclared ranking."""
from pathlib import Path
import json
import sys
from random import Random
from measure import serve,active,attr,click,get,val,seats,cents,total,row,expect,sync_playwright,depth,sample,stationary
from assemble import TITLES


def checkout(p,record):
    unit=[8950,12400,9900,15950,6750,21000]
    stock=[[2,1],[1,0],[3,2],[2,2],[0,2],[1,1]]
    cart={}
    rng=Random(353)
    sequence=[(i,v) for i in range(6) for v in range(2)]
    sequence+=rng.choices(sequence,k=24)
    for n,(i,v) in enumerate(sequence):
        click(p,f"v-{i}-{v}")
        qty=cart.get((i,v),0)
        if qty==stock[i][v]:
            expect(get(p,f"add-{i}")).to_be_disabled()
            if qty>0:
                click(p,f"minus-{i}-{v}")
                qty-=1
        else:
            click(p,f"add-{i}")
            qty+=1
        cart[i,v]=qty
        if n in (10,24):
            p.reload(wait_until="load")
        count=sum(cart.values())
        sub=sum((unit[k]+1250*f)*q for (k,f),q in cart.items())
        total(p,count,sub+(500 if 0<sub<15000 else 0))
        got=get(p,f"qty-{i}-{v}")
        if qty:
            val(p,f"qty-{i}-{v}",qty)
        else:
            expect(got).to_be_hidden()
        record.append([i,v,qty,count,sub])
    for (i,v),qty in cart.items():
        for _ in range(qty):
            click(p,f"minus-{i}-{v}")
    total(p,0,0)
    record.append("empty")


def planner(p,record):
    left=[4,2,0,5]
    groups=[]
    rng=Random(159)
    for n in range(32):
        available=[s for s,q in enumerate(left) if q]
        if groups and (n%3==2 or not available):
            i=rng.randrange(len(groups))
            s,q=groups.pop(i)
            get(p,"reservation").nth(i).get_by_test_id("cancel").click()
            left[s]+=q
            action="cancel"
        else:
            s=rng.choice(available)
            q=rng.randrange(1,5)
            click(p,f"slot-{s}")
            click(p,f"size-{q}")
            price=[0,2450,4900,6615,8820][q]
            cents(p,"quote",price)
            if q>left[s]:
                expect(get(p,"reserve")).to_be_disabled()
                action="blocked"
            else:
                click(p,"reserve")
                groups.append((s,q))
                left[s]-=q
                row(p,len(groups)-1,s,q,price)
                action="reserve"
        if n in (11,23):
            p.reload(wait_until="load")
        expect(get(p,"reservation")).to_have_count(len(groups))
        for k,r in enumerate(left):
            seats(p,k,r)
        record.append([action,s,q,left.copy()])
    while groups:
        get(p,"reservation").first.get_by_test_id("cancel").click()
        groups.pop(0)
    for k,r in enumerate([4,2,0,5]):
        seats(p,k,r)
    record.append("empty")


def exhibition(p,record):
    for i in range(3):
        click(p,f"work-{i}")
        active(p,"motion",False)
        depth(p,100)
        stationary(p)
        original=sample(p)
        click(p,"bonus")
        active(p,"bonus")
        active(p,f"work-{i}")
        expect(get(p,"depth")).to_have_value("100")
        stationary(p)
        overlay=sample(p)
        click(p,"bonus")
        active(p,"bonus",False)
        expect(get(p,"depth")).to_have_value("100")
        stationary(p)
        record.append(dict(work=i,hero_changed=original!=overlay,restored=original==sample(p)))
        assert record[-1]["restored"],"art did not return to same pixels"


def inspect(browser,project,path):
    record=[]
    with serve(path) as url:
        p=browser.new_page(viewport={"width":1280,"height":845},reduced_motion="reduce")
        p.set_default_timeout(6000)
        try:
            p.goto(url,wait_until="networkidle")
            {"book":planner,"art":exhibition,"shop":checkout}[project](p,record)
            return dict(completed=True,trace=record)
        except Exception as e:
            return dict(completed=False,issue=str(e)[:280],trace=record)
        finally:
            p.close()


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for directory in sys.argv[1:]:
            path=Path(directory)
            for project in TITLES:
                outcome=inspect(browser,project,path/project/"out")
                dest=path.parent/"review"/path.name/project/"stress.json"
                dest.write_text(json.dumps(outcome,indent=2,ensure_ascii=False))
                print(project,outcome["completed"],len(outcome["trace"]),outcome.get("issue","")[:100],flush=True)
        browser.close()
