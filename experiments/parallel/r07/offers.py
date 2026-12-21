from pathlib import Path
import json,re
root=Path(__file__).resolve().parent
past=root.parents[1]/"repeats"
def read(f):return f.read_text().strip()
def save(f,t):f.write_text(json.dumps(t,ensure_ascii=False,indent=2)+"\n")
def offers():
    rows=[]
    for r in '123':
        for p in ['mix','moon','front']:
            folder=past/'rounds'/r
            rows.append(dict(id=len(rows)+1,goal=read(past/'brief'/(p+'.md')),pair=[read(folder/p/'proposal.md'),read(folder/'bids'/(p+'.md'))]))
    fresh=[re.findall(r'"([^"]+)"',read(root/(n+'.ts')).split(']')[0]) for n in ('petrol','coral')]
    for j in range(3):
        q=read(root/'brief.md').split('\n\n')
        rows.append(dict(id=10+j,goal=q[1]+' '+q[2]+' Εξέτασε μόνο την περίπτωση '+['Α','Β','Γ'][j]+'. Κόστη 4,3,7,5,2 και αξίες 7,5,11,8,2. Κατηγορίες Α,Β,Β,Γ,Α.',pair=[a[j] for a in fresh]))
    return rows
if __name__=="__main__":save(Path("offers.json"),offers())
