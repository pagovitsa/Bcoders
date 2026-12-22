from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    p=browser.new_page()
    p.set_content('<p data-testid="result"><strong>Ready</strong></p>')
    result=p.get_by_test_id('result')
    assert result.and_(p.get_by_text('Ready',exact=True)).count()==0
    assert result.is_visible() and result.inner_text().strip()=='Ready'
    assert result.inner_text().strip()!='Invalid'
    print('Nested result regression reproduced and fixed')
    browser.close()
