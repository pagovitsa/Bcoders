from anonymous import source
from offers import root,read,past
from statistics import median,mean
import json,itertools


def table(tag):
    rows=json.loads(read(root/'votes'/(tag+'.json')))
    assert sorted(x['id'] for x in rows)==list(range(10 if tag[0]=='J' else 1,13))
    return {x['id']:x for x in rows}


def assess(points,picks):
    margins=[max(v)-v[i] for v,i in zip(points,picks)]
    return dict(correct=sum(x==0 and v[0]!=v[1] for x,v in zip(margins,points)),
                ties=sum(v[0]==v[1] for v in points),misses=sum(x>0 for x in margins),
                regret=round(mean(margins),4),loss=sum(margins),margins=margins)


def evaluate():
    old=json.loads(read(past/'evidence/results.json'))['rows']
    panels=[table('J'+str(i)) for i in range(3)]
    legacy=[]
    production=[]
    historic=[]
    for r,p in itertools.product('123',['mix','moon','front']):
        d={x['code']:x for x in old if x['round']==r and x['project']==p}
        historic.append(int(d['E']['alias']=='D'))
        legacy.append([d['B'],d['D']])
        production.append([d['A'],d['C']])
    def stats(collection,picks):
        chosen=[v[k] for v,k in zip(collection,picks)]
        return {key:round(mean(x[key] for x in chosen),4) for key in ['quality','innovation','score']}
    points=[[a['score'],b['score']] for a,b in legacy]
    new=[]
    marks=[]
    for idx in [10,11,12]:
        pair=[]
        for side in [0,1]:
            votes=[t[idx]['XY'][side^source(idx,i)]['marks'] for i,t in enumerate(panels)]
            assert all(len(v)==3 and all(m in range(5) for m in v) for v in votes)
            pair.append([median(column) for column in zip(*votes)])
        marks.append(pair)
        new.append([4+sum(row) for row in pair])
    decisions={'historical':dict(E=stats(legacy,historic),F=stats(production,historic),
               old=assess(points,historic),picks=historic)}
    for mode in 'PTD':
        workers=[]
        for rep in range(3):
            t=table(mode+str(rep))
            choice=[source(i,rep)^'XY'.index(t[i]['pick']) for i in range(1,13)]
            workers.append(dict(picks=choice,old=assess(points,choice[:9]),new=assess(new,choice[9:])))
        majority=list(map(median,zip(*(w['picks'] for w in workers))))
        consensus=sum(len(set(v))==1 for v in zip(*(w['picks'] for w in workers)))
        decisions[mode]=dict(E=stats(legacy,majority),F=stats(production,majority),picks=majority,unanimous=consensus,
            old=assess(points,majority[:9]),new=assess(new,majority[9:]),workers=workers,
            withoutProject=[assess([v for i,v in enumerate(points) if i%3!=p],
                [v for i,v in enumerate(majority[:9]) if i%3!=p])['regret'] for p in range(3)])
    return dict(A=stats(production,[0]*9),C=stats(production,[1]*9),methods=decisions,
               historicalPairs=points,newPairs=new,newMedians=marks)
if __name__=="__main__":print(json.dumps(evaluate(),indent=2))
