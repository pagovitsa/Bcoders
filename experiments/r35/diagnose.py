"""Supplementary repetitions only. Execute the exact frozen fault procedure, keep first errors."""
import json
from pathlib import Path
import sys
import traceback
from playwright.sync_api import sync_playwright

source = Path(__file__).with_name('transfer.py').read_text().split('j.CASES=')[0]
if sys.argv[2:]==['ready']:
    source=source.replace("    if b.is_visible() and b.is_enabled():","    if key!='undo': expect(b).to_be_enabled()\\n    if b.is_visible() and b.is_enabled():".replace('\\n','\n'))
    source=source.replace("    page(c,value='Βήτα')", """    a.evaluate("async()=>{if(navigator.locks){for(let i=0;i<30;i++){const s=await navigator.locks.query(); if(!s.pending.length&&!s.held.length)return; await new Promise(r=>setTimeout(r,10))}throw Error('lock wait')}}")
    check(a,'Βήτα')
    check(b,'Βήτα')
    page(c,value='Βήτα')""")
exec(compile(source,'transfer.py','exec'))
expect.set_options(timeout=1500)
rows=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for i in range(5):
        for width in j.WIDTHS:
            names=['dove','swift','owl']
            for name in names[i%3:]+names[:i%3]:
                html=(Path(sys.argv[1])/name/'index.html').read_bytes()
                with browser.new_context(viewport={'width':width,'height':800},offline=True,has_touch=width<1000,service_workers='block') as ctx:
                    ctx.set_default_timeout(1800)
                    ctx.route('**/*',lambda route:route.fulfill(body=html,content_type='text/html; charset=utf-8')
                        if route.request.resource_type=='document' and route.request.url in j.URLS.values() else route.abort())
                    row=dict(run=i+1,name=name,width=width)
                    try:
                        fault(ctx)
                        row['passed']=True
                    except Exception as exc:
                        row.update(passed=False,error=str(exc)[:155],step=[b.line for b in traceback.extract_tb(exc.__traceback__) if b.filename=='transfer.py'])
                    rows.append(row)
    browser.close()
print(json.dumps(rows,ensure_ascii=False,indent=2))
