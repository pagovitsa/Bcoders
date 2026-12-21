"""Freeze a paired assignment. Production and review share the first five inputs."""
import json
from pathlib import Path
import shutil

ROOT=Path(__file__).resolve().parents[1]
LAB=ROOT/"lab"
TITLES={"mix":"Μίξη","moon":"Σελήνη","front":"Έκδοση"}
CODES="ABCDE"


def read(f):
    return json.loads(Path(f).read_text())


def direction(r,code,p):
    if code in "AC": seat="make"
    else: seat="check"
    if code=="E": feature=read(ROOT/"rounds"/r/"selection.json")[p]
    else: feature="owner" if code in "AB" else "research"
    assert feature in ("owner","research")
    return seat,feature


def document(r,seat,mode):
    text=(ROOT/"rounds"/r/"useDocument.ts").read_text()
    expected=read(LAB/"key.json")[r]
    deltas=read(LAB/"deltas.json")
    reference=(LAB/"reference.ts").read_text()
    baseline=reference
    for name,good,bad in deltas:
        if name in expected:
            assert baseline.count(good)==1
            baseline=baseline.replace(good,bad)
    assert baseline==text
    if mode=="clean":return reference
    if mode=="initial":return text
    decisions=read(ROOT/"rounds"/r/"adjudication.json")[seat]["confirmed"]
    assert set(decisions)<=set(expected)
    for name,good,bad in deltas:
        if name in decisions:
            assert text.count(bad)==1
            text=text.replace(bad,good)
    return text


def assemble(dest,r,code,p,mode):
    folder=ROOT/"rounds"/r
    seat,feature=direction(r,code,p)
    shutil.copytree(ROOT.parent/"offices/base",dest,ignore=shutil.ignore_patterns(
        ".next","out","node_modules","next-env.d.ts","*.tsbuildinfo"))
    layout=dest/"app/layout.tsx"
    layout.write_text(layout.read_text().replace("PROJECT_TITLE",TITLES[p]))
    app=dest/"app/studio"
    app.mkdir()
    shutil.copyfile(folder/p/"Studio.tsx",app/"Studio.tsx")
    shutil.copyfile(ROOT/"common"/(p+".ts"),app/"model.ts")
    shutil.copyfile(folder/feature/(p+".tsx"),app/"Idea.tsx")
    style=(folder/p/"style.css").read_text()
    if seat=="make":
        style+="\n"+(folder/"make"/(p+".css")).read_text()
    (app/"style.css").write_text(style)
    key=f"r06-{mode}-{r}-{code}-{p}"
    (app/"useDocument.ts").write_text(document(r,seat,mode).replace("PRODUCT_KEY",key))
    return key
