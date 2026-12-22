from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import json
expected = [f'{domain}-{arm}-v{v}.html' for domain in ('library','repair') for arm in ('direct','team') for v in (1,2)]
with ZipFile('D047.zip') as archive:
    pages = sorted(name for name in archive.namelist() if name.endswith('.html') and name!='index.html')
    if pages!=expected:
        raise ValueError('Expected both versions of each application from both arms')
    for name in pages:
        archive.extract(name,'results')
rows=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for name in pages:
        f=Path('results') / name
        page=browser.new_page(viewport={'width':390,'height':844})
        page.set_default_timeout(2500)
        page.add_init_script("""{
          const read=Storage.prototype.getItem;
          Storage.prototype.getItem=function(k){
            if (k==='repairs' && window.firstRead===undefined) {
              const search=document.querySelector('[data-testid=search]');
              window.firstRead=search?search.disabled:'missing';
            }
            return read.apply(this,arguments);
          };
        }""")
        page.goto(f.resolve().as_uri())
        field=page.get_by_test_id
        field('count').wait_for()
        row={'name':f.stem,'sha256':sha256(f.read_bytes()).hexdigest()}
        if f.name.startswith('repair'):
            page.wait_for_function("window.firstRead!==undefined")
            row['disabled_on_initial_storage_read']=page.evaluate('window.firstRead')
            expect(field('search')).to_be_enabled()
            if 'v2' in f.stem:
                field('technician').select_option(label='Άννα')
                field('status').select_option(label='Σε εξέλιξη')
                expect(field('count')).to_have_text('1')
                expect(field('row-3')).to_be_visible()
                row['example_only_row_3']=True
        else:
            field('member').fill('Νίκος')
            field('reserve').click()
            expect(field('notice')).to_be_visible()
            field('member').fill('Δήμητρα')
            page.wait_for_timeout(150)
            row['old_error_visible']=field('notice').is_visible()
            field('member').evaluate("""el=>{
                el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
                el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',isComposing:true,bubbles:true,cancelable:true}));
            }""")
            page.wait_for_timeout(150)
            row['queue_after_composing_enter']=int(field('count').inner_text())
            page.reload()
            expect(field('count')).to_have_text(str(row['queue_after_composing_enter']))
            row['queue_confirmed_on_reload']=True
            if 'v2' in f.stem:
                page.evaluate('localStorage.clear()')
                page.reload()
                field('member').fill('Νίκος')
                field('cancel').click()
                expect(field('borrower')).to_have_text('Εύα')
                expect(field('count')).to_have_text('1')
                field('return').click()
                expect(field('borrower')).to_have_text('Άννα')
                expect(field('count')).to_have_text('0')
                row['example_after_return']='Άννα'
                row['cancel_empty_enabled']=field('cancel').is_enabled()
                if row['cancel_empty_enabled']:
                    before=page.evaluate("JSON.stringify(localStorage)")
                    field('member').fill('Άννα')
                    field('cancel').click()
                    expect(field('notice')).to_be_visible()
                    expect(field('borrower')).to_have_text('Άννα')
                    assert page.evaluate("JSON.stringify(localStorage)")==before
                    row['no_change_on_empty_cancel']=True
        page.close()
        rows.append(row)
    browser.close()
assert len(rows)==8
print(json.dumps(rows,ensure_ascii=False,indent=2))
