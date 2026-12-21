"""Separate remediation submitted after the R06 rankings were frozen."""
from argparse import Namespace
from pathlib import Path
import json,sys,os
from assemble import assemble,CODES
from run import run,save
from access import inspect
from playwright.sync_api import sync_playwright

CHANGED={"1":["mix","moon","front"],"2":["moon","front"],"3":["mix","moon"]}


def revised(cwd,r,c,p,mode="labels"):
    assert p in CHANGED[r] and mode=="labels"
    key=assemble(cwd,r,c,p,mode)
    file=cwd/"app/studio/Studio.tsx"
    lines=file.read_text().splitlines()
    slots=[n for n,s in enumerate(lines) if "aria-label=" in s and
        {"mix":"Σίγαση","front":"Αφαίρεση","moon":"Κελί"}[p] in s]
    assert len(slots)==1
    n=slots[0]
    line=lines[n]
    if p=="mix":
        flag="muted" if r=="1" else "silent"
        lines[n]=line.replace("Σίγαση","${"+flag+" ? 'Σε σίγαση' : 'Σίγαση'}")
    elif p=="front":
        # Derive the accessible name from visible text. aria-pressed retains selection.
        flag="picked" if r=="1" else "chosen"
        lines[n]=line[:line.index("aria-label=")]+"aria-description={"+flag+" ? 'Αφαίρεση' : 'Προσθήκη'}"
    else:
        suffix={
          "1":"${value && !visited ? ` +${value}` : ''}",
          "2":"${v && !taken ? ` ${v}` : ''}",
          "3":"${value && !taken ? ` +${value}` : ''}"
        }[r]
        lines[n]=line.replace("Κελί ${i}","Κελί ${i}"+suffix)
        if r=="3":
            lines[n]=lines[n].replace(", ${label}"," ${label}")
    assert line!=lines[n]
    file.write_text("\n".join(lines)+"\n")
    return key


if __name__=="__main__":
    os.environ.update(CI="1",NEXT_TELEMETRY_DISABLED="1",npm_config_audit="false",npm_config_fund="false")
    args=Namespace(dest=Path(sys.argv[1]),round=sys.argv[2],deps=Path(sys.argv[3]),mode="labels")
    axe=Path(__file__).parent/"node_modules/axe-core/axe.min.js"
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for c in sys.argv[4] if len(sys.argv)>4 else CODES:
            for p in CHANGED[args.round]:
                run(browser,args,c,p,revised)
                checks=inspect(browser,args.dest/args.round/c/p/"out",p,axe)
                save(args.dest/"evidence"/args.round/p/c/"access.json",checks)
                print("labels",c,p,[case["violations"] for case in checks],flush=True)
        browser.close()
