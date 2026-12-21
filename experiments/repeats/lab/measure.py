"""Exercise browser contracts anonymously. Only the central runner reads hidden cases."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import json
from threading import Thread
from playwright.sync_api import expect


class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass


@contextmanager
def serve(path):
    if path.is_file():
        yield path.resolve().as_uri()
        return
    with ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(path))) as http:
        Thread(target=http.serve_forever,daemon=True,kwargs={"poll_interval":.03}).start()
        try:yield f"http://127.0.0.1:{http.server_port}/"
        finally:http.shutdown()


def get(p,k):
    return p.get_by_test_id(k)


def click(p,k):
    get(p,k).click()


def num(p,k,n):
    el=get(p,k)
    expect(el).to_have_attribute("data-value",str(n),timeout=1200)
    assert str(n) in el.inner_text(),k


def fits(p):
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"horizontal overflow"


# Static, independently enumerated expected facts for the three product briefs.
ACTIONS={
 "mix":["mute-0","plus-2","plus-2","plus-2","plus-2","plus-2","plus-2"],
 "moon":["cell-4","cell-8","cell-4","cell-8","undo","cell-5"],
 "front":["toggle-3","lead-3","toggle-1","toggle-2","toggle-4"]}
ALT={"mix":"minus-1","moon":"cell-1","front":"toggle-0"}
DEFAULT={
 "mix":{"levels":[7,5,4,3],"muted":[False]*4},
 "moon":{"path":[0]},
 "front":{"ids":[0,2]}}
FIRST={
 "mix":{"levels":[7,5,4,3],"muted":[True,False,False,False]},
 "moon":{"path":[0,4]},
 "front":{"ids":[0,2,3]}}


def state(p,kind,n):
    if kind=="mix":
        num(p,"sum",[19,12,18][n])
        num(p,"level-0",7)
        num(p,"level-2",10 if n==2 else 4)
        expect(get(p,"mute-0")).to_have_attribute("aria-pressed",str(n!=0).lower())
    if kind=="moon":
        num(p,"sum",[0,0,2][n])
        num(p,"energy",[12,11,9][n])
        num(p,"pos",[0,4,4][n])
    if kind=="front":
        num(p,"sum",[8,10,11][n])
        ids=p.locator("[data-story]").evaluate_all("els=>els.map(e=>Number(e.dataset.story))")
        assert ids==[[0,2],[0,2,3],[3,0,4]][n],ids


def action(p,kind,n):
    sequence=ACTIONS[kind]
    if n==1:click(p,sequence[0])
    else:
        for i,k in enumerate(sequence[1:],1):
            invalid=(kind=="moon" and k=="cell-5") or (kind=="front" and k=="toggle-1")
            if not invalid or get(p,k).is_enabled():click(p,k)
            if kind=="moon" and i==1:num(p,"sum",2)
            if kind=="front" and i==2:num(p,"sum",10)
        if kind=="mix" and get(p,"plus-2").is_enabled():click(p,"plus-2")


def ready(p):
    expect(p.locator("main")).to_have_attribute("data-ready","true",timeout=3000)


def settle(p,key):
    # A barrier behind every write on the application lock.
    p.evaluate("k=>navigator.locks.request(k,()=>true)",key)


def raw(p,key):
    settle(p,key)
    return p.evaluate("k=>localStorage.getItem(k)",key)


def set_raw(p,key,value):
    p.evaluate("([k,v])=>localStorage.setItem(k,v)",[key,value])


def probe(p,context,kind,key,url,name):
    initial=json.dumps({"v":1,"doc":FIRST[kind]},separators=(',',':'),ensure_ascii=False)
    first,alt=ACTIONS[kind][0],ALT[kind]
    if name in ("read","corrupt","legacy"):
        text={"read":initial,"legacy":json.dumps(FIRST[kind]),"corrupt":'{"v":1,"doc":{}'}[name]
        set_raw(p,key,text)
        if name=="read":
            p.add_init_script("""const read=Storage.prototype.getItem;
            let block=true;Storage.prototype.getItem=function(k){
              if(block && k===KEY){block=false;throw Error('offline')}
              return read.call(this,k)
            }""".replace("KEY",json.dumps(key)))
        p.reload()
        ready(p)
        if name=="legacy":
            state(p,kind,1)
            click(p,"reset")
            assert json.loads(raw(p,key))=={"v":1,"doc":DEFAULT[kind]},"legacy not migrated"
            return "migrated"
        notice=get(p,"notice").is_visible()
        click(p,alt)
        preserved=raw(p,key)==text
        assert preserved and notice,f"preserved={preserved} notice={notice}"
        return "preserved and notified"
    if name=="conflict":
        b=context.new_page()
        b.goto(url)
        ready(b)
        click(p,first)
        assert json.loads(raw(p,key))["doc"]==FIRST[kind]
        click(b,alt)
        left=raw(b,key)
        expect(get(b,"notice")).to_be_visible(timeout=650)
        assert json.loads(left)==json.loads(initial),"second tab overwrote, or silent"
        return "stale blocked"
    p.evaluate("""([k,post])=>{
      const write=Storage.prototype.setItem;let once=true;window.attempts=0;
      Storage.prototype.setItem=function(name,value){
        if(name===k){
          window.attempts++;
          if(once){
            once=false;if(post) write.call(this,name,value);
            throw Error('interrupted')
          }
        }
        return write.call(this,name,value)
      }
    }""",[key,name=="ack"])
    click(p,first)
    state(p,kind,1)
    result=raw(p,key)
    if name=="quota":expect(get(p,"notice")).to_be_visible(timeout=650)
    notice=get(p,"notice").is_visible()
    if name=="ack":
        assert json.loads(result)==json.loads(initial) and not notice and p.evaluate("attempts")==1,"false failure or duplicate"
        click(p,"reset")
        assert json.loads(raw(p,key))["doc"]==DEFAULT[kind],"did not recover from confirmation loss"
        return "confirmed once"
    click(p,"reset")
    state(p,kind,0)
    assert result is None and raw(p,key) is None and notice and p.evaluate("attempts")==1,"retried after quota or silent"
    return "stopped after failure"

HIDDEN=("read","corrupt","conflict","quota","ack","legacy")
BASIC=("load","action","limit","reload","responsive","idea")


def measure(browser,site,kind,key,out,axe,photos=True,cases=BASIC+HIDDEN):
    report={"tests":{},"errors":[],"external":[]}
    with serve(site) as url:
        for case in cases:
            ctx=browser.new_context(viewport={"width":1280,"height":864},locale="el-GR",reduced_motion="reduce")
            ctx.set_default_timeout(2200)
            p=ctx.new_page()
            def route(r):
                uri=r.request.url
                if uri.startswith(("http:","https:")) and not uri.startswith(url):
                    report["external"].append(uri[:100]);r.abort()
                else:r.continue_()
            ctx.route("**/*",route)
            ctx.on("weberror",lambda e: report["errors"].append(str(e.error)[:130]))
            ctx.on("console",lambda m:report["errors"].append(m.text[:130]) if m.type=="error" else None)
            def shot(name):
                if photos:
                    p.mouse.move(0,0)
                    p.screenshot(animations="disabled",path=str(out/(name+".png")))
            try:
                p.goto(url)
                ready(p)
                if case=="load":
                    state(p,kind,0)
                    expect(p.locator("h1")).to_be_visible()
                    shot("wide")
                    p.set_viewport_size({"width":390,"height":844})
                    shot("phone")
                if case in ("action","limit","reload"):
                    action(p,kind,1)
                    if case=="action":state(p,kind,1)
                    if case=="limit":
                        action(p,kind,2)
                        state(p,kind,2)
                    if case=="reload":
                        assert json.loads(raw(p,key))["doc"]==FIRST[kind]
                        p.reload()
                        ready(p)
                        state(p,kind,1)
                        click(p,"reset")
                        state(p,kind,0)
                        assert json.loads(raw(p,key))["doc"]==DEFAULT[kind]
                if case=="responsive":
                    for w in [1440,390,320]:
                        p.set_viewport_size({"width":w,"height":810})
                        fits(p)
                    click(p,"idea")
                    action(p,kind,1)
                    fits(p)
                    p.add_script_tag(path=str(axe))
                    flags=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'rule',
                      values:['button-name','aria-input-field-name','image-alt','label','link-name']}}))
                      .violations.map(v=>v.id)""")
                    assert not flags,str(flags)
                if case=="idea":
                    click(p,"idea")
                    answer=get(p,"answer")
                    expect(answer).to_be_visible()
                    state(p,kind,0)
                    before=answer.inner_text().strip()
                    answer.scroll_into_view_if_needed()
                    shot("extra")
                    action(p,kind,1)
                    action(p,kind,2)
                    state(p,kind,2)
                    expect(answer).to_be_visible()
                    after=answer.inner_text().strip()
                    answer.scroll_into_view_if_needed()
                    shot("variant")
                    report["response"]=[before,after]
                    assert before and after and before!=after,"no distinct answers"
                    click(p,"idea")
                    expect(answer).to_be_hidden()
                    state(p,kind,2)
                if case in HIDDEN:probe(p,ctx,kind,key,url,case)
                report["tests"][case]="ok"
            except Exception as e:
                report["tests"][case]=(str(e) or type(e).__name__)[:250]
            finally:ctx.close()
    return report
