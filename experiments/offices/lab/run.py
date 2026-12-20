"""One cohort. Build and verify each Next product in a new directory."""
from pathlib import Path
import argparse
import json
import os
import subprocess
import time
import re
from assemble import assemble,CODES,TITLES
from measure import measure,sync_playwright

LAB=Path(__file__).resolve().parent


def run(cli):
    dest=cli.dest.resolve()
    os.environ.update(CI="1",NEXT_TELEMETRY_DISABLED="1",npm_config_audit="false",npm_config_fund="false")
    axe=LAB/"node_modules/axe-core/axe.min.js"
    for project,title in TITLES.items():
        if project not in cli.projects: continue
        cwd=dest/cli.code/project
        assemble(cli.code,project,cwd)
        report=dest/"review"/cli.code/project
        report.mkdir(parents=True,exist_ok=True)
        if cli.deps:
            (cwd/"node_modules").symlink_to(cli.deps.resolve(),target_is_directory=True)
        else:
            subprocess.run(["npm","ci"],cwd=cwd,check=True)
        start=time.monotonic()
        result=subprocess.run(["npm","run","build"],cwd=cwd,capture_output=True,text=True)
        log=result.stdout+result.stderr
        (cwd/"build.log").write_text(log)
        studio=cwd/"app/studio"
        metrics={"build_seconds":round(time.monotonic()-start,2),"build_ok":result.returncode==0,
                 "source_lines":sum(bool(s.strip()) for f in studio.rglob("*") if f.is_file() for s in f.read_text().splitlines()),
                 "static_bytes":sum(f.stat().st_size for f in (cwd/"out").rglob("*") if f.is_file())}
        (report/"build.json").write_text(json.dumps(metrics,indent=2))
        print(project,metrics,flush=True)
        if result.returncode:
            msg=re.sub(r"\x1b\[[0-9;]*m","",log[-1600:]).replace(str(cwd),".")
            print(msg,flush=True)
            data={"tests":{str(k):"build failed" for k in range(1,13)},"external":[],"errors":[]}
            (report/"report.json").write_text(json.dumps(data,indent=2))
            (report/"failure.txt").write_text(msg)
            continue
        with sync_playwright() as pw:
            browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
            measure(browser,cwd/"out",project,report,axe,cli.final,cli.code)
            if cli.final:
                subprocess.run(["node",LAB/"portable.mjs",title],cwd=cwd,check=True)
                measure(browser,cwd/"index.html",project,dest/"companion"/cli.code/project,axe,True,cli.code)
            browser.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("code",choices=CODES)
    parser.add_argument("dest",type=Path)
    parser.add_argument("--deps",type=Path)
    parser.add_argument("--final",action="store_true")
    parser.add_argument("--projects",nargs="+",choices=TITLES,default=list(TITLES))
    run(parser.parse_args())
