"""Compare static export and hydrated interactions with independently scored Node responses."""
import json
from pathlib import Path
import mimetypes
import zipfile
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

def read(n):
    return json.loads(Path(n+'.json').read_text())

more={r['id']:r['output'] for r in read('transfer')}
expected={r['id']:r['output']+more[r['id']] for r in read('responses')}
assert len(expected)==15 and sum(map(len,expected.values()))==315
url='https://r36.invalid/'
checks=[]
with zipfile.ZipFile('integration.zip') as site, sync_playwright() as pw:
    def serve(route):
        path=urlsplit(route.request.url).path.lstrip('/') or 'index.html'
        if route.request.url.startswith(url) and route.request.method=='GET' and path in site.namelist():
            return route.fulfill(body=site.read(path),content_type=mimetypes.guess_type(path)[0] or 'text/plain')
        route.abort()
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for js in (False,True):
        for width in ((1280,) if not js else (320,768,1280)):
            errors=[]
            with browser.new_context(offline=True,service_workers='block',java_script_enabled=js,
                  viewport=dict(width=width,height=820),has_touch=width<1000) as ctx:
                ctx.route('**/*',serve)
                page=ctx.new_page()
                page.on('pageerror',lambda e: errors.append(str(e)))
                page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
                assert page.goto(url).status==200
                data=page.get_by_test_id('data')
                expect(data).to_have_attribute('data-ran','false')
                assert json.loads(data.text_content())==expected
                if js:
                    button=page.get_by_role('button',name='Εκτέλεση')
                    if width<1000: button.tap()
                    else: button.press('Enter')
                    expect(data).to_have_attribute('data-ran','true')
                    assert json.loads(data.text_content())==expected
                assert not errors,errors
                checks.append(dict(width=width,client=js,moduleCount=15,identical=315))
    browser.close()
print(json.dumps(checks,indent=2))
