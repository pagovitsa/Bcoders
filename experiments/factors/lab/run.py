"""Build each independent static Next export. Record tests for export and companion."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from assemble import assemble,TITLES,CHOICE,ROOT
from measure import measure
import subprocess
import argparse
import os
import time
import json

LAB=ROOT/"lab"


def save(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")


def run(args,browser,product):
    dest=args.dest.resolve()
    code=args.code
    cwd=dest/code/product
    report=dest/"evidence"/product/code
    report.mkdir(parents=True,exist_ok=True)
    key=assemble(code,product,cwd,args.protected)
    if args.deps:
        (cwd/"node_modules").symlink_to(args.deps.resolve(),target_is_directory=True)
    else:
        subprocess.run(["npm","ci"],cwd=cwd,check=True)
    start=time.monotonic()
    proc=subprocess.run(["npm","run","build"],cwd=cwd,capture_output=True,text=True)
    log=proc.stdout+proc.stderr
    (cwd/"build.log").write_text(log)
    save(report/"build.json",dict(build_ok=proc.returncode==0,seconds=round(time.monotonic()-start,2),
        lines=sum(bool(s.strip()) for f in (cwd/"app/studio").iterdir() for s in f.read_text().splitlines()),
        static_bytes=sum(f.stat().st_size for f in (cwd/"out").rglob("*") if f.is_file())))
    if proc.returncode:
        save(report/"report.json",dict(tests={str(i):"build" for i in range(1,11)},errors=[],external=[]))
        print(code,product,log[-1000:],flush=True)
        return
    subprocess.run(["node",str(ROOT.parent/"offices/lab/portable.mjs"),TITLES[product]],cwd=cwd,check=True)
    for name,site in [("report","out"),("companion","index.html")]:
        result=measure(browser,cwd/site,product,report,LAB/"node_modules/axe-core/axe.min.js",key,name=="report")
        save(report/(name+".json"),result)
        failures={k:v[:140] for k,v in result["tests"].items() if v!="ok"}
        print(code,product,name,failures,flush=True)


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("dest",type=Path)
    cli.add_argument("code",choices=CHOICE)
    cli.add_argument("projects",nargs="*",default=list(TITLES))
    cli.add_argument("--deps",type=Path)
    cli.add_argument("--protected",action="store_true",help="Separate post-score recovery run")
    args=cli.parse_args()
    os.environ.update(CI="1",NEXT_TELEMETRY_DISABLED="1",npm_config_audit="false",npm_config_fund="false")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for product in args.projects:
            run(args,browser,product)
        browser.close()
