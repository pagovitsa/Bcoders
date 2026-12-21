from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    page=browser.new_page(viewport=dict(width=360,height=800),offline=True)
    page.goto((Path(sys.argv[1])/'beech/index.html').resolve().as_uri())
    field=page.get_by_test_id
    field('z').check()
    expect(field('main')).to_have_text('66')
    expect(field('secondary')).to_have_text('21')
    for num in ['2144','238','2142','239','2151']:
        expect(field('extra')).to_contain_text(num)
    page.get_by_role('button',name='Δοκιμή στα 239 cm',exact=False).click()
    expect(field('main')).to_have_text('67')
    expect(field('secondary')).to_have_text('7')
    expect(field('x')).to_have_value('239')
    expect(field('z')).to_be_checked()
    print('beech: 237->239 cm, 66->67 books, 21->7 mm with reserve')
    browser.close()
