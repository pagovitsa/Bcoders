from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import json,itertools,sys,threading,functools

def optimum(limit):
    sets=[]
    for n in range(6):
        for ids in itertools.combinations(range(5),n):
            cost=sum([4,3,7,5,2][j] for j in ids)
            if cost<=limit:sets.append((-sum([7,5,11,8,2][j] for j in ids),cost,sum(1<<j for j in ids),list(ids)))
    return min(sets)

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass

def measure(b,url,photo):
    errors=[]
    p=b.new_page(viewport={"width":1200,"height":864},locale='el-GR')
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("request",lambda r:errors.append(r.url) if r.url.startswith("http") and not r.url.startswith(url) else None)
    p.goto(url)
    p.wait_for_function("document.querySelector('input').__reactProps$ || Object.keys(document.querySelector('input')).some(k=>k.startsWith('__reactProps'))")
    get=p.get_by_test_id
    papers={}
    tests=0
    for kind in range(3):
        get('k'+str(kind)).click()
        for option in (0,1):
            get('s'+str(option)).click()
            expect(get('s'+str(option))).to_have_attribute('aria-pressed','true')
            key=str(kind)+str((option+kind)%2)
            records={}
            for budget in range(17):
                p.locator('#budget').fill(str(budget))
                value,cost,_,ids=optimum(budget)
                expect(get('used')).to_have_text(f"{cost}/{budget}",timeout=1200)
                assert int(get('score').inner_text())==-value
                assert p.locator('[data-active=true]').evaluate_all('els=>els.map(e=>Number(e.dataset.i))')==ids
                tip=get('tip').inner_text()
                assert tip.strip() and 'undefined' not in tip and 'NaN' not in tip
                records[str(budget)]=dict(ids=ids,value=-value,used=cost,tip=tip)
                tests+=1
                if budget in [8,10]:
                    for w in [320,390,1200]:
                        p.set_viewport_size(dict(width=w,height=864))
                        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
                    if photo and key=='00' and budget==10:p.screenshot(path='Bcoders-R07.png',full_page=True)
            assert records['8']['tip']!=records['10']['tip']
            papers[key]=records
    assert not errors,errors
    p.context.close()
    print(tests,"verified")
    return papers
if __name__=="__main__":
    root=Path(sys.argv[1])
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        with ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(root/"out"))) as h:
            threading.Thread(target=h.serve_forever,daemon=True).start()
            data=measure(b,f"http://127.0.0.1:{h.server_port}/",True)
            h.shutdown()
        assert data==measure(b,(root/"index.html").resolve().as_uri(),False)
        b.close()
        Path("tested.json").write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
