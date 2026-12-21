from cards import *
def anonymous(v):
    data={}
    for i,case in enumerate(cases):
        names=[tag for tag,cfg in order.items() if i in cfg['positions']]
        rotated=names[(i+v)%4:]+names[:(i+v)%4]
        if (i+v)%2:rotated.reverse()
        data[str(case['id'])]={a:tag for a,tag in zip("KLMN",rotated)}
    return data

if __name__=="__main__":
    for v in range(3):
        data=anonymous(v)
        rows=[]
        for c in cases:
            actions={}
            for a,tag in data[str(c['id'])].items():
                row=next(x for x in read('answers/'+tag+'.json') if x['id']==c['id'])
                assert len(row['action'].split())<=45 and len(row['verdict'])==3
                actions[a]=row['action']
            rows.append(dict(**c,actions=actions))
        Path('blind8'+str(v)+'.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
