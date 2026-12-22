from playwright.sync_api import sync_playwright
import sys
base='http://127.0.0.1:'+sys.argv[1]+'/r42/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for arm in 'ABCDE':
        ctx=browser.new_context(viewport=dict(width=320,height=850))
        ctx.set_default_timeout(4000)
        page=ctx.new_page()
        def visit(p,k,view):
            p.goto(base+arm+'1'+k+'/#'+view)
            p.locator('[data-view="'+view+'"]').wait_for()
        visit(page,'a','item')
        page.get_by_test_id('mug').press('Enter')
        page.get_by_test_id('status').filter(has_text='Mug').wait_for()
        other=ctx.new_page()
        visit(other,'a','finish')
        visit(page,'a','finish')
        for p in (page,other):
            p.evaluate("setTimeout(()=>document.querySelector('[data-testid=order]').click(),0)")
        for p in (page,other):
            p.get_by_test_id('status').filter(has_text='Ordered Mug').wait_for()
            assert p.get_by_test_id('order').is_disabled()
        visit(page,'c','item')
        field=page.get_by_test_id('edit')
        ctx.set_offline(True)
        title='Σύρος  '+'Α'*80
        field.fill(title)
        ctx.set_offline(False)
        visit(page,'c','finish')
        page.reload()
        assert page.get_by_test_id('headline').text_content()==title
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        visit(page,'b','home')
        assert page.get_by_test_id('status').inner_text().strip()=='No booking'
        ctx.close()
        print(arm,'keyboard, tab convergence, offline edit, recovery and isolation passed')
    browser.close()
