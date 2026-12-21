from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
    for width in [320, 390, 1440]:
        page = browser.new_page(viewport={"width": width, "height": 1050}, offline=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(Path("Bcoders-Lab.html").resolve().as_uri())
        def check():
            assert not errors, errors
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            assert not page.locator("main").text_content().count('undefined')
        check()
        for tab in [7, 8, 9, 11, 13]:
            page.locator('[data-view="%s"]' % tab).click()
            assert page.locator("#s%s" % tab).is_visible()
            assert page.locator("section:visible").count() == 1
            check()
            if tab == 7:
                for mode, value in zip(["P","T","historical","D"],["94,89","94,11","95,56","95,22"]):
                    page.select_option("#mode", mode)
                    assert value in page.inner_text("#ratings"), page.inner_text("#ratings")
                    assert page.locator("#examples tr").count() == 4
                if width == 1440:
                    page.screenshot(path="Bcoders-Lab.png", full_page=True)
            elif tab == 8:
                assert page.locator("#skills details").count() == 16
                for d in page.locator("#skills details").all():
                    d.locator("summary").click()
                    assert d.locator("a").get_attribute("href").startswith("https://")
                    check()
            elif tab == 9:
                assert page.locator("#directory details").count() == 51
                assert page.locator("#office option").count() == 12
                page.fill("#q","δεδομενων")
                assert 0 < page.locator("#directory details").count() < 51
                page.fill("#q","")
                page.select_option("#office", index=1)
                page.locator("#directory summary").first.click()
                check()
            elif tab == 13:
                assert "20 / 20" in page.inner_text("#validation")
                for f in page.locator("#fault option").all():
                    page.select_option("#fault", f.get_attribute("value"))
                    assert page.locator("#traces tr").last.inner_text().endswith("Πέρασε")
                    check()
            else:
                assert page.locator("#slots option").count() == 6
                assert "310,84" in page.inner_text("#prices")
                page.select_option("#plan", "remote_month")
                assert "979,66" in page.inner_text("#prices")
                for slot in page.locator("#slots option").all():
                    page.select_option("#slots",slot.get_attribute("value"))
                    for plan in page.locator("#plan option").all():
                        page.select_option("#plan", plan.get_attribute("value"))
                        assert "NaN" not in page.inner_text("#prices")
                check()
        page.close()
        print(width, "OK")
    browser.close()
