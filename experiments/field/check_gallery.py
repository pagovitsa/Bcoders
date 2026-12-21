"""Check the self-contained file with network disabled and a sandboxed browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for width in [1440,390,320]:
        p=browser.new_page(viewport=dict(width=width,height=1000),offline=True,locale='el-GR')
        errors=[]
        p.on('pageerror',lambda error:errors.append(str(error)))
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.goto(Path('Bcoders-R14-R19.html').resolve().as_uri())
        def check():
            assert not errors,errors[:2]
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
            assert 'undefined' not in p.locator('main').text_content()
        check()
        if width==1440:
            p.screenshot(path='Bcoders-R14-R19.png',full_page=True)
        for w in [0,65,85,100]:
            p.locator('#weight').fill(str(w))
            for k in ['print','light','ferry','']:
                p.select_option('#omit',k)
                assert p.locator('#bars .bar').count()==4
                check()
        p.click('#reset')
        assert '95,00' in p.inner_text('#bars')
        p.click('#open')
        frame=p.frame_locator('#preview')
        for kind,initial in [('print','14'),('light','1050'),('ferry','37')]:
            p.click(f'[data-kind="{kind}"]')
            for team in ['leaf','river','north','dune']:
                p.click(f'[data-team="{team}"]')
                expect(frame.get_by_test_id('x')).to_have_value(initial)
                expect(frame.get_by_test_id('main')).to_be_visible()
                frame.get_by_test_id('x').fill('')
                expect(frame.get_by_test_id('error')).to_be_visible()
                frame.get_by_test_id('reset').click()
                expect(frame.get_by_test_id('x')).to_have_value(initial)
                assert p.locator('#judges blockquote').count()==3
                check()
        p.click('#mobile')
        expect(frame.get_by_test_id('main')).to_be_visible()
        p.click('[data-page="lab"]')
        for sel in ['#failure','#scene']:
            for opt in p.locator(sel+' option').all():
                p.select_option(sel,opt.get_attribute('value'))
                check()
        p.close()
        print('Viewer',width,'OK')
    browser.close()
