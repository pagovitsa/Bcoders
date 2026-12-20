"""An unscored regression inspired by the independent Lumen reviewer."""
from pathlib import Path
import json
import sys
from measure import serve,click,expect,get,row,total,sync_playwright


def probe(browser,site,project):
    with serve(site) as url:
        p=browser.new_page()
        p.goto(url,wait_until="networkidle")
        if project=="shop":
            click(p,"add-0")
            total(p,1,9450)
        else:
            click(p,"size-2")
            click(p,"reserve")
            row(p,0,0,2,4900)
        p.wait_for_function("() => localStorage.length===1")
        read="()=>localStorage.getItem(localStorage.key(0))"
        original=p.evaluate(read)
        p.add_init_script("""(()=>{
          const read=Storage.prototype.getItem;
          window.missed=false;
          Storage.prototype.getItem=function(key){
            if (this===localStorage && !window.missed) {
              window.missed=true;
              throw new Error("Synthetic read failure");
            }
            return read.call(this,key);
          };
        })()""")
        p.reload(wait_until="networkidle")
        assert p.evaluate("window.missed"),"test did not inject fault"
        if project=="shop":
            click(p,"add-2")
            expect(get(p,"qty-2-0")).to_have_attribute("data-value","1")
        else:
            click(p,"slot-3")
            click(p,"reserve")
            expect(get(p,"reservation").last).to_have_attribute("data-slot","3")
        p.wait_for_timeout(450)
        saved=p.evaluate(read)
        p.close()
        return dict(read_failed_once=True,new_action_available=True,
                    persisted_prior_state_unchanged=original==saved,original=original,after=saved)


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for directory in sys.argv[1:]:
            path=Path(directory)
            for project in ("shop","book"):
                result=probe(browser,path/project/"out",project)
                dest=path.parent/"review"/path.name/project/"read_fault.json"
                dest.write_text(json.dumps(result,indent=2,ensure_ascii=False))
                print(path,project,result,flush=True)
        browser.close()
