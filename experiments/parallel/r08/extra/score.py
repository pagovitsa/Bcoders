import json
from pathlib import Path
from statistics import mean

def run(seq,bug=0):
    state='idle'
    stored=set()
    writes=0
    key=0
    commits=0
    for event in seq:
        assert event in 'SLDRFCNK'
        if event=='K':
            state='idle' if bug==3 else state
        elif event=='N':
            if state in ['saved','absent'] or bug==4:
                key+=1
                state='idle'
        elif event in 'RCF':
            if state=='unknown' or bug==8:
                if event=='F':
                    if bug==2:state='absent'
                elif event=='C':
                    if bug==1:state='absent'
                else:
                    state='saved' if key in stored or (bug==6 and stored) else 'absent'
                    if bug==7 and state=='saved':writes+=1
        elif state=='idle' or (bug==5 and state=='unknown'):
            writes+=1
            if event!='D' and key not in stored:
                stored.add(key)
                commits+=1
            state='saved' if event=='S' else 'unknown'
    return [state,writes,commits]

def evaluate():
    records=[]
    for tag in ['amber','sand','lake','mint','slate','peach']:
        entries=json.loads((Path(__file__).parent/(tag+'.json')).read_text())
        assert len(entries)==4 and all(1<=len(x['steps'])<=7 for x in entries)
        found=set()
        false=[]
        for x in entries:
            seq=x['steps']
            if run(seq)!=x['expected']:
                false.append(seq)
                continue
            found.update(k for k in range(1,9) if run(seq,k)!=run(seq))
        records.append(dict(name=tag,group='base' if tag in ['amber','mint','slate'] else 'added',false=false,found=sorted(found)))
    return dict(rows=records,mean={g:mean(len(row['found']) for row in records if row['group']==g) for g in ['base','added']})
if __name__=="__main__":
    print(json.dumps(evaluate(),indent=2))
