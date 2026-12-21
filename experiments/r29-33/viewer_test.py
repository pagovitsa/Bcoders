from pathlib import Path
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chromium',chromium_sandbox=True,args=['--mute-audio'])
 c=b.new_context(viewport=dict(width=1480,height=1000),offline=True,service_workers='block',locale='el-GR')
 p=c.new_page()
 p.set_default_timeout(3900)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('request',lambda r: errors.append('network') if r.url.startswith(('http:','https:')) else None)
 p.goto(Path('Bcoders-Lab.html').resolve().as_uri())
 for app in ('harbor','mint'):
  for arm in ('east','lake','reed'):
   for stage in ('first','last'):
    for button in (app,arm,stage):
        p.locator('[value='+button+']').click()
    frame=p.frame_locator('#frame')
    if app=='harbor':
        frame.get_by_test_id('hold').click()
        expect(frame.get_by_test_id('seats0')).to_have_text('2')
        frame.get_by_test_id('undo').click()
        expect(frame.get_by_test_id('seats0')).to_have_text('3')
    else:
        frame.get_by_test_id('water0').click()
        expect(frame.get_by_test_id('pending')).to_have_text('1')
        frame.get_by_test_id('undo').click()
        expect(frame.get_by_test_id('pending')).to_have_text('2')
    assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')
    print(app,arm,stage,'PASS')
 p.locator('[value=harbor]').click()
 p.locator('#reset').click()
 frame.get_by_test_id('hold').wait_for()
 p.screenshot(path='Bcoders-Lab.png')
 p.locator('#phone').click()
 assert p.locator('#frame').bounding_box()['width']==392
 p.set_viewport_size(dict(width=390,height=844))
 assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')
 assert not errors,errors[:3]
 b.close()
