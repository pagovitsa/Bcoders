"""Package the frozen R05 results and the portable editions as a local interactive index."""
from base64 import b64encode
import json
from pathlib import Path
import sys
from score import data,KEY,ROOT

LAB = Path(__file__).resolve().parent
HEADINGS = {
    "cargo": ("Έρμα","Νησιωτική γραμμή","Φόρτωσε τέσσερα κιβώτια κεραμικών. Τι χωράει μετά;"),
    "cut": ("Καρέ","Μοντάζ σκηνών","Άλλαξε σειρά και διάρκεια για να πετύχεις 20 δευτερόλεπτα."),
    "grove": ("Ρίζα","Συλλογή φυτών","Βάλε τον Πόθο στα αγαπημένα. Ποιο άλλο φυτό θα πότιζες μαζί του;"),
}


def encode(path):
    return b64encode(path.read_bytes()).decode()


def build(final,output):
    info=data("results.json")
    info["games"]={}
    for project,codes in KEY.items():
        name,kind,prompt=HEADINGS[project]
        rows=[]
        for label,code in codes.items():
            jury=[data(f"{project}/jury{j}.json")[label] for j in (1,2,3)]
            rows.append(dict(code=code,id=project+label,jury=jury,
                             cover=encode(ROOT/project/code/"wide.png"),
                             body=encode(final/code/project/"index.html")))
        info["games"][project]=dict(name=name,kind=kind,prompt=prompt,list=rows)
    payload=json.dumps(info,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
    output.write_text((LAB/"gallery.html").read_text().replace("__DATA__",payload))


if __name__=="__main__":
    build(Path(sys.argv[1]),Path(sys.argv[2]))
