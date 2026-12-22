from pathlib import Path
import json
root=Path(__file__).parent
def read(n):
    return json.loads((root/(n+'.json')).read_text())
d=read('results')
order=read('order')
for g in '123':
    import sys
    votes=read(('repeat' if '--repeat' in sys.argv else 'votes')+g)
    blind=read('blind'+g)
    assert votes.keys()==blind.keys()
    for k,bits in votes.items():
        assert len(bits)==3 and set(bits)<=set('01') and sorted(order[k])==sorted('pie')
        assert blind[k]['controls']==[d[k][a]['control'] for a in order[k]]
        for a,b in zip(order[k],bits):
            row=d[k][a]
            row['innovation']=int(b=='1' and row['correct']==32)
for label,ids in [('roles',[str(i) for i in range(1,52)]),('role7',['7','7b','7c','7d']),('total',list(d))]:
    for a in 'pie':
        rows=[d[k][a] for k in ids]
        print(label,a,len(rows),sum(x['correct'] for x in rows),sum(x['unsafe'] for x in rows),
              sum(x['innovation'] for x in rows),[k for k in ids if d[k][a]['correct']!=32])
