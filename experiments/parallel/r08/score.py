from blind import *
import statistics as stats


def evaluate():
    reviews=[read(f'review{v}.json') for v in range(3)]
    result=[]
    for i,case in enumerate(cases):
        k=str(case['id'])
        entries=[]
        for tag,cfg in order.items():
            if i not in cfg['positions']:continue
            correct=''.join(read('key.json')[k][x] for x in cfg['sequence'])
            row=next(x for x in read('answers/'+tag+'.json') if x['id']==case['id'])
            actual=row["verdict"]
            assert len(actual)==3 and set(actual)<=set("TFU")
            grades=[]
            for v,review in enumerate(reviews):
                panel=review[k]
                assert len(panel['marks'])==4 and panel['why']
                pos=list(anonymous(v)[k].values()).index(tag)
                grades.append(panel['marks'][pos])
            assert all(x in [0,1,2] for x in grades)
            entries.append(dict(tag=tag,group='added' if cfg['added'] else 'base',rep=cfg['rep'],
                exact=actual==correct,right=sum(a==b for a,b in zip(actual,correct)),
                missed=sum(a!='T' and b=='T' for a,b in zip(actual,correct)),
                falsePositive=sum(a=='T' and b!='T' for a,b in zip(actual,correct)),
                votes=grades,action=stats.median(grades)))
        groups=[[n for n in entries if n['group']==g] for g in ['base','added']]
        assert all(len(q)==2 for q in groups)
        deltas=[a['action']-b['action'] for a,b in zip(groups[1],groups[0])]
        result.append(dict(id=case['id'],role=case['role'],deltas=deltas,entries=entries))
    summary={}
    for group in ['base','added']:
        members=[n for row in result for n in row['entries'] if n['group']==group]
        summary[group]={k:sum(n[k] for n in members) for k in ['exact','right','missed','falsePositive','action']}
        summary[group]['raw']=sum(sum(n['votes']) for n in members)
    return dict(summary=summary,rows=result)


if __name__=="__main__":print(json.dumps(evaluate(),indent=2,ensure_ascii=False))
