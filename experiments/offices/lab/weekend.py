"""Compare the network tie with each app's suggested reception shift."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from assemble import CODES
from measure import serve,ready,click,get,metrics


def weekend(p):
    click(p,"venue-0")
    click(p,"range-2")
    click(p,"bonus")
    metrics(p,6,2)
    lines=p.locator("body").inner_text().splitlines()
    hints=("ισοπ","ίδιο","ίδια","ίσες","κοινού","ισόβα","επίσης","αμφότ","ισοβ")
    return dict(saturday=get(p,"day-5").get_attribute("data-value"),
                sunday=get(p,"day-6").get_attribute("data-value"),
                peak=get(p,"peak").inner_text(),
                panel=get(p,"benefit").inner_text(),
                tie=[s for s in lines if any(token in s.lower() for token in hints)])


if __name__=="__main__":
    base=Path(sys.argv[1])
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for code in CODES:
            with serve(base/code/"flow/out") as url:
                p=b.new_page(viewport={"width":390,"height":844},reduced_motion="reduce")
                p.set_default_timeout(6000)
                ready(p,url)
                out=weekend(p)
                print(code,out["peak"],str(out["tie"])[:120],out["panel"][:400].replace("\n"," "))
                dest=base/"review"/code/"flow"/"tie.json"
                dest.write_text(json.dumps(out,ensure_ascii=False,indent=2))
                p.close()
        b.close()
