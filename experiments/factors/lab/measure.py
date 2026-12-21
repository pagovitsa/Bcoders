from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect


class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


@contextmanager
def serve(path):
    if path.is_file():
        yield path.resolve().as_uri()
        return
    with ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(path))) as http:
        Thread(target=http.serve_forever,daemon=True).start()
        try:
            yield f"http://127.0.0.1:{http.server_port}/"
        finally:
            http.shutdown()


def click(p,key,times=1):
    for _ in range(times):
        p.get_by_test_id(key).click()


def num(p,key,n):
    el=p.get_by_test_id(key)
    expect(el).to_have_attribute("data-value",str(n))
    assert str(n) in el.inner_text(),key


def snap(p,kind,stage):
    if kind=="cargo":
        qty=[[0,0,0,0],[0,0,0,4],[0,1,0,4],[0,1,2,4]][stage]
        for i,n in enumerate(qty):
            num(p,f"qty-{i}",n)
        num(p,"count",sum(qty))
        num(p,"weight",sum(a*b for a,b in zip(qty,[8,18,5,23])))
    elif kind=="cut":
        order=[[0,1,2,3],[0,2,1,3],[0,2,1,3],[2,0,1,3]][stage]
        assert p.locator("[data-scene]").evaluate_all("els=>els.map(e=>Number(e.dataset.scene))")==order
        for i,n in enumerate([6,4,[8,8,7,2][stage],5]):
            num(p,f"secs-{i}",n)
        num(p,"total",[23,23,22,17][stage])
    else:
        num(p,"count",[6,3,2,2][stage])
        num(p,"total",[0,12,12,36][stage])
        for light in range(3):
            expect(p.get_by_test_id("light-"+str(light))).to_have_attribute("aria-pressed",str(light==[0,1,1,2][stage]).lower())
        expected=[[0,1,2,3,4,5],[0,1,2],[1,2],[3,5]][stage]
        for i in range(6):
            expect(p.get_by_test_id(f"toggle-{i}")).to_be_visible(visible=i in expected)
            expect(p.get_by_test_id(f"remove-{i}")).to_be_visible(visible=i in [[],[2],[2],[2,3,5]][stage])


def act(p,kind,n):
    if kind=="cargo":
        if n==1: click(p,"plus-3",4)
        if n==2: click(p,"minus-3"); click(p,"plus-3"); click(p,"plus-1")
        if n==3:
            try_limit(p,"plus-3")
            click(p,"plus-2",2)
            try_limit(p,"plus-0")
    elif kind=="cut":
        if n==1: click(p,"earlier-2")
        if n==2: click(p,"later-2"); click(p,"earlier-2"); click(p,"minus-2")
        if n==3:
            click(p,"earlier-2"); try_limit(p,"earlier-2")
            click(p,"minus-2",5); try_limit(p,"minus-2")
    else:
        if n==1: click(p,"light-1"); click(p,"toggle-2")
        if n==2: click(p,"gap-7")
        if n==3:
            click(p,"gap-14")
            expect(p.get_by_test_id("empty")).to_be_visible()
            click(p,"light-2"); click(p,"toggle-3"); click(p,"toggle-5")
            click(p,"gap-0"); try_limit(p,"toggle-4"); click(p,"gap-14")


def try_limit(p,key):
    if p.get_by_test_id(key).is_enabled():
        click(p,key)


def change(p,kind):
    for n in (1,2):
        act(p,kind,n)


def fits(p):
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"horizontal overflow"


def measure(browser,site,kind,folder,axe,key,photos=False):
    report={"tests":{},"errors":[],"external":[]}
    with serve(site) as url:
        for i in range(1,11):
            context=browser.new_context(viewport={"width":1440,"height":960},locale="el-GR",reduced_motion="reduce")
            p=context.new_page()
            p.set_default_timeout(2600)
            issues=[]
            p.on("pageerror",lambda e: issues.append(str(e)[:120]))
            p.on("console",lambda m:issues.append(m.text[:120]) if m.type=="error" else None)
            def network(r):
                uri=r.request.url
                if uri.startswith(("http:","https:")) and not uri.startswith(url):
                    report["external"].append(uri[:90])
                    r.abort()
                else: r.continue_()
            context.route("**/*",network)

            def ready():
                expect(p.locator("main")).to_have_attribute("data-ready","true")
            def shot(name):
                if photos:
                    p.mouse.move(0,0)
                    p.screenshot(path=str(folder/(name+".png")),animations="disabled")
            try:
                p.goto(url)
                ready()
                if i==1:
                    expect(p.locator("h1")).to_be_visible()
                    shot("wide")
                    p.set_viewport_size({"width":390,"height":844})
                    shot("phone")
                    snap(p,kind,0)
                if i in (2,3,4,5):
                    for step in range(1,min(3,i-1)+1):
                        act(p,kind,step)
                    if i==5: click(p,"reset")
                    snap(p,kind,0 if i==5 else i-1)
                if i in (6,7):
                    change(p,kind)
                    snap(p,kind,2)
                    prior=p.evaluate("key=>localStorage.getItem(key)",key)
                    assert prior,"missing storage"
                    if i==7:
                        p.add_init_script("""const read=Storage.prototype.getItem;
                        Storage.prototype.getItem=function(k){
                            if(k===KEY)throw Error('test');
                            return read.call(this,k);
                        };""".replace("KEY",json.dumps(key)))
                    p.reload()
                    ready()
                    if i==6:
                        snap(p,kind,2)
                    else:
                        expect(p.get_by_test_id("volatile")).to_be_visible()
                        snap(p,kind,0)
                        act(p,kind,1)
                        snap(p,kind,1)
                        assert p.evaluate("key=>localStorage[key]",key)==prior,"old state overwritten"
                if i==8:
                    p.add_script_tag(path=str(axe))
                    flags=p.evaluate("""async()=> (await axe.run()).violations
                    .filter(v=>['serious','critical'].includes(v.impact))
                    .map(v=>[v.id,v.nodes.slice(0,4).map(n=>n.target.join(','))])""")
                    assert not flags,str(flags)
                if i==9:
                    for w in [1440,390,320]:
                        p.set_viewport_size({"width":w,"height":844})
                        fits(p)
                    change(p,kind)
                    click(p,"insight")
                    expect(p.get_by_test_id("answer")).to_be_visible()
                    for w in [320,390,1440]:
                        p.set_viewport_size({"width":w,"height":844})
                        fits(p)
                if i==10:
                    answer=p.get_by_test_id("answer")
                    click(p,"insight")
                    expect(answer).to_be_visible()
                    a=answer.inner_text().strip()
                    answer.scroll_into_view_if_needed()
                    shot("extra")
                    snap(p,kind,0)
                    change(p,kind)
                    expect(answer).to_be_visible()
                    b=answer.inner_text().strip()
                    answer.scroll_into_view_if_needed()
                    shot("variant")
                    report["response"]=[a,b]
                    assert a and b and a!=b,"answer unchanged"
                    click(p,"insight")
                    expect(answer).to_be_hidden()
                    snap(p,kind,2)
                assert not issues,str(issues)
                report["tests"][str(i)]="ok"
            except Exception as exc:
                report["tests"][str(i)]=(str(exc) or type(exc).__name__)[:460]
            finally:
                if issues: report["errors"].append([i,issues[:2]])
                context.close()
    return report
