"""Supplementary test on disposable databases after both submissions froze."""
from lab import Lab
import json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
lab=Lab('.')
rows=[]
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
        for v in (1,2,3):
            r={'v':v}
            for mode in ('ABORT','FAIL','IGNORE'):
                lab.reset(v)
                query=f"SELECT RAISE({mode},'forced')" if mode!='IGNORE' else 'SELECT RAISE(IGNORE)'
                lab.sql(f"CREATE TRIGGER fail_job AFTER INSERT ON jobs BEGIN {query}; END")
                status,_=lab.post('/api/jobs',{'device':'Laptop'})
                count=len(lab.get(1)['jobs'])
                lab.up(v)
                persisted=len(lab.get(1)['jobs'])
                assert count==persisted
                lab.sql("DROP TRIGGER fail_job")
                assert lab.post('/api/jobs',{'device':'Laptop'},1)[0]==201
                r[mode]={'status':status,'persisted':persisted,'after_retry':len(lab.get()['jobs'])}
            lab.reset(v)
            lab.post('/api/jobs',{'device':'Laptop'})
            p=browser.new_page(viewport={'width':390,'height':844})
            p.goto(lab.urls[0])
            expect(p.get_by_test_id('finish-1')).to_be_visible()
            payload={'id':1}
            if v>=2:payload['key']='peer'
            if v==3:payload['rev']=0
            assert lab.post('/api/finish',payload,1)[0]==200
            p.route('**/api/state',lambda route:route.fulfill(status=503,content_type='application/json',body='{}'))
            with p.expect_response('**/api/state') as response:
                p.get_by_test_id('finish-1').click()
            assert response.value.status==503
            expect(p.get_by_role('alert')).to_be_visible()
            expect(p.get_by_test_id('refresh')).to_be_enabled()
            r['notice']=p.get_by_role('alert').inner_text()
            r['visible_available']=p.get_by_test_id('available').inner_text()
            r['actual_available']=lab.get(1)['available']
            p.unroute('**/api/state')
            p.get_by_test_id('refresh').click()
            expect(p.get_by_test_id('available')).to_have_text('4')
            r['manual_refresh']=True
            p.close()
            rows.append(r)
        browser.close()
finally:lab.close()
print(json.dumps(rows,ensure_ascii=False))
