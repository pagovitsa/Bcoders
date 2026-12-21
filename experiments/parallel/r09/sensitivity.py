"""Show sensitivity to an independent review without rewriting the preregistered key."""
from score import read
import json
def sensitivity():
    required={x['id']:set(x['roles']) for x in read('needs')}
    proposed={**required,9:{44,47,5},12:{3}}
    flags={x['id']:x['flags'] for x in read('needs')}
    policies=read('guards')
    rows=[]
    for rep in range(3):
        for x in read(f'team{rep}'):
            i=x["id"]
            added={r for flag in flags[i] for r in policies[flag]}
            selected=set(x['roles'])
            manual=selected|added
            rows.append(dict(id=i,rep=rep,proposed=sorted(proposed[i]),gm=sorted(selected),guarded=sorted(manual),
                cost=len(selected),extra=len(manual-selected),
                exact=required[i]<=selected,alternative=proposed[i]<=selected,alternativePlus=proposed[i]<=manual))
    columns=['cost','extra','exact','alternative','alternativePlus']
    return dict(total={k:sum(r[k] for r in rows) for k in columns},rows=rows)
if __name__=="__main__":print(json.dumps(sensitivity(),indent=2))
