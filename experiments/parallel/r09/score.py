import json
from pathlib import Path
from statistics import median
base=Path(__file__).parent
def read(name):return json.loads((base/(name+'.json')).read_text())
def evaluate():
    cards=read('roles')
    assert len(cards)==51
    roles={r["id"]:r["office"] for r in cards}
    assert sorted(roles)==list(range(1,52)) and len(set(roles.values()))==11
    for card in cards:
        assert card['reviewer']!=card['id'] and card['reviewer'] in roles
        assert card['lead'] in roles and card['fallback'] in [None,*roles]
    req=read('needs')
    rules=read('guards')
    results=[]
    for run in range(3):
        assignments=read(f'team{run}')
        assert sorted(x["id"] for x in assignments)==list(range(1,13))
        for q in req:
            norm=lambda ids:set(roles[k] for k in ids)
            asked=next(x['roles'] for x in assignments if x['id']==q['id'])
            forced=[k for flag in q['flags'] for k in rules[flag]]
            for kind,chosen in [('all',list(roles)),('gm',asked),('guarded',asked+forced)]:
                active=norm(chosen)
                need=norm(q['roles'])
                missing=sorted(need-active)
                remaining=sorted(set(q['roles'])-set(chosen))
                results.append(dict(id=q['id'],rep=run,policy=kind,active=len(active),miss=missing,
                    extra=len(active-need),complete=not missing,roleMiss=remaining,roleComplete=not remaining))
    summary={p:{k:sum(x[k] for x in results if x['policy']==p) for k in ['active','complete','extra','roleComplete']} for p in ['all','gm','guarded']}
    return dict(summary=summary,rows=results)
if __name__=="__main__":print(json.dumps(evaluate(),indent=2,ensure_ascii=False))
