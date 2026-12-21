from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
import json

def check(browser,path):
    page=browser.new_page(offline=True)
    page.goto(path.resolve().as_uri())
    f=page.get_by_test_id
    def output():
        return [f("z").is_checked(), f("main").text_content(),f("secondary").text_content()]
    state=[output()]
    f("z").press("Space")
    state.append(output())
    f("reset").press("Enter")
    state.append(output())
    f("z").press("Space")
    state.append(output())
    page.close()
    return state

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    data={}
    for label,name in zip(('submitted','corrected'), sys.argv[1:],strict=True):
        data[label]=check(browser,Path(name)/'index.html')
    off,on=[False,'5','2'],[True,'6','1']
    assert data['submitted']==[off,on,off,[True,'5','2']]
    assert data['corrected']==[off,on,off,on]
    print(json.dumps(data,indent=2))
    browser.close()
