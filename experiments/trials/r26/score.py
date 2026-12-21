"""Evaluate the submitted portfolios on fixed output mutations. Python 3."""
import json
from pathlib import Path
from math import ceil

base=Path(__file__).parent
zones={'pages':(1,420,4,48),'fabric':(5,320,8,170)}


def pages(x,y,z):
    h=2*int(z)
    c=y-h
    n=ceil(x/c)
    cap=ceil(x/(n-1))+h if n>1 else None
    tip=cap if cap and cap<=48 else None
    # Main answer first, then one mistake at a time in the recommendation.
    return (n,tip), [x//c,ceil(x/y),x//c+1,ceil(x/(y-1)) if z else n], [
        cap, cap-h if tip else None, x//(n-1)+h if tip else None,
        None if tip==48 else tip, y+1 if tip else None,
        y if n==1 else tip, min(cap,48) if cap else None,
        y+1 if n==1 and y<48 else tip]


def fabric(x,y,z):
    c=y+3*int(z)
    n=10*x//c
    spare=10*x-n*c
    whole=spare//10
    tip=min(x-5,whole)
    return (n,tip), [10*x//y,ceil(10*x/c),max(0,(10*x+3*int(z))//c),max(1,n)], [
        whole,min(x-5,ceil(spare/10)), min(x-5,spare),
        0 if n==0 else tip, max(0,tip-1) if spare%10==0 else tip,
        min(x-5,(10*x-n*y)//10), min(x-5,(spare+5)//10),
        0 if tip==1 else tip]


def measure(kind,paths):
    lo,hi,a,b=zones[kind]
    assert len(paths)==len(set(map(tuple,paths)))==4
    traces=[]
    for x,y,z in paths:
        assert type(x)==type(y)==int and type(z)==bool and lo<=x<=hi and a<=y<=b
        (answer,tip),p,t=(pages if kind=='pages' else fabric)(x,y,z)
        hit=[f'M{i}' for i,v in enumerate(p,1) if v!=answer]
        hit+=[f'T{i}' for i,v in enumerate(t,1) if v!=tip]
        traces.append(dict(input=[x,y,z],expected=[answer,tip],hit=hit))
    ids=sorted({code for trace in traces for code in trace['hit']})
    return dict(total=len(ids),main=sum(s.startswith('M') for s in ids),ids=ids,traces=traces)


def stage(kind):
    pairs={}
    for role in ('general','special'):
        entries=[json.loads((base/'entries'/f'{kind}-{role}{i}.json').read_text()) for i in [1,2]]
        runs=[measure(kind,rows) for rows in entries]
        pairs[role]={'runs':runs,'union':sorted(set(runs[0]['ids']+runs[1]['ids'])),
                     'total':sum(r['total'] for r in runs),'main':sum(r['main'] for r in runs)}
    old,new=pairs.values()
    pairs['pass']=new['total']>old['total'] and new['main']>=old['main']
    return pairs


if __name__=='__main__':
    import sys
    trial=stage('pages')
    result={'pages':trial,'decision':'pilot' if trial['pass'] else 'hold'}
    if '--first' not in sys.argv:
        checks=stage('fabric')
        result.update(fabric=checks,retain=trial['pass'] and checks['pass'])
    print(json.dumps(result,indent=2))
