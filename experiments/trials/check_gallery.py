"""Cross-check all score filters, open every compiled tool, exercise both frames."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

study=json.loads((Path(__file__).parent/'r20/results.json').read_text())
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for width in [1440,390,320]:
        errors=[]
        page=browser.new_page(viewport=dict(width=width,height=1000),offline=True,locale='el-GR')
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        page.goto(Path('Bcoders-R20-R26.html').resolve().as_uri())
        page.set_default_timeout(3500)
        def check():
            assert not errors,errors[:2]
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            assert 'undefined' not in page.locator('main').text_content()
        def verify(rows):
            check()
            vals=[float(s.replace(',','.')) for s in page.locator('.bar strong').all_text_contents()]
            assert len(vals)==5 and all(abs(v-r['total'])<=.005001 for v,r in zip(vals,rows))
        verify(study['ranking'])
        if width==1440:
            page.screenshot(path='Bcoders-R20-R26.png',full_page=True)
        for option,rows in study['alternative'].items():
            page.locator('#weight').fill(option)
            verify(rows)
        page.click('#reset')
        for field,items,values in [('judge','omit_judge',['1','2','3']),
                                   ('omit','omit_task',['shelf','kiln','choir']),
                                   ('repeat','rounds',['1','2'])]:
            for value,rows in zip(values,study[items],strict=True):
                page.select_option('#'+field,value)
                verify(rows)
            page.click('#reset')
        page.click("nav [data-go=apps]")
        def inspect(index,row):
            frame=page.frame_locator('iframe').nth(index)
            default={'shelf':'237','kiln':'73','choir':'37'}[row['kind']]
            expect(frame.get_by_test_id('x')).to_have_value(default)
            expect(frame.get_by_test_id('main')).to_be_visible()
            frame.get_by_test_id('x').fill('')
            expect(frame.get_by_test_id('error')).to_be_visible()
            frame.get_by_test_id('reset').click()
            expect(frame.get_by_test_id('x')).to_have_value(default)
            assert row['mask'] in page.locator('#stage article').nth(index).text_content()
            assert page.locator('#stage article').nth(index).locator('blockquote').count()==3
            check()
        for row in study['rows']:
            page.select_option('#kind',row['kind'])
            page.select_option('#round',str(row['round']))
            page.select_option('#left',row['team'])
            inspect(0,row)
        page.select_option('#mode','narrow')
        page.select_option('#right',row['team'])
        inspect(1,row)
        page.select_option('#mode','single')
        check()
        page.click("nav [data-go=lab]")
        for i in range(6):
            page.click(f'[data-id="{i}"]')
            assert page.locator('#findings table tr').count()>=2
            check()
        page.close()
        print('Viewer',width,'OK')
    browser.close()
