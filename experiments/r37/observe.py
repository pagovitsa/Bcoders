"""Exploratory observations only. A changed DOM is not proof of innovation or correctness."""
import json, mimetypes, sys, zipfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

def inspect(browser,site,name):
    origin=f'https://{name}.invalid'
    def serve(route):
        req=route.request
        path=urlsplit(req.url).path[1:]
        if path==name+'/':path+='index.html'
        if req.url.startswith(origin+'/') and (path.startswith('_next/') or path==name+'/index.html') and path in site.NameToInfo:
            return route.fulfill(body=site.read(path),content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
        route.abort()
    with browser.new_context(offline=True,service_workers='block',viewport={'width':1280,'height':820}) as ctx:
        ctx.route('**/*',serve)
        page=ctx.new_page()
        page.set_default_timeout(3000)
        page.goto(origin+'/'+name+'/')
        page.locator('html[data-ready=yes]').wait_for(state='attached')
        candidates=page.locator('button:visible:not([data-testid="alternative"]):not([data-testid="reset"]),summary:visible,input:visible')
        if not candidates.count():return dict(id=name,control='',changed=False)
        control=candidates.first
        label=control.get_attribute('aria-label') or control.inner_text() or control.get_attribute('type')
        def screen():
            return page.locator('body').inner_text(),page.locator('select').evaluate_all('els=>els.map(e=>e.value)')
        before=screen()
        control.click()
        after=screen()
        return dict(id=name,control=label,changed=after!=before,
                    added=[s for s in after[0].splitlines() if s not in before[0].splitlines()][:5])
rows=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for project in sys.argv[1:]:
        with zipfile.ZipFile('builds/'+project+'.zip') as site:
            for r in json.loads(Path('roster.json').read_text()):
                if r['project']==project:
                    rows.append(inspect(browser,site,r['id']))
    browser.close()
print(json.dumps(rows,ensure_ascii=False,indent=1))
