from playwright.sync_api import sync_playwright
base='http://127.0.0.1:39185'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for width in (390,1280):
        page=browser.new_page(viewport=dict(width=width,height=850))
        page.set_default_timeout(5000)
        page.goto(base)
        if page.is_visible('#open-office'):
            page.click('#open-office')
        page.click('button[data-page=catalog]')
        page.get_by_text('R42 · Άνοιγμα 45 πρωτοτύπων').click()
        links=page.locator('a[href^="/r42/"]')
        assert links.count()==45
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for n in (0,22,44):
            links.nth(n).click()
            page.locator('[data-view="home"]').wait_for()
            page.get_by_text('← Όλα τα έργα').click()
        print('Live gallery, three projects',width)
        page.close()
    browser.close()
