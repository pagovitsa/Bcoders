from assemble import assemble,ROOT,LAB,TITLES,CODES
from measure import measure,HIDDEN,BASIC
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,os,json,time,argparse


def save(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")


def run(browser,args,c,p,builder=assemble):
    dest=args.dest.resolve()
    r=args.round
    mode=args.mode
    cwd=dest/r/c/p
    out=dest/"evidence"/r/p/c
    out.mkdir(parents=True,exist_ok=True)
    key=builder(cwd,r,c,p,mode)
    if args.deps:
        (cwd/"node_modules").symlink_to(args.deps.resolve(),target_is_directory=True)
    else:
        subprocess.run(["npm","ci"],cwd=cwd,check=True)
    def do(cmd):
        proc=subprocess.run(cmd,cwd=cwd,text=True,capture_output=True)
        if proc.returncode:
            print("failed",cwd,(proc.stdout+proc.stderr)[-1350:],flush=True)
            raise RuntimeError(cmd)
    if mode!="initial":
        t=time.monotonic()
        do(["npm","run","build"])
        save(out/"build.json",{"ok":True,"seconds":round(time.monotonic()-t,2),
             "bytes":sum(f.stat().st_size for f in (cwd/"out").rglob("*") if f.is_file())})
    do(["node",str(ROOT.parent/"offices/lab/portable.mjs"),TITLES[p]])
    for tag in (["portable"] if mode=="initial" else ["report","portable"]):
        site=cwd/("out" if tag=="report" else "index.html")
        photos=tag=="report" and mode=="score"
        cases=HIDDEN if mode=="initial" else BASIC+HIDDEN
        result=measure(browser,site,p,key,out,LAB/"node_modules/axe-core/axe.min.js",photos,cases)
        save(out/(tag+".json"),result)
        fail={k:v[:80] for k,v in result["tests"].items() if v!="ok"}
        print(r,c,p,tag,fail,result["errors"][:1],flush=True)


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("dest",type=Path)
    cli.add_argument("round",choices=list("123"))
    cli.add_argument("codes")
    cli.add_argument("--projects",nargs="+",default=list(TITLES))
    cli.add_argument("--deps",type=Path)
    cli.add_argument("--mode",choices=["score","clean","initial"],default="score")
    args=cli.parse_args()
    os.environ.update(CI="1",NEXT_TELEMETRY_DISABLED="1",npm_config_audit="false",npm_config_fund="false")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for c in args.codes:
            assert c in CODES
            for p in args.projects:
                run(browser,args,c,p)
        browser.close()
