"""Reproduce the preregistered score using only recorded evidence."""
import hashlib
import json
from pathlib import Path
from statistics import median,mean

root=Path(__file__).parent
def read(name):
    return json.loads((root/(name+'.json')).read_text())

def score():
    teams=read('teams')
    aliases=read('aliases')
    panel=[read('votes/'+str(j)) for j in range(3)]
    assert len(set(aliases.values()))==12
    assert all(set(juror)==set(aliases.values()) for juror in panel)
    apps=[]
    for team,members in teams.items():
        for code in members:
            alias=aliases[code]
            packet=read('packets/'+code)
            source=(root/'apps'/(code+'.tsx')).read_text()
            info=read('evidence/'+code+'/resources')
            assert len(source)<=14000 and len(source)==info['chars']
            assert hashlib.sha256(source.encode()).hexdigest()==info['sourceSha256']
            runs=list(read('evidence/'+code+'/report').values())
            assert len(runs)==2
            weights={'valid':24,'invalid':12,'reset':4,'access':4,'layout':4}
            machine=mean(sum(r[k]*w for k,w in weights.items()) for r in runs)
            accepted=all(not r['primary_failure'] and not r['stale'] and not r['errors'] for r in runs)
            votes=[j[alias]['scores'] for j in panel]
            assert all(len(s)==4 and all(type(v)==int and 0<=v<=4 for v in s) for s in votes)
            usable,visual,original,value=map(median,zip(*votes))
            quality=machine+4*usable+3*visual
            innovation=3*(original+value) if all(r['dynamic'] for r in runs) else 0
            apps.append(dict(id=code,blind=alias,team=team,kind=packet['task'],
                sha256=info['sourceSha256'],machine=round(machine,4),median=[usable,visual,original,value],
                quality=round(quality,4),innovation=innovation,total=round(quality+innovation,4),
                accepted=accepted,characters=len(source),build=info['build']['elapsedSec'],
                browser=info['browser']['elapsedSec']))
    board={}
    for team in teams:
        rows=[a for a in apps if a['team']==team]
        assert {a['kind'] for a in rows}=={'print','light','ferry'}
        result={key:round(mean(a[key] for a in rows),4) for key in ['machine','quality','innovation','total']}
        result.update({k:round(sum(a[k] for a in rows),4) for k in ['accepted','characters','build','browser']})
        result['without']={a['kind']:round(mean(b['total'] for b in rows if b!=a),4) for a in rows}
        board[team]=result
    return dict(board=board,apps=apps)
if __name__=='__main__':
    print(json.dumps(score(),indent=2))
