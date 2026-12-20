from playwright.sync_api import sync_playwright,expect
from pathlib import Path
guide = Path(__file__).resolve().parents[1] / "outputs" / "Bcoders.html"
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
    for width in [320,390,768,1024,1440]:
        p=browser.new_page(viewport={"width":width,"height":920},locale="el-GR")
        issues=[]
        p.on("pageerror",lambda e: issues.append(str(e)))
        p.on("console",lambda msg: issues.append(msg.text) if msg.type in ("error","warning") else None)
        p.on("request",lambda r: issues.append(r.url[:80]) if r.url.startswith("http") else None)
        p.goto(guide.as_uri())
        expect(p.get_by_role("heading",level=1)).to_have_count(1)
        expect(p.locator("#count")).to_contain_text("51 από 51")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
        assert p.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].every(a=>document.querySelector(a.hash))")
        if width < 901:
            p.locator('#mobile-nav').select_option('#c08')
            assert p.url.endswith('#c08')
            p.locator('#mobile-nav').select_option('#start')
        expect(p.locator("#outcome")).to_contain_text("5 προβλήματα")
        p.locator("summary").click()
        expect(p.locator("#specimen option")).to_have_count(14)
        expect(p.locator("#method")).to_contain_text("όχι, όχι, όχι")
        p.locator("#specimen").select_option("6")
        expect(p.locator("#method")).to_contain_text("όχι, όχι, ναι")
        assert p.locator('#shot').evaluate("async e=>{await e.decode();return e.naturalWidth>0}")
        p.get_by_label("Πρώτο δείγμα").check()
        expect(p.locator("#outcome")).to_contain_text("δεύτερη δοκιμή")
        expect(p.locator("#specimen option")).to_have_count(20)
        p.get_by_label("Αλλαγή έκδοσης").check()
        expect(p.locator("#outcome")).to_contain_text("Αναβολή")
        expect(p.locator("#examples")).to_be_hidden()
        p.get_by_label("Δοκιμή ορίων").check()
        p.locator('.links a[href="#c10"]').click()
        p.locator("#search").fill('πηγες')
        assert 0 < p.locator("table.role tbody tr:visible").count()<51
        p.locator("#search").fill('XYZnotfound')
        expect(p.locator('#count')).to_contain_text('0 από 51')
        p.locator("#search").fill('Playwright')
        assert p.locator("table.role tbody tr:visible").count()>4
        p.locator("#search").fill('')
        expect(p.locator("table.role tbody tr:visible")).to_have_count(51)
        assert not issues, issues
        print(width, "passed")
        p.close()
    browser.close()
