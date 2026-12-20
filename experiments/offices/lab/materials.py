"""Unscored regression raised by fern worker 6. Run on two isolated copies of the tile app."""
from pathlib import Path
import json
import sys
from measure import serve,ready,get,click,cells,sync_playwright


def lookup(browser,path):
    with serve(path) as url:
        p=browser.new_page(viewport={"width":1280,"height":920},reduced_motion="reduce")
        p.set_default_timeout(5000)
        ready(p,url)
        click(p,"bonus")
        area=get(p,"benefit")
        qty=area.locator("output")
        before=qty.inner_text()
        area.get_by_role("button",name="Ένα τμήμα περισσότερο").click()
        selected=qty.inner_text()
        click(p,"bonus")
        click(p,"bonus")
        reopened=qty.inner_text()
        def counts():
            return [int(s) for s in area.locator("tbody tr td:first-of-type").all_inner_texts()]
        prior=counts()
        click(p,"cell-0")
        after=counts()
        expected=[10*cells(p).count(i) for i in range(4)]
        p.close()
        return dict(before=before,selected=selected,reopened=reopened,prior=prior,after=after,
                    expected=expected,passed=selected==reopened=="10 τμήματα" and after==expected and prior!=after)


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for directory in sys.argv[1:]:
            print(json.dumps(lookup(browser,Path(directory)),ensure_ascii=False))
        browser.close()
