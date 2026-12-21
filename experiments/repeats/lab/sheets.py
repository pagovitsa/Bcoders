"""Make anonymous contact sheets without modifying the original screenshots."""
from pathlib import Path
import json
import sys
from base64 import b64encode
from html import escape
from playwright.sync_api import sync_playwright
from score import MAP


def render(p,src,output):
    r=json.loads((src/"report.json").read_text())
    def img(name):
        data=b64encode((src/(name+".png")).read_bytes()).decode()
        return f'<img alt="{name}" src="data:image/png;base64,{data}">'
    a,b=[escape(s) for s in r["response"]]
    p.set_content(f"""<!doctype html><meta charset="utf-8"><style>
    body{{font:16px/1.36 sans-serif;color:#131b21;background:#e6e8ed;margin:16px}}
    div{{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0}}
    div:first-of-type{{grid-template-columns:965px 305px}}
    img{{width:100%;display:block}}p{{margin:0;background:white;white-space:pre-line;padding:14px}}
    </style>
    <div>{img("wide")}{img("phone")}</div>
    <div>{img("extra")}{img("variant")}</div>
    <div><p>{a}</p><p>{b}</p></div>""",wait_until="load")
    assert p.evaluate("[...document.images].every(i=>i.complete && i.naturalWidth)")
    p.screenshot(path=str(output),full_page=True)


if __name__=="__main__":
    root=Path(sys.argv[1])
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        page=browser.new_page(viewport={"width":1314,"height":920},offline=True)
        r=sys.argv[2]
        for project in sys.argv[3:] or MAP:
            folder=root/"blind"/r/project
            folder.mkdir(exist_ok=True,parents=True)
            for label,code in zip("KLMN",MAP[project][int(r)-1]):
                render(page,root/"evidence"/r/project/code,folder/(label+".png"))
        browser.close()
