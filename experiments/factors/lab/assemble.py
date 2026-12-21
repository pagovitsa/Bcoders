"""Build the six portfolios from their shared and treatment-specific sources."""
from pathlib import Path
import shutil

ROOT=Path(__file__).resolve().parents[1]
SEED=ROOT.parent/"offices"/"base"
TITLES={"cargo":"Έρμα · Φόρτωση πλοίου","cut":"Καρέ · Μοντάζ σκηνών","grove":"Ρίζα · Συλλογή φυτών"}
CHOICE={"elm":"gm","ash":"target","yew":"gm","oak":"owner","fir":"rd","bay":"art"}


def feature(code,product):
    return "rd" if code=="bay" and product=="grove" else CHOICE[code]


def assemble(code,product,dest):
    shutil.copytree(SEED,dest,ignore=shutil.ignore_patterns(
        ".next", "out", "node_modules", "next-env.d.ts", "*.tsbuildinfo"))
    layout=dest/"app/layout.tsx"
    layout.write_text(layout.read_text().replace("PROJECT_TITLE",TITLES[product]))
    scope="focus" if code=="ash" else "full"
    app=dest/"app/studio"
    shutil.copytree(ROOT/"ui"/scope/product,app)
    key=f"r05-{code}-{product}"
    (app/"useSaved.ts").write_text((ROOT/"common/useSaved.ts").read_text().replace("ENTRY_KEY",key))
    shutil.copy(ROOT/"common"/(product+".ts"),app/"model.ts")
    shutil.copy(ROOT/"insights"/feature(code,product)/product/"Insight.tsx",app)
    if code!="yew":
        polish=ROOT/"finish"/scope/(product+".css")
        with (app/"style.css").open("a") as out:
            out.write("\n"+polish.read_text()+"\n")
    return key
