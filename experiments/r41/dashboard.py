import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for width in [390,1280]:
        p=browser.new_page(viewport=dict(width=width,height=820))
        p.set_default_timeout(5000)
        if len(sys.argv)==2:
            p.route('**/office/office.js',lambda r:r.fulfill(path=sys.argv[1],content_type='application/javascript'))
        p.goto('http://127.0.0.1:39185/')
        if p.is_visible('#open-office'):
            p.click('#open-office')
        p.click('button[data-page=catalog]')
        p.get_by_text('R41 · 36 εφαρμογές').click()
        for row in ['Α · Βάση · 7/9 και 8/9','Β · Εσωτερικές οδηγίες · 8/9 και 5/9','Γ · Εξωτερικές μέθοδοι · 8/9 και 0/9','Δ · Δυναμική επιλογή · 8/9 και 0/9']:
            p.get_by_text(row,exact=True).wait_for()
        print('R41 verified',width)
        p.close()
    browser.close()
