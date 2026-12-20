"""Package the frozen R03 results and the portable editions as a local interactive index."""
from base64 import b64encode
import json
from pathlib import Path
import sys
from score import data,KEY,ROOT

LAB = Path(__file__).resolve().parent
HEADINGS = {
    "shop": ("Νήμα", "Κατάστημα φωτιστικών", "Δοκίμασε φινιρίσματα και συνδύασε φωτιστικά στο καλάθι."),
    "book": ("Ίχνος", "Κρατήσεις εργαστηρίων", "Κλείσε θέσεις για μια παρέα και άλλαξε το πρόγραμμα."),
    "art": ("Περίγειο", "Ψηφιακή έκθεση", "Περιηγήσου στα έργα και πείραξε την κίνηση και το βάθος."),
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
    repaired=all(
        (final/code/project/"app/studio/model.ts").read_text()
        == (ROOT.parent/"repairs"/code/project/"model.ts").read_text()
        for code in ("pine","terra") for project in ("shop","book")
    )
    note="Στη συλλογή ενσωματώθηκαν και οι ελεγμένες διορθώσεις αποθήκευσης για τα καταστήματα και τις κρατήσεις των Α και Β." if repaired else "Η συλλογή αυτή δεν περιλαμβάνει το πλήρες σύνολο των τεσσάρων διορθώσεων αποθήκευσης."
    output.write_text((LAB/"gallery.html").read_text().replace("__EDITION__",note).replace("__DATA__",payload))


if __name__=="__main__":
    build(Path(sys.argv[1]),Path(sys.argv[2]))
