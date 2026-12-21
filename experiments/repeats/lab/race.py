"""Hold a real Web Lock while two independent pages queue commits, then release."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
from assemble import CODES,TITLES
from measure import serve,ready,click,get,raw,ACTIONS,ALT,FIRST

ALTERNATE={"mix":{"levels":[7,4,4,3],"muted":[False]*4},"moon":{"path":[0,1]},"front":{"ids":[2]}}


def verify(browser,site,key,kind,reverse):
    context=browser.new_context()
    context.set_default_timeout(3000)
    try:
        with serve(site) as url:
            a,b=context.new_page(),context.new_page()
            for page in [a,b]:
                page.goto(url)
                ready(page)
            # Browser-side barrier. Return when the lock belongs to this task.
            a.evaluate("""k=>new Promise(begin=>{
               navigator.locks.request(k,()=>new Promise(end=>{window.release=end;begin(true)}))
            })""",key)
            one,two=ACTIONS[kind][0],ALT[kind]
            if reverse:one,two=two,one
            click(a,one)
            a.wait_for_function("async k=>(await navigator.locks.query()).pending.filter(l=>l.name===k).length===1",arg=key)
            click(b,two)
            a.wait_for_function("async k=>(await navigator.locks.query()).pending.filter(l=>l.name===k).length===2",arg=key)
            a.evaluate("()=>window.release()")
            final=json.loads(raw(a,key))
            expect(get(b,"notice")).to_be_visible(timeout=1200)
            assert not get(a,"notice").is_visible()
            assert final["doc"]==(ALTERNATE if reverse else FIRST)[kind]
            return {"queued":2,"first":one,"second":two,"saved":final,"warning":"second","ok":True}
    finally:context.close()


if __name__=="__main__":
    root=Path(sys.argv[1])
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for r in sys.argv[2]:
            for code in CODES:
                for kind in TITLES:
                    out=root/"evidence"/r/kind/code/"race.json"
                    cases=[]
                    for reverse in [False,True]:
                        try:cases.append(verify(browser,root/r/code/kind/"out",f"r06-score-{r}-{code}-{kind}",kind,reverse))
                        except Exception as e:cases.append({"ok":False,"error":str(e)[:160]})
                    out.write_text(json.dumps(cases,indent=2)+"\n")
                    print(r,code,kind,[case["ok"] for case in cases],flush=True)
        browser.close()
