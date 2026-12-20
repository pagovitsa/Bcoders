"""Identify the server/browser difference in fern's museum chart independently of the GM."""
from pathlib import Path
import sys
import json
from measure import serve,sync_playwright


def compare(browser,root):
    errors=[]
    titles=[]
    with serve(root) as url:
        for enabled in (False,True):
            p=browser.new_page(locale="el-GR",java_script_enabled=enabled)
            p.on("pageerror",lambda e: errors.append(str(e).split(";")[0]))
            p.goto(url,wait_until="networkidle")
            titles.append(p.locator('[data-testid="chart"] g title').all_text_contents())
            p.close()
    return dict(server=titles[0],browser=titles[1],errors=errors,
                equal=titles[0]==titles[1])


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for directory in sys.argv[1:]:
            print(json.dumps(compare(browser,Path(directory)),ensure_ascii=False))
        browser.close()
