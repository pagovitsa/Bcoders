from playwright.sync_api import sync_playwright
from pathlib import Path
import a,b,c,json,sys,time
host='http://127.0.0.1:'+sys.argv[1]
folder=Path(sys.argv[2])
folder.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for k in sys.argv[3:]:
        context=browser.new_context(viewport=dict(width=390,height=850))
        page=context.new_page()
        page.set_default_timeout(2200)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)[:160]))
        page.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
        url=host+'/r42/'+k+'/'
        start=time.monotonic()
        page.goto(url+'#home',timeout=8000)
        try:
            page.locator('[data-view="home"]').wait_for()
        except Exception:
            print(k,errors[:5],page.locator('body').inner_text()[:100],flush=True)
            raise
        load=round((time.monotonic()-start)*1000)
        page.screenshot(path=folder/(k+'.jpg'),quality=75,full_page=True)
        tests=dict(a=a,b=b,c=c)[k[-1]].check(page)
        fit=[]
        for width in (320,1280):
            page.set_viewport_size(dict(width=width,height=820))
            for view in ('item','finish','home'):
                page.goto(url+'#'+view)
                page.locator('[data-view="'+view+'"]').wait_for()
                fit.append(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        assert len(tests)==6
        row=dict(tests=tests,fit=fit,errors=errors[:4],load_ms=load)
        print(k,row if errors or not all(tests+fit) else 'pass',flush=True)
        (folder/(k+'.json')).write_text(json.dumps(row))
        context.close()
    browser.close()
