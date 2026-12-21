"""Additional challenge after freezing primary scores. No production data. One synthetic storage write failure."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect

def exercise(browser, html, w):
    with browser.new_context(viewport={"width":w,"height":800}, offline=True,service_workers='block') as c:
        c.set_default_timeout(2500)
        url='https://r35.invalid/?site='
        c.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8')
                if r.request.url in [url+'port',url+'park'] else r.abort())
        def check(p,n):
            expect(p.get_by_test_id('stock')).to_have_text(str(n),timeout=2000)
        def open_at(site,n):
            p=c.new_page()
            p.goto(url+site)
            check(p,n)
            return p
        a,b=open_at('port',4),open_at('port',4)
        a.get_by_test_id('take').click()
        check(a,3)
        check(b,3)
        a.evaluate("""() => {
          const real=Storage.prototype.setItem
          Storage.prototype.setItem=function(...args){
            if (this!==window.localStorage) return real.apply(this,args)
            Storage.prototype.setItem=real
            window.writeRefused=true
            throw new DOMException('synthetic quota','QuotaExceededError')
          }
        }""")
        a.get_by_test_id('give').click()
        a.wait_for_function('window.writeRefused===true')
        a.reload()
        check(a,3)
        check(b,3)
        b.get_by_test_id('take').click()
        check(b,2)
        check(a,2)
        undo=a.get_by_test_id("undo")
        enabled=undo.is_visible() and undo.is_enabled()
        if enabled:
            undo.click()
            a.wait_for_function("document.querySelector('[data-testid=stock]').innerText==='3'||document.querySelector('[data-testid=undo]').disabled")
        a.reload()
        a.get_by_test_id('stock').wait_for()
        actual=int(a.get_by_test_id('stock').inner_text())
        check(b,actual)
        open_at('port',actual)
        open_at('park',4)
        return dict(width=w,storageFailure=True,undoEnabled=enabled,observed=actual,expected=2,passed=actual==2)

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    data={}
    for key in ['cedar','olive','pine']:
        page=(Path(sys.argv[1])/key/'index.html').read_bytes()
        data[key]=[exercise(browser,page,w) for w in [320,768,1280]]
    browser.close()
    print(json.dumps(data,indent=2))
