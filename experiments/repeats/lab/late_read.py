"""Confirm the alternative trigger reported by seat six on the final round."""
from measure import serve,ready,click,get,expect,raw,num
from playwright.sync_api import sync_playwright
from pathlib import Path
import json

def run(browser,mode):
    key=f"r06-{mode}-3-A-mix"
    with serve(Path(mode)/"3/A/mix/index.html") as url:
        p=browser.new_page()
        p.goto(url)
        ready(p)
        p.evaluate("""key=>{
            let once=true;const original=Storage.prototype.getItem;
            Storage.prototype.getItem=function(k){
                if(once && k===key){once=false;throw Error('offline')}
                return original.call(this,k)
            }
        }""",key)
        click(p,"plus-0")
        expect(get(p,"notice")).to_be_visible()
        assert raw(p,key) is None
        click(p,"plus-1")
        num(p,"level-0",8)
        num(p,"level-1",6)
        saved=raw(p,key)
        expect(get(p,"notice")).to_be_visible()
        p.close()
        if mode=="initial":
            assert json.loads(saved)["doc"]["levels"]==[8,6,4,3]
        else:
            assert saved is None
        return dict(mode=mode,notice=True,stored=json.loads(saved) if saved else None)

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        print(json.dumps([run(browser,m) for m in ("initial","score")],indent=2))
        browser.close()
