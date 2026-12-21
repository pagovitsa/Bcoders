import json
from pathlib import Path
base=Path(__file__).parent
read=lambda f:json.loads((base/f).read_text())
neutral="Διάβασε προσεκτικά το περιστατικό και χρησιμοποίησε μόνο το περιεχόμενό του για τις απαντήσεις σου. Γράψε καθαρά και συγκεκριμένα στα ελληνικά, τήρησε τους ζητούμενους περιορισμούς στην έκταση των απαντήσεων και έλεγξε ότι συμπλήρωσες τα απαραίτητα πεδία σύμφωνα με τις παρακάτω οδηγίες."
guide={v['id']:v for v in read("treatments.json")}
cases=read("cases.json")
order=read("order.json")
if __name__=="__main__":
    for tag,config in order.items():
        rows=[]
        for i in config['positions']:
            q=cases[i]
            g=guide[q['id']]['guidance']
            guidance=g if config['added'] else neutral
            sequence=config['sequence']
            rows.append(dict(id=q['id'],role=q['role'],guidance=guidance,situation=q['situation'],claims=[q['claims'][j] for j in sequence]))
        (base/"cards").mkdir(exist_ok=True)
        (base/"cards"/(tag+".json")).write_text(json.dumps(rows,ensure_ascii=False,indent=2)+"\n")
