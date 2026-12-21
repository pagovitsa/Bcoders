"""Check all embedded applications in an offline context at four viewport widths."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from measure import fits,click,get,state,action,ready
from assemble import TITLES
from score import ROUNDS
import sys


def verify(browser,pagefile,width):
    context=browser.new_context(viewport={"width":width,"height":920},offline=True,reduced_motion="reduce")
    p=context.new_page()
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("console",lambda m:errors.append(m.text[:300]) if m.type=="error" else None)
    p.goto(pagefile.resolve().as_uri())
    p.set_default_timeout(8500)
    fits(p)
    if width==1440: p.screenshot(path="Bcoders-R06.png",full_page=True)
    frame=p.frame_locator("#app")
    for r in ROUNDS:
        p.locator(f'[data-r="{r}"]').click()
        p.wait_for_function("document.images.length===15 && [...document.images].every(x=>x.complete&&x.naturalWidth)")
        for kind in TITLES:
            for n in range(5):
                p.locator(f"#open-{r}{kind}{n}").click()
                ready(frame)
                state(frame,kind,0)
                assert frame.locator("body").evaluate("e=>e.ownerDocument.documentElement.scrollWidth <= e.ownerDocument.defaultView.innerWidth+1")
                click(frame,"idea")
                expect(get(frame,"answer")).to_be_visible()
                click(frame,"idea")
                action(frame,kind,1)
                state(frame,kind,1)
                p.locator("#back").click()
                expect(p.locator("#gallery")).to_be_visible()
        p.locator("#reveal").click()
        expect(p.locator("#ranking .rank")).to_have_count(5)
        expect(p.locator(".entry")).to_have_count(15)
        expect(p.locator(".solution:visible")).to_have_count(15)
        for detail in p.locator("details").all():
            detail.locator("summary").click()
            expect(detail.locator("strong")).to_have_count(3)
            expect(detail.locator("li")).to_have_count(18)
        fits(p)
        p.locator("#reveal").click()
        p.locator(f"#open-{r}mix0").click()
        ready(frame)
        state(frame,"mix",1)
        if width==1440:
            p.locator("#device").select_option("320px")
            assert p.locator("#app").bounding_box()["width"]==320
            p.locator("#device").select_option("100%")
        p.locator("#project").select_option("moon")
        expect(get(frame,"energy")).to_be_visible()
        state(frame,"moon",1)
        old=p.locator("#app").get_attribute("srcdoc")
        p.locator("#choice").select_option("4")
        assert old!=p.locator("#app").get_attribute("srcdoc")
        ready(frame)
        state(frame,"moon",1)
        p.locator("#back").click()
    assert not errors,errors[:2]
    print(width,"45 embedded apps, review details and restoration passed")
    context.close()


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for width in (1440,390,320,768):
            verify(browser,Path(sys.argv[1]),width)
        browser.close()
