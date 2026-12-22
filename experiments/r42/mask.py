from playwright.sync_api import sync_playwright
from pathlib import Path
import json,secrets
root=Path(__file__).parent
dest=root/'masked'
dest.mkdir()
order={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for c in 'abc':
        ids=[a+r+c for a in 'ABCDE' for r in '123']
        secrets.SystemRandom().shuffle(ids)
        packet={}
        for n,k in enumerate(ids,1):
            alias=c+str(n)
            order[alias]=k
            page=browser.new_page(viewport=dict(width=390,height=850))
            page.goto('http://127.0.0.1:39185/r42/'+k+'/#home')
            page.locator('[data-view="home"]').wait_for()
            page.locator('body > header small').evaluate("el=>el.textContent='DEMO'")
            assert k not in page.locator('body').inner_text()
            page.screenshot(path=dest/(alias+'.jpg'),quality=75,full_page=True)
            packet[alias]=(root/f'{k}.js').read_text()
            page.close()
        (dest/f'blind-{c}.json').write_text(json.dumps(packet,ensure_ascii=False,indent=1)+'\n')
    browser.close()
(dest/'order.json').write_text(json.dumps(order,indent=1)+'\n')
