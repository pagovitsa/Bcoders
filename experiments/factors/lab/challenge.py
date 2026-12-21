"""Extra unscored black-box cases, including interrupted writes and invalid saved data."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
from assemble import TITLES,CHOICE
from measure import serve,click,num,act,snap,try_limit,fits


def extra(p,kind):
    if kind=="cargo":
        click(p,"plus-0",7)
        try_limit(p,"plus-0")
        click(p,"plus-2",3)
        try_limit(p,"plus-2")
        num(p,"qty-0",7)
        num(p,"count",10)
        num(p,"weight",71)
        click(p,"reset")
        click(p,"plus-3",3)
        click(p,"plus-1",2)
        num(p,"weight",105)
    if kind=="cut":
        click(p,"plus-2",2)
        try_limit(p,"plus-2")
        try_limit(p,"later-3")
        num(p,"secs-2",10)
        num(p,"total",25)
        click(p,"reset")
        click(p,"minus-2",3)
        num(p,"total",20)
    if kind=="grove":
        click(p,"toggle-3");click(p,"toggle-5");click(p,"toggle-2")
        num(p,"total",36)
        click(p,"light-1");click(p,"remove-3")
        num(p,"total",21)
        click(p,"light-0");click(p,"toggle-3")
        num(p,"total",36)
    click(p,"insight")
    answer=p.get_by_test_id("answer")
    expect(answer).to_be_visible()
    text=answer.inner_text()
    assert text
    fits(p)
    click(p,"reset")
    snap(p,kind,0)
    return text


def run(browser,root,code,kind):
    key=f"r05-{code}-{kind}"
    r={}
    with serve(root/code/kind/"out") as url:
        for case in ("edge","invalid","write"):
            page=browser.new_page(viewport={"width":320,"height":800},locale="el-GR",reduced_motion="reduce")
            page.set_default_timeout(2100)
            try:
                page.goto(url)
                expect(page.locator("main")).to_have_attribute("data-ready","true")
                if case=="edge":
                    r["extra"]=extra(page,kind)
                else:
                    if case=="invalid":
                        page.evaluate("k=>localStorage.setItem(k,'{bad')",key)
                        page.reload()
                        expect(page.get_by_test_id("volatile")).to_be_visible()
                    else:
                        act(page,kind,1)
                        page.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error('space')}}")
                    before=page.evaluate("k=>localStorage.getItem(k)",key)
                    assert before
                    n=1 if case=="invalid" else 2
                    act(page,kind,n)
                    snap(page,kind,n)
                    expect(page.get_by_test_id("volatile")).to_be_visible()
                    assert page.evaluate("k=>localStorage.getItem(k)",key)==before
                r[case]="ok"
            except Exception as e:
                r[case]=(str(e) or type(e).__name__)[:300]
            finally:
                page.close()
    (root/"evidence"/kind/code/"challenge.json").write_text(json.dumps(r,ensure_ascii=False,indent=2)+"\n")
    print(code,kind,{k:v for k,v in r.items() if k!="extra" and v!="ok"},flush=True)


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for code in sys.argv[2:] or CHOICE:
            for project in TITLES:
                run(browser,Path(sys.argv[1]),code,project)
        browser.close()
