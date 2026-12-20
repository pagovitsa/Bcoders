"""Descriptive cross-checks requested by the independent methodology review."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from measure import serve,ready,fits,snapshot,transaction,click,get
import json
import sys


def run(browser,url,kind,width):
    result=dict(width=width,blocked=[],errors=[],completed=False)
    ctx=browser.new_context(viewport={"width":width,"height":920},reduced_motion="reduce",
                            service_workers="block",has_touch=width<500)
    def local(route):
        address=route.request.url
        if address.startswith((url,"data:","blob:")):
            route.continue_()
        else:
            result["blocked"].append("request")
            route.abort()
    ctx.route("**/*",local)
    def deny(ws):
        result["blocked"].append("websocket")
        ws.close()
    ctx.route_web_socket("**/*",deny)
    ctx.on("page",lambda page: page.on("download",lambda _:result["blocked"].append("download")))
    p=ctx.new_page()
    p.set_default_timeout(4500)
    p.on("pageerror",lambda e:result["errors"].append(str(e)[:100]))
    p.on("popup",lambda _:result["blocked"].append("popup"))
    try:
        ready(p,url)
        fits(p)
        start=snapshot(p,kind)
        click(p,"bonus")
        area=get(p,"benefit")
        expect(area).to_be_visible()
        fits(p)
        first=area.inner_text()
        assert snapshot(p,kind)==start,"open modified state"
        transaction(p,kind)
        later=snapshot(p,kind)
        assert later!=start,"no change"
        fits(p)
        result["stays_open"]=area.is_visible()
        if result["stays_open"]:
            after=area.inner_text()
            result["text_changed"]=after!=first
            if width==320:
                result.update(first=first,after=after)
            click(p,"bonus")
            expect(area).to_be_hidden()
        assert snapshot(p,kind)==later,"close modified state"
        fits(p)
        result["completed"]=True
    except Exception as e:
        result["failure"]=str(e)[:200]
    finally:
        ctx.close()
    return result


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for directory in sys.argv[1:]:
            path=Path(directory)
            for project in ("live","tile","flow"):
                with serve(path/project/"out") as url:
                    rows=[run(browser,url,project,w) for w in [320,390,1440]]
                target=path.parent/"review"/path.name/project/"crosscheck.json"
                target.write_text(json.dumps(rows,ensure_ascii=False,indent=2))
                print(path,project,[(r["completed"],r.get("stays_open"),r.get("text_changed"),r["blocked"],r["errors"]) for r in rows],flush=True)
        browser.close()
