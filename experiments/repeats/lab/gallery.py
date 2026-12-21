"""Offline inspection with 45 independent storage keys and all 27 reviews."""
from base64 import b64encode
from pathlib import Path
import sys,json
from score import ROOT,PAPERS,ROUNDS,CODES,read
from assemble import TITLES,LAB

LABELS={
    "mix":("Κονσόλα ήχου","Σίγασε τη φωνή. Πώς μπορείς να πλησιάσεις το 20;"),
    "moon":("Χάρτης αποστολής","Πέρασε από το 4 στο 8. Πόσα δείγματα χωρούν πριν επιστρέψεις;"),
    "front":("Πρωτοσέλιδο","Διάλεξε τρεις ενότητες χωρίς να ξεπεράσεις τις 11 μονάδες.")}
ORDER=["DEBCA","CABED","BECAD","ACDBE","ECDAB","BAEDC","DBCAE","CDEAB","AEBDC"]


def encode(path):
    return b64encode(path.read_bytes()).decode()


def build(src,output):
    data=read(PAPERS/"results.json")
    results={(v["round"],v["project"],v["code"]):v for v in data.pop("rows")}
    games={}
    for i,(p,title) in enumerate(TITLES.items()):
        kind,prompt=LABELS[p]
        game=dict(name=title,kind=kind,prompt=prompt)
        for j,r in enumerate(ROUNDS):
            panels=[read(PAPERS/r/p/f"jury{k}.json") for k in (1,2,3)]
            entries=[]
            order=ORDER[3*j+i]
            assert sorted(order)==list(CODES)
            for n,code in enumerate(order):
                v=results[r,p,code]
                jury=[g[v["label"]] for g in panels]
                entries.append(dict(code=code,id=r+p+str(n),jury=jury,result=v,
                     cover=encode(PAPERS/r/p/code/"wide.png"),body=encode(src/r/code/p/"index.html")))
            game[r]=entries
        games[p]=game
    data["games"]=games
    content=json.dumps(data,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
    output.write_text((LAB/"gallery.html").read_text().replace("__DATA__",content))


if __name__=="__main__":
    build(Path(sys.argv[1]),Path(sys.argv[2]))
