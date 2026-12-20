"""Shared black-box runner. Scores only production Next.js. The portable copy is checked separately."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
import re
import math
from playwright.sync_api import sync_playwright, expect


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve(path):
    if path.is_file():
        yield path.resolve().as_uri()
        return
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(path))) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{http.server_port}/"
        finally:
            http.shutdown()


def check(value, reason):
    if not value:
        raise AssertionError(reason)


def get(p, key):
    return p.get_by_test_id(key)


def click(p, key):
    get(p,key).click()


def attr(p, key, name, value):
    expect(get(p,key)).to_have_attribute(name,str(value))


def val(p, key, v):
    attr(p, key, "data-value", v)


def active(p, key, on=True):
    attr(p, key, "aria-pressed", "true" if on else "false")


def fits(p):
    check(p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "horizontal overflow")


DURATION=[40,30,40,30,40,50]
ACTS=[(0,0,40),(1,30,60),(2,50,90),(0,90,120),(2,90,130),(1,130,180)]
OLD=[[40,50,0,60,80,110,90],[0,20,30,40,60,75,55],[0]*7]
NEW=[[60,45,30,55,95,120,100],[0,40,35,45,50,65,80],[0,0,25,25,35,60,45]]
DAYS=[list(range(7)),list(range(5)),[5,6]]


def slots(p,ids):
    val(p,"count",len(ids))
    val(p,"minutes",sum(DURATION[i] for i in ids))
    loc=p.locator('[data-testid^="slot-"]:visible')
    expect(loc).to_have_count(len(ids))
    check(loc.evaluate_all("els=>els.map(e=>e.dataset.testid)")==[f"slot-{i}" for i in ids],"plan order")


def compatible(a,b):
    if a>b: a,b=b,a
    return ACTS[b][1]-ACTS[a][2] >= (0 if ACTS[a][0]==ACTS[b][0] else 10)


def live(p,n,final):
    if n==1:
        slots(p,[])
        active(p,"stage-all")
        for i in range(6):
            expect(get(p,f"act-{i}")).to_be_visible()
            active(p,f"pick-{i}",False)
    elif n==2:
        for i in [2,0,1,"all"]:
            click(p,f"stage-{i}")
            active(p,f"stage-{i}")
            for j,(stage,*_) in enumerate(ACTS):
                expect(get(p,f"act-{j}")).to_be_visible(visible=i=="all" or i==stage)
    elif n==3:
        for i in [5,0,2]:
            click(p,f"pick-{i}")
            active(p,f"pick-{i}")
        slots(p,[0,2,5])
    elif n==4:
        click(p,"pick-0")
        click(p,"stage-2")
        click(p,"pick-2")
        slots(p,[0,2])
        click(p,"drop-0")
        slots(p,[2])
        click(p,"pick-2")
        slots(p,[])
    elif n==5:
        click(p,"pick-2")
        for i in [1,3]:
            click(p,f"pick-{i}")
            slots(p,[2])
            expect(get(p,"conflict")).to_be_visible()
            check(get(p,"conflict").inner_text().strip(),"empty conflict")
        click(p,"pick-4")
        slots(p,[2,4])
        check(not get(p,"conflict").is_visible() or not get(p,"conflict").inner_text().strip(),"stale conflict")
    elif n==6:
        selected=[]
        sequence=[4,5,0,2,4,3,5,2,3,1,0,1,5,2,4] if final else [0,2,4,5,4,5,0,1,2,1]
        for i in sequence:
            click(p,f"pick-{i}")
            if i in selected: selected.remove(i)
            elif all(compatible(i,j) for j in selected): selected.append(i)
            slots(p,sorted(selected))
            active(p,f"pick-{i}",i in selected)


def cells(p):
    return p.locator('[data-testid^="cell-"]').evaluate_all("els=>Array.from({length:36},(_,i)=>Number(els.find(e=>e.dataset.testid==='cell-'+i)?.dataset.value))")


def painted(p,pattern,i,ink,mode=0):
    click(p,f"cell-{i}")
    r,c=divmod(i,6)
    expected=pattern[:]
    expected[i]=ink
    if mode==1: expected[6*r+5-c]=ink
    if mode==2:
        for _ in range(3):
            r,c=c,5-r
            expected[6*r+c]=ink
    val(p,f"cell-{i}",ink)
    check(cells(p)==expected,"stroke differs from reference")
    return expected


def tile(p,n,final):
    start=cells(p)
    if n==1:
        check(len(start)==36 and set(start)==set(range(4)) and start[0]==0,"initial tile")
        active(p,"mode-0"); active(p,"ink-1")
        expect(get(p,"repeat")).to_be_visible()
        for key in ["undo","redo"]: expect(get(p,key)).to_be_disabled()
    elif n==2:
        click(p,"ink-3"); active(p,"ink-3")
        painted(p,start,0,3)
    elif n in [3,4,5]:
        mode=1 if n==3 else 2
        click(p,f"mode-{mode}")
        active(p,f"mode-{mode}")
        i=7 if n==3 else (3 if final else 6)
        ink=(start[i]+1)%4
        click(p,f"ink-{ink}")
        end=painted(p,start,i,ink,mode)
        if n==5:
            click(p,"undo")
            check(cells(p)==start,"partial undo")
            expect(get(p,"undo")).to_be_disabled()
            click(p,"redo")
            check(cells(p)==end,"partial redo")
            expect(get(p,"redo")).to_be_disabled()
    elif n==6:
        first=painted(p,start,0,1)
        click(p,"ink-2")
        painted(p,first,0,2)
        click(p,"undo")
        click(p,"ink-1")
        painted(p,first,0,1)
        expect(get(p,"redo")).to_be_enabled()
        click(p,"ink-3")
        last=painted(p,first,0,3)
        expect(get(p,"redo")).to_be_disabled()
        click(p,"reset")
        check(cells(p)==start,"reset")
        click(p,"undo")
        check(cells(p)==last,"reset undo")
        active(p,"ink-3")


def metrics(p,mask,period,day=None):
    days=DAYS[period]
    if day is None: day=days[0]
    def series(table):
        return {d:sum(row[d] for i,row in enumerate(table) if mask & (1<<i)) for d in days}
    current,old=series(NEW),series(OLD)
    total,prior=sum(current.values()),sum(old.values())
    pct=math.floor(1000*(total-prior)/prior+0.5) if prior else "na"
    for k,v in dict(total=total,prior=prior,delta=pct,peak=max(current,key=current.get),now=current[day],then=old[day]).items():
        val(p,k,v)
        expect(get(p,k)).to_be_visible()
    for i in range(7):
        expect(get(p,f"day-{i}")).to_be_visible(visible=i in days)
        if i in days:
            val(p,f"day-{i}",current[i])
            active(p,f"day-{i}",i==day)


def flow(p,n,final):
    if n==1:
        metrics(p,7,0)
        expect(get(p,"chart")).to_be_visible()
    elif n==2:
        click(p,"venue-0")
        active(p,"venue-0",False)
        metrics(p,6,0)
    elif n==3:
        for i in [2,1,0]:
            click(p,f"range-{i}"); active(p,f"range-{i}")
            metrics(p,7,i)
    elif n==4:
        for i in [4,2,6]:
            click(p,f"day-{i}")
            metrics(p,7,0,i)
    elif n==5:
        click(p,"venue-0"); click(p,"venue-1")
        metrics(p,4,0)
        if get(p,"venue-2").is_enabled(): click(p,"venue-2")
        active(p,"venue-2")
        metrics(p,4,0)
        click(p,"venue-1")
        metrics(p,6,0)
    elif n==6:
        mask=7
        for i,period in ([(2,2),(1,1),(2,0),(0,2),(1,1),(2,0)] if final else [(0,1),(2,2),(0,0)]):
            click(p,f"venue-{i}"); mask^=1<<i
            click(p,f"range-{period}")
            d=DAYS[period][-1]; click(p,f"day-{d}")
            metrics(p,mask,period,d)


def transaction(p,kind):
    if kind=="live":
        click(p,"pick-0")
        val(p,"count",1); val(p,"minutes",40)
    elif kind=="tile":
        click(p,"cell-0")
        val(p,"cell-0",1)
    else:
        click(p,"range-2")
        val(p,"total",470)
        active(p,"range-2")


def snapshot(p,kind):
    if kind=="live":
        return p.locator('[data-testid^="slot-"]:visible').evaluate_all("els=>els.map(e=>Number(e.dataset.testid.slice(5)))")
    if kind=="tile": return cells(p)
    pressed=lambda k:get(p,k).get_attribute("aria-pressed")=="true"
    return [sum((1<<i)*pressed(f"venue-{i}") for i in range(3)),next(i for i in range(3) if pressed(f"range-{i}"))]


def ready(p,url):
    p.goto(url,wait_until="networkidle")
    expect(get(p,"bonus")).to_be_visible()


def reload(p):
    p.reload(wait_until="networkidle")
    expect(get(p,"bonus")).to_be_visible()


def storage(p,project,n,key,final):
    original=snapshot(p,project)
    if n==7:
        graphic={"tile":"repeat","flow":"chart"}.get(project)
        if graphic:
            g=get(p,graphic)
            check(g.evaluate("e=>e.tagName.toLowerCase()")== "svg","SVG expected")
            before=g.screenshot(animations="disabled")
        transaction(p,project)
        if graphic: check(g.screenshot(animations="disabled")!=before,"unchanged SVG")
        if project=="live": click(p,"pick-2")
        if project=="flow": click(p,"venue-1")
        saved=snapshot(p,project)
        check(saved!=original and stored(p,key)==saved,"storage payload")
        reload(p)
        check(snapshot(p,project)==saved,"lost state on reload")
        if project=="tile": expect(get(p,"undo")).to_be_disabled()
        if project=="flow": metrics(p,5,2)
        if project=="live": slots(p,[0,2])
    if n==8:
        prior={"live":[1,3],"flow":[1,1],"tile":[3]*36}[project]
        p.evaluate("([key,v])=>localStorage.setItem(key,JSON.stringify(v))",[key,prior])
        p.add_init_script("""{
         const originalRead=Storage.prototype.getItem, originalWrite=Storage.prototype.setItem;
         window.once=0; window.writes=0;
         Storage.prototype.getItem=function(k){
           if(k===KEY && ++window.once===1) throw Error("temporary read failure");
           return originalRead.call(this,k);
         };
         Storage.prototype.setItem=function(k,v){
           if(k===KEY) window.writes++;
           return originalWrite.call(this,k,v);
         };
        }""".replace("KEY",json.dumps(key)))
        reload(p)
        check(p.evaluate("window.once")>=1,"read failure not exercised")
        transaction(p,project)
        if project=="tile": click(p,"ink-3"); click(p,"cell-0"); val(p,"cell-0",3)
        if project=="live": click(p,"pick-2"); slots(p,[0,2])
        if project=="flow": click(p,"venue-0"); metrics(p,6,2)
        check(stored(p,key)==prior and not p.evaluate("window.writes"),"wrote after failed read")
    if n==10:
        corrupt={"live":[0,1] if final else [0,0],"tile":[1]*35+[4],"flow":[0,1]}[project]
        for raw in ["{x",json.dumps(corrupt)]:
            p.evaluate("([k,v])=>localStorage.setItem(k,v)",[key,raw])
            reload(p)
            check(snapshot(p,project)==original,"corrupted state accepted")
        p.evaluate("k=>localStorage.removeItem(k)",key)
        reload(p)
        p.evaluate("""() => {Storage.prototype.setItem=function(){window.failedAttempt=true;throw Error("write denied")}}""")
        transaction(p,project)
        check(p.evaluate("window.failedAttempt===true"),"write error not exercised")


def stored(p,key):
    return p.evaluate("key=>JSON.parse(localStorage.getItem(key))",key)


def change(p,kind):
    if kind=="live":
        click(p,"pick-0");click(p,"pick-2");slots(p,[0,2])
    elif kind=="tile":
        click(p,"mode-2");click(p,"ink-3");click(p,"cell-0")
        click(p,"cell-8");click(p,"cell-13")
        val(p,"cell-0",3)
    else:
        click(p,"venue-0");click(p,"range-2")
        click(p,"day-6");metrics(p,6,2,6)


def benefit(p,enabled):
    active(p,"bonus",enabled)
    area=get(p,"benefit")
    expect(area).to_be_visible(visible=enabled)
    if enabled:
        check(area.inner_text().strip(),"benefit lacks explanation")
        return area.screenshot(animations="disabled")


def bonus(p,kind):
    start=snapshot(p,kind)
    benefit(p,False)
    click(p,"bonus")
    first=benefit(p,True)
    check(start==snapshot(p,kind),"extra mutated user state")
    click(p,"bonus");benefit(p,False)
    change(p,kind)
    later=snapshot(p,kind)
    click(p,"bonus")
    second=benefit(p,True)
    check(first!=second,"same output in both states")
    click(p,"bonus");benefit(p,False)
    check(later==snapshot(p,kind),"extra lost user state")


def shots(p,project,dest):
    def snap(name):
        p.mouse.move(0,0)
        p.screenshot(path=str(dest/(name+".png")),animations="disabled")
    snap("wide")
    p.set_viewport_size({"width":390,"height":844})
    snap("phone")
    p.set_viewport_size({"width":1440,"height":960})
    for name in ("extra","variant"):
        if name=="variant": change(p,project)
        click(p,"bonus")
        get(p,"benefit").scroll_into_view_if_needed()
        snap(name)
        click(p,"bonus")


def run(browser,url,project,dest,axe,final,code,portable):
    report={"tests":{},"external":[],"errors":[]}
    def execute(n):
        context=browser.new_context(viewport={"width":1440,"height":960},locale="el-GR",reduced_motion="reduce")
        p=context.new_page()
        p.set_default_timeout(5000)
        issues=[]
        p.on("pageerror",lambda e: issues.append(str(e)[:160]))
        p.on("console",lambda m:issues.append(m.text[:160]) if m.type=="error" else None)
        def request(route):
            uri=route.request.url
            if re.match("^https?://",uri) and not uri.startswith(url):
                report["external"].append(uri[:100])
                route.abort()
            else: route.continue_()
        context.route("**/*",request)
        try:
            ready(p,url)
            if not n:
                shots(p,project,dest)
                return
            if n==1:
                expect(p.locator("h1")).to_be_visible()
                fits(p)
            if n<=6:
                {"live":live,"tile":tile,"flow":flow}[project](p,n,final)
            elif n in [7,8,10]:
                storage(p,project,n,"r04-"+code+"-"+project,final)
            elif n==9:
                for width in [320,390]:
                    p.set_viewport_size({"width":width,"height":810})
                    fits(p)
                transaction(p,project)
                fits(p)
                click(p,"bonus")
                expect(get(p,"benefit")).to_be_visible()
                fits(p)
                p.set_viewport_size({"width":320,"height":720})
                fits(p)
            elif n==11:
                p.add_script_tag(path=str(axe))
                flags=p.evaluate("""async()=> (await axe.run()).violations
                     .filter(v=>['serious','critical'].includes(v.impact))
                     .map(v=>[v.id,v.nodes.slice(0,4).map(n=>n.target.join(','))])""")
                check(not flags,str(flags))
            elif n==12:
                bonus(p,project)
            check(not issues,str(issues))
            report["tests"][str(n)]="ok"
        except Exception as e:
            msg=(str(e).strip() or type(e).__name__)[:460]
            if n: report["tests"][str(n)]=msg
            else: report["image_issue"]=msg
        finally:
            if issues: report["errors"].append([n,issues[:2]])
            context.close()
    for i in range(1,13):
        execute(i)
    if not portable: execute(0)
    return report


def measure(browser,site,project,dest,axe,final,code):
    dest.mkdir(exist_ok=True,parents=True)
    with serve(site) as url:
        report=run(browser,url,project,dest,axe,final,code,site.is_file())
    (dest/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False))
    print(dest, sum(v=="ok" for v in report["tests"].values()),{k:v[:140] for k,v in report["tests"].items() if v!="ok"},report.get("image_issue","")[:60],flush=True)
