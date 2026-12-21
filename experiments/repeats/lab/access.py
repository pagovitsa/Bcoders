"""Additional accessibility signals after the score is frozen. No pass/fail effect."""
import sys,json
from pathlib import Path
from itertools import product
from playwright.sync_api import sync_playwright
from measure import serve,ready,click,action
from assemble import CODES,TITLES
from score import ROUNDS


def inspect(browser,site,p,script):
    context=browser.new_context(viewport={"width":390,"height":844},locale="el-GR",reduced_motion="reduce")
    try:
        page=context.new_page()
        with serve(site) as url:
            page.goto(url)
            ready(page)
            page.add_script_tag(path=str(script))
            result=[]
            for changed in [False,True]:
                if changed:
                    click(page,"idea")
                    action(page,p,1)
                result.append(page.evaluate("""async()=>{
                    const report=await axe.run(document,{runOnly:{type:"tag",
                      values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});
                    return {violations:report.violations.map(v=>({
                        rule:v.id,count:v.nodes.length,examples:v.nodes.slice(0,3).map(n=>({
                        selector:n.target.join(" "),message:n.failureSummary}))})),
                        manual:report.incomplete.map(x=>x.id)}
                }"""))
            return result
    finally:
        context.close()


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        root=Path(sys.argv[1])
        report={}
        for r,p,c in product(ROUNDS,TITLES,CODES):
            results=inspect(browser,root/r/c/p/"out",p,sys.argv[2])
            report["/".join([r,p,c])]=results
        browser.close()
        print(json.dumps(report,indent=2,ensure_ascii=False))
