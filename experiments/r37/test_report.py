from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for width in [320,1280]:
        page=browser.new_page(viewport=dict(width=width,height=1000),offline=True)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(Path('R37.html').resolve().as_uri())
        assert page.locator('#summary tr').count()==5
        assert page.locator('#project option').count()==10
        assert page.locator('#tabs button').count()==5
        for n in range(1,11):
            page.locator('#project').select_option(f'{n:02}')
            for a in 'BCDEF':
                page.locator('[data-arm='+a+']').click()
                assert page.locator('[aria-pressed=true]').count()==1
                assert '27' in page.locator('#quality').inner_text()
                if page.locator('#shot').is_visible():
                    page.locator('#shot').evaluate('el=>el.decode()')
                    assert page.locator('#shot').evaluate('el=>el.naturalWidth===1280')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
        print('report',width,'validated')
        page.close()
    browser.close()
