"""Shared black-box runner. Scores only production Next.js. The portable copy is checked separately."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
import re
import sys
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


def cents(p, key, v):
    attr(p, key, "data-cents", v)
    expect(get(p,key)).to_be_visible()


def active(p, key, on=True):
    attr(p, key, "aria-pressed", "true" if on else "false")


def fits(p):
    check(p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "horizontal overflow")


def total(p, count, amount):
    val(p,"count",count)
    cents(p,"total",amount)


def seats(p, n, left):
    attr(p, f"slot-{n}","data-left",left)


def row(p, n, slot, size, price):
    r=get(p,"reservation").nth(n)
    expect(r).to_be_visible()
    for k,v in (("slot",slot),("size",size),("cents",price)):
        expect(r).to_have_attribute("data-"+k,str(v))
    return r


def depth(p, target):
    slider = get(p,"depth")
    slider.press("Home" if target==0 else "End")
    expect(slider).to_have_value(str(target))


def sample(p):
    return get(p,"canvas").screenshot(animations="allow",timeout=12000)


def present(p, project):
    if project=="shop":
        for i in range(6):
            expect(get(p,f"item-{i}")).to_be_visible()
        total(p,0,0)
    elif project=="book":
        for i in range(4):
            expect(get(p,f"slot-{i}")).to_be_visible()
        active(p,"slot-0")
    else:
        expect(get(p,"canvas")).to_be_visible()
        active(p,"work-0")
        check(get(p,"canvas").evaluate("e=>e.localName==='svg' && e.hasAttribute('viewBox')"), "expected SVG canvas")


def transaction(p, kind):
    if kind=="shop":
        click(p,"add-0")
        total(p,1,9450)
    elif kind=="book":
        click(p,"reserve")
        seats(p,0,3)
        row(p,0,0,1,2450)
    else:
        click(p,"next")
        active(p,"work-1")


def shop(p, n, final):
    if n==2:
        i,term=(4,"  ΚΥΨΕΛΗ ") if final else (2,"  ΙΡΙΔΑ ")
        get(p,"search").fill(term)
        expect(get(p,f"item-{i}")).to_be_visible()
        for other in set(range(6))-{i}:
            expect(get(p,f"item-{other}")).to_be_hidden()
    if n==3:
        click(p,"hang")
        for i in [1,3,5]:
            expect(get(p,f"item-{i}")).to_be_visible()
        get(p,"search").fill("ψίδα")
        expect(get(p,"empty")).to_be_visible()
        click(p,"clear")
        expect(get(p,"search")).to_have_value("")
        present(p,"shop")
    if n==4:
        i=3 if final else 0
        card=get(p,f"item-{i}")
        active(p,f"v-{i}-0")
        old=card.inner_text()
        before=card.screenshot(animations="disabled")
        click(p,f"v-{i}-1")
        active(p,f"v-{i}-1")
        active(p,f"v-{i}-0",False)
        check(card.inner_text()!=old and card.screenshot(animations="disabled")!=before,"variant display unchanged")
    if n==5:
        transaction(p,"shop")
        click(p,"add-2")
        total(p,2,18850)
        click(p,"minus-0-0")
        total(p,1,10400)
        if final:
            click(p,"minus-2-0")
            click(p,"v-4-1")
            click(p,"add-4")
            total(p,1,8500)
            click(p,"plus-4-1")
            total(p,2,16000)
    if n==6:
        expect(get(p,"add-4")).to_be_disabled()
        click(p,"v-1-1")
        expect(get(p,"add-1")).to_be_disabled()
        click(p,"add-0")
        click(p,"plus-0-0")
        for key in ["add-0","plus-0-0"]:
            expect(get(p,key)).to_be_disabled()
        total(p,2,17900)
        if final:
            click(p,"minus-0-0")
            expect(get(p,"add-0")).to_be_enabled()
            click(p,"add-0")
            total(p,2,17900)
    if n==7:
        click(p,"add-0")
        click(p,"v-0-1")
        click(p,"add-0")
        total(p,2,19150)
        val(p,"qty-0-0",1)
        val(p,"qty-0-1",1)
        get(p,"search").fill("θόλος")
        click(p,"minus-0-0")
        total(p,1,10700)
        click(p,"minus-0-1")
        total(p,0,0)
    if n==8:
        click(p,"v-2-1")
        click(p,"add-2")
        click(p,"add-2")
        wait_saved(p)
        p.reload(wait_until="domcontentloaded")
        total(p,2,22300)
        val(p,"qty-2-1",2)
        expect(get(p,"plus-2-1")).to_be_disabled()


def book(p,n,final):
    if n==2:
        active(p,"size-1")
        cents(p,"quote",2450)
    if n==3:
        for i,k in enumerate([4,2,0,5]):
            seats(p,i,k)
        expect(get(p,"slot-2")).to_be_disabled()
        click(p,"size-4")
        click(p,"slot-3")
        active(p,"size-4")
        active(p,"slot-3")
    if n==4:
        for i,k in [(3,6615),(4,8820),(2,4900),(1,2450)]:
            click(p,f"size-{i}")
            cents(p,"quote",k)
    if n==5:
        click(p,"slot-3")
        click(p,"size-3")
        click(p,"reserve")
        row(p,0,3,3,6615)
        seats(p,3,2)
        active(p,"size-3")
        expect(get(p,"reserve")).to_be_disabled()
    if n==6:
        click(p,"size-3")
        click(p,"slot-1")
        expect(get(p,"reserve")).to_be_disabled()
        click(p,"size-2")
        click(p,"reserve")
        seats(p,1,0)
        active(p,"slot-1")
        expect(get(p,"slot-1")).to_be_disabled()
        expect(get(p,"reserve")).to_be_disabled()
        if final:
            get(p,"reservation").get_by_test_id("cancel").click()
            expect(get(p,"reserve")).to_be_enabled()
            click(p,"reserve")
            seats(p,1,0)
    if n==7:
        click(p,"size-2")
        click(p,"reserve")
        if final:
            click(p,"slot-3")
        click(p,"size-1")
        click(p,"reserve")
        row(p,0,0,2,4900).get_by_test_id("cancel").click()
        expect(get(p,"reservation")).to_have_count(1)
        row(p,0,3 if final else 0,1,2450)
        seats(p,0,4 if final else 3)
        seats(p,3,4 if final else 5)
    if n==8:
        click(p,"slot-3")
        click(p,"size-4")
        click(p,"reserve")
        wait_saved(p)
        p.reload(wait_until="domcontentloaded")
        seats(p,3,1)
        row(p,0,3,4,8820).get_by_test_id("cancel").click()
        seats(p,3,5)
        expect(get(p,"reservation")).to_have_count(0)
        if final:
            p.reload(wait_until="domcontentloaded")
            expect(get(p,"slot-0")).to_be_visible()
            seats(p,3,5)
            expect(get(p,"reservation")).to_have_count(0)


def art(p,n,final):
    if n==2:
        names, images=set(),set()
        for i in range(3):
            click(p,f"work-{i}")
            active(p,f"work-{i}")
            title=get(p,"title").inner_text().strip()
            check(title,"empty title")
            names.add(title)
            images.add(sample(p))
        check(len(names)==len(images)==3,"works do not differ")
    if n==3:
        for action,i in [("prev",2),("next",0),("next",1),("prev",0)]:
            click(p,action)
            active(p,f"work-{i}")
    if n==4:
        p.keyboard.press("ArrowRight")
        active(p,"work-1")
        p.keyboard.press("ArrowLeft")
        active(p,"work-0")
        get(p,"depth").focus()
        p.keyboard.press("ArrowRight")
        active(p,"work-0")
    if n==5:
        for i in ([0,1,2] if final else [0]):
            click(p,f"work-{i}")
            depth(p,0)
            p.wait_for_timeout(350)
            low=sample(p)
            depth(p,100)
            p.wait_for_timeout(350)
            check(sample(p)!=low,f"depth unchanged for {i}")
    if n==6:
        depth(p,100)
        click(p,"work-1")
        expect(get(p,"depth")).to_have_value("50")
        depth(p,0)
        click(p,"work-0")
        expect(get(p,"depth")).to_have_value("100")
        if final:
            click(p,"work-1")
            expect(get(p,"depth")).to_have_value("0")
    if n==7:
        click(p,"notes")
        attr(p,"notes","aria-expanded","true")
        notes=set()
        for i in range(3):
            expect(get(p,"note")).to_be_visible()
            txt=get(p,"note").inner_text().strip()
            check(len(txt)>=60,"short note")
            notes.add(txt)
            click(p,"next")
        check(len(notes)==3,"note not updated")
        click(p,"notes")
        expect(get(p,"note")).to_be_hidden()
    if n==8:
        active(p,"motion")
        a=sample(p)
        p.wait_for_timeout(560)
        check(a!=sample(p),"no motion")
        click(p,"motion")
        active(p,"motion",False)
        stationary(p)
        click(p,"next")
        stationary(p)
    if n==10:
        active(p,"motion",False)
        stationary(p)
        click(p,"next")
        stationary(p)


def stationary(p):
    p.wait_for_timeout(440)
    first=sample(p)
    p.wait_for_timeout(630)
    check(sample(p)==first,"art not still")


def wait_saved(p):
    p.wait_for_function("() => localStorage.length>0")


def damaged(p, project,final):
    transaction(p,project)
    wait_saved(p)
    p.evaluate("""bad=>Object.keys(localStorage).forEach(key=>localStorage.setItem(key,bad))""",
               '{"bad":-90}' if final else '{')
    p.reload(wait_until="domcontentloaded")
    present(p,project)
    transaction(p,project)


def bonus(p):
    active(p,"bonus",False)
    expect(get(p,"benefit")).to_be_hidden()
    click(p,"bonus")
    active(p,"bonus")
    expect(get(p,"benefit")).to_be_visible()
    check(get(p,"benefit").inner_text().strip(),"empty benefit")
    click(p,"bonus")
    active(p,"bonus",False)
    expect(get(p,"benefit")).to_be_hidden()


def shots(p, project, dest):
    def snap(name):
        p.mouse.move(0,0)
        p.screenshot(path=str(dest/(name+".png")),animations="disabled")
    snap("wide")
    p.set_viewport_size({"width":390,"height":844})
    snap("phone")
    p.set_viewport_size({"width":1440,"height":960})
    click(p,"bonus")
    get(p,"benefit").scroll_into_view_if_needed()
    snap("extra")
    click(p,"bonus")
    if project=="shop":
        click(p,"v-0-1")
        click(p,"add-0")
        get(p,"qty-0-1").scroll_into_view_if_needed()
    if project=="book":
        click(p,"size-3")
        click(p,"reserve")
        get(p,"reservation").first.scroll_into_view_if_needed()
    if project=="art":
        click(p,"work-2")
        depth(p,100)
        click(p,"notes")
    snap("variant")


def run(browser, url, project, dest, axe, final, portable):
    report={"tests":{},"external":[],"errors":[]}
    def execute(n,blocked=False,images=False):
        context=browser.new_context(viewport={"width":1440,"height":960},locale="el-GR",
                                    reduced_motion="no-preference" if n==8 else "reduce")
        p=context.new_page()
        p.set_default_timeout(6500)
        if blocked:
            p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled')}})")
        issues=[]
        p.on("pageerror",lambda e: issues.append(str(e)[:160]))
        p.on("console",lambda m:issues.append(m.text[:160]) if m.type=="error" else None)
        def request(r):
            if re.match("^https?://",r.url) and not r.url.startswith(url):
                report["external"].append(r.url[:100])
        p.on("request",request)
        try:
            p.goto(url,wait_until="load")
            expect(get(p,"bonus")).to_be_visible()
            p.wait_for_timeout(170)
            if images:
                shots(p,project,dest)
                return
            if n==1:
                present(p,project)
                fits(p)
                check(not issues,str(issues))
            elif n==9:
                for width in [320,390]:
                    p.set_viewport_size({"width":width,"height":730})
                    fits(p)
                transaction(p,project)
                fits(p)
            elif n==10 and project!="art":
                if blocked:
                    transaction(p,project)
                else:
                    damaged(p,project,final)
            elif n==11:
                p.add_script_tag(path=str(axe))
                flags=p.evaluate("""async()=> (await axe.run()).violations
                     .filter(v=>['serious','critical'].includes(v.impact))
                     .map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target.join(','))])""")
                check(not flags,str(flags))
            elif n==12:
                bonus(p)
            else:
                {"shop":shop,"art":art,"book":book}[project](p,n,final)
            report["tests"].setdefault(str(n),"ok")
        except Exception as e:
            msg=(str(e).strip() or type(e).__name__)[:460]
            if images:
                report["image_issue"]=msg
            else:
                report["tests"][str(n)]=msg
        finally:
            if issues:
                report["errors"].append([n,issues[:2]])
            context.close()
    for i in range(1,13):
        execute(i)
    if project!="art":
        execute(10,blocked=True)
    if not portable:
        execute(0,images=True)
    return report


def measure(browser,site,project,dest,axe,final):
    dest.mkdir(exist_ok=True,parents=True)
    with serve(site) as url:
        report=run(browser,url,project,dest,axe,final,site.is_file())
    (dest/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False))
    print(dest, sum(v=="ok" for v in report["tests"].values()),{k:v[:85] for k,v in report["tests"].items() if v!="ok"},report.get("image_issue","")[:60],flush=True)


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        measure(browser,Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3]),Path(sys.argv[4]),"--final" in sys.argv)
        browser.close()
