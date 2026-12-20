"""Repeat the same rejected request at 320px and measure where the explanation is."""
from pathlib import Path
import json
import sys
from measure import serve,ready,get,click,slots,sync_playwright,expect


def case(browser,path):
    with serve(path/"live/out") as url:
        p=browser.new_page(viewport={"width":320,"height":680},reduced_motion="reduce")
        p.set_default_timeout(5000)
        ready(p,url)
        click(p,"pick-0")
        rows=[]
        for _ in range(2):
            get(p,"pick-1").evaluate("b=>b.scrollIntoView({block:'center',behavior:'instant'})")
            click(p,"pick-1")
            slots(p,[0])
            feedback=get(p,"conflict")
            expect(feedback).to_be_visible()
            # Allow the next paint for any scroll on mount. This deliberately measures the resting position.
            feedback.evaluate("e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))")
            rect=feedback.bounding_box()
            rows.append(dict(text=feedback.inner_text(),y=rect["y"],height=rect["height"],
                             readable_in_view=rect["y"]>=-1 and rect["y"]+rect["height"]<=681))
        p.close()
        (path.parent/"review"/path.name/"live/feedback.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2))
        print(path.name,[r["readable_in_view"] for r in rows],flush=True)


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for directory in sys.argv[1:]:
            case(browser,Path(directory))
        browser.close()
