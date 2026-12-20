from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from json import load

apps=load(open('evaluation.json'))
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chromium", chromium_sandbox=True)
    for width in [320,390,768,1024,1440]:
        context=browser.new_context(viewport={"width":width,"height":920},offline=True)
        page=context.new_page()
        page.set_default_timeout(5000)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("console",lambda m:errors.append(m.text[:180]) if m.type=="error" else None)
        page.goto(Path("Bcoders-R02.html").resolve().as_uri())
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        expect(page.get_by_role("button", name="Αποκάλυψη ομάδων και βαθμολογίας")).to_be_visible()
        assert page.evaluate("[...document.images].every(img=>img.complete && img.naturalWidth>0)")
        if width==1440: page.screenshot(path="hub.png")
        page.get_by_role("button",name="Έκδοση 01").click()
        app=page.frame_locator("#app")
        for i,code in enumerate(apps,1):
            if i>1:
                page.get_by_role("combobox").select_option(str(i))
            expect(app.get_by_test_id("title")).to_have_value("Ηχώ")
            assert page.frames[1].evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            name=f"Κύμα {i}"
            app.get_by_test_id("title").fill(name)
            app.get_by_test_id("title").blur()
            app.get_by_test_id("bonus").click()
            with page.expect_download() as e: app.get_by_test_id("export").click()
            data=e.value.path().read_text()
            assert name in data or (name.split()[0] in data and str(i) in data)
            assert '720 960' in data
        page.get_by_role("button",name="Όλες οι εκδόσεις").click()
        page.get_by_role("button",name="Αποκάλυψη ομάδων και βαθμολογίας").click()
        expect(page.locator("#scores")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        page.get_by_role("button",name="Έκδοση 01").click()
        expect(app.get_by_test_id("title")).to_have_value("Κύμα 1")
        assert not errors,errors
        print(width,"OK")
        context.close()
    browser.close()
