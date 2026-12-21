"""Non-scoring test of a sequential stale-tab write within one browser profile."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
from assemble import CHOICE,TITLES
from measure import serve,click


def stale(browser,site,code,kind):
    key=f"r05-{code}-{kind}"
    first,second,expected={"cargo":("plus-0","plus-2","qty-2"),
        "cut":("plus-0","minus-2","secs-2"),"grove":("toggle-2","light-2","light-2")}[kind]
    context=browser.new_context()
    with serve(site) as url:
        a,b=context.new_page(),context.new_page()
        for p in (a,b):
            p.goto(url)
            expect(p.locator("main")).to_have_attribute("data-ready","true")
        click(a,first)
        def read():
            return json.loads(a.evaluate("k=>localStorage.getItem(k)",key))
        saved=read()
        click(b,second)
        if kind=="grove": expect(b.get_by_test_id(expected)).to_have_attribute("aria-pressed","true")
        else: expect(b.get_by_test_id(expected)).to_have_attribute("data-value","1" if kind=="cargo" else "7")
        after=read()
        warned=b.get_by_test_id("volatile").is_visible()
        context.close()
    return dict(saved=saved,after=after,protected=after==saved,warning=warned)


if __name__=="__main__":
    root=Path(sys.argv[1])
    target=sys.argv[2]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for code in sys.argv[3:] or CHOICE:
            for kind in TITLES:
                r=stale(browser,root/code/kind/target,code,kind)
                out=root/"evidence"/kind/code
                out.mkdir(parents=True,exist_ok=True)
                (out/"stale.json").write_text(json.dumps(r,indent=2)+"\n")
                print(code,kind,r["protected"],r["warning"],flush=True)
        browser.close()
