import base64,json
from pathlib import Path
from playwright.sync_api import sync_playwright
from checks import check

result={'chars':len(Path('app/page.js').read_text().rstrip('\n')),'perf':list(map(float,Path('perf').read_text().split()))}
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for width in (320,1280):
        page=browser.new_page(viewport=dict(width=width,height=920))
        errors=[]
        page.on('pageerror',lambda e: errors.append(type(e).__name__))
        page.goto('http://127.0.0.1:31941/',wait_until='networkidle')
        page.set_default_timeout(500)
        if width==320:
            result['image']=base64.b64encode(page.screenshot(type='jpeg',quality=74,full_page=True)).decode()
        ui=page.evaluate("""() => [
          document.documentElement.scrollWidth <= innerWidth,
          [...document.querySelectorAll('input,select')].filter(e=>e.labels?.length||e.ariaLabel).length===3,
          !!document.querySelector('output,[aria-live],[role=status]'),
          !!document.querySelector('h1,h2')
        ]""")
        tests=check(page)
        assert len(tests)==8 and all(type(t)==bool for t in tests)
        result[str(width)]=dict(tests=tests,ui=ui,errors=errors)
        page.close()
    browser.close()
print(json.dumps(result))
