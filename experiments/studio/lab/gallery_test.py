from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys
from measure import fits,transaction,bonus
from score import KEY


def verify(browser,pagefile,width):
    context=browser.new_context(viewport={"width":width,"height":920},offline=True,reduced_motion="reduce")
    p=context.new_page()
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("console",lambda m:errors.append(m.text[:300]) if m.type=="error" else None)
    p.goto(pagefile.resolve().as_uri())
    p.set_default_timeout(10000)
    fits(p)
    assert p.evaluate("document.images.length===12 && [...document.images].every(x=>x.complete&&x.naturalWidth)")
    if width==1440:
        p.screenshot(path="Bcoders-R03.png",full_page=True)
    for project,labels in KEY.items():
        for label in labels:
            p.locator("#open-"+project+label).click()
            frame=p.frame_locator("#app")
            expect(frame.get_by_test_id("bonus")).to_be_visible()
            assert frame.locator("body").evaluate("e=>e.ownerDocument.documentElement.scrollWidth <= e.ownerDocument.defaultView.innerWidth+1")
            bonus(frame)
            transaction(frame,project)
            p.locator("#back").click()
            expect(p.locator("#gallery")).to_be_visible()
    p.locator("#reveal").click()
    expect(p.locator("#ranking .rank")).to_have_count(4)
    expect(p.locator(".entry")).to_have_count(12)
    for detail in p.locator("details").all():
        detail.locator("summary").click()
        expect(detail.locator("strong")).to_have_count(3)
    fits(p)
    p.locator("#open-shopV").click()
    expect(p.frame_locator("#app").get_by_test_id("count")).to_have_attribute("data-value","1")
    p.locator("#project").select_option("book")
    expect(p.frame_locator("#app").get_by_test_id("reservation")).to_have_count(1)
    p.locator("#project").select_option("art")
    expect(p.frame_locator("#app").get_by_test_id("work-0")).to_be_visible()
    p.locator("#choice").select_option("2")
    expect(p.frame_locator("#app").get_by_test_id("canvas")).to_be_visible()
    p.locator("#back").click()
    assert not errors,errors[:4]
    context.close()
    print(width,"ok",flush=True)


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for width in (1440,390,320,768):
            verify(browser,Path(sys.argv[1]),width)
        browser.close()
