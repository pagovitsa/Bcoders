"""Exercise the local diagram in Chromium and capture the main view without role details."""
from playwright.sync_api import sync_playwright
from pathlib import Path

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for width in (320,768,1280):
        page=browser.new_page(viewport=dict(width=width,height=1000),offline=True)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(Path('Bcoders.html').resolve().as_uri())
        assert page.locator('details:visible').count()==51
        assert page.locator('#filter1 option').count()==12
        if width==1280:
            page.locator('#people').evaluate('el=>el.hidden=true')
            page.screenshot(path='Bcoders.png',full_page=True)
            page.locator('#people').evaluate('el=>el.hidden=false')
        page.locator('#search').fill('ελεγχος ροων')
        assert page.locator('details:visible').count()==1
        page.locator('details:visible summary').click()
        assert 'playwright-best-practices' in page.locator('details:visible dl').inner_text()
        page.locator('#search').fill('')
        for label,n in [('Πυρήνας',16),('Συμβουλευτικό',22),('Κατάλογος',13)]:
            page.locator('#filter3').select_option(label)
            assert page.locator('details:visible').count()==n
        page.locator('#filter3').select_option('')
        page.locator('#filter1').select_option('Διοίκηση')
        assert page.locator('details:visible').count()==6
        page.locator('#filter1').select_option('')
        page.locator('details').evaluate_all('els=>els.forEach(el=>el.open=true)')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
        assert not errors,errors
        print(width,'verified')
        page.close()
    browser.close()
