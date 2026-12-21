"""Unscored reproduction of the R2 reports with a syntactically valid future version."""
from measure import serve,ready,click,get,expect,raw,set_raw
from playwright.sync_api import sync_playwright
from pathlib import Path
import json


def reproduce(browser,mode,doc):
    key=f"r06-{mode}-2-A-moon"
    with serve(Path(mode)/"2/A/moon/index.html") as url:
        p=browser.new_page()
        p.goto(url)
        ready(p)
        original=json.dumps({"v":2,"doc":doc})
        set_raw(p,key,original)
        p.reload()
        ready(p)
        expect(get(p,"notice")).to_be_visible()
        saved=raw(p,key)
        click(p,"cell-4")
        assert saved==raw(p,key)
        assert saved==(original if mode=="score" else None)
        p.close()
        return dict(mode=mode,original=json.loads(original),preserved=saved==original)


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        print(json.dumps([reproduce(browser,m,{"path":path}) for path in ([0,1],[0,1,2])
                          for m in ("initial","score")],indent=2))
        browser.close()
