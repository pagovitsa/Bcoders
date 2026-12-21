"""Post-score cross-check of selected numerical claims. No candidate functions imported."""
from itertools import product,combinations
import re
from score import ROUNDS,PAPERS,read,CODES,branch


def text(p,r,c,n):
    return " ".join(read(PAPERS/r/p/c/"report.json")["response"][n].split())


def moon(n):
    path=[[0],[0,4,8,4]][n]
    start=path[-1]
    energy=13-len(path)
    samples={3:4,6:5,8:2,11:6}
    def value(route):return sum(v for cell,v in samples.items() if cell in route)
    def neighbors(x):
        return [i for i in range(12) if i not in (5,7) and abs(i%4-x%4)+abs(i//4-x//4)==1]
    # Enumerate reachable (first step, position, collected sample set) by elapsed time.
    reach={(None,start,frozenset(set(path)&samples.keys()))}
    returns=[]
    for step in range(energy+1):
        returns.extend((step,first,value(bag)) for first,cell,bag in reach if cell==0)
        reach={(first if first is not None else j,j,bag|frozenset([j] if j in samples else []))
               for first,cell,bag in reach for j in neighbors(cell)}
    peak=lambda reserve:max(v for t,_,v in returns if t<=energy-reserve)
    targets={j:max(v for t,f,v in returns if j==f) for j in neighbors(start)}
    for r,c in product(ROUNDS,"BD"):
        body=text("moon",r,c,n)
        routes=re.findall(r"\d+(?:\s*→\s*\d+)+",body)
        if c=="D" and r=="2":
            assert f"Εφεδρεία 0 · Αξία {peak(0)}" in body
            assert f"Εφεδρεία 1–2 · Αξία {peak(2)}" in body
            continue
        assert len(routes)==2
        seen=[]
        for i,s in enumerate(routes):
            route=list(map(int,s.split("→")))
            seen.append(route[1])
            assert route[0]==start and route[-1]==0
            assert all(y in neighbors(x) for x,y in zip(route,route[1:]))
            assert len(route)-1<=energy-(2*i if c=="D" else 0)
            score=value(path+route)
            assert score==(targets[route[1]] if c=="B" else peak(2*i))
            assert str(score-value(path) if c=="D" and r=="1" else score) in body
        if c=="B":assert set(seen)==set(targets)
    print("moon",n,targets,peak(0),peak(2))


def front(n):
    ids=set([[0,2],[3,0,4]][n])
    weight=[5,4,3,2,4]
    sections="ABABC"
    possible=[set(s) for i in range(1,4) for s in combinations(range(5),i)
              if sum(weight[j] for j in s)<=11]
    def rank(s):return len({sections[i] for i in s}),sum(weight[i] for i in s)
    target=max(rank(s) for s in possible if len(ids-s)<=1)
    keep=max(rank(s) for s in possible if ids<=s)
    assert target==(3,11)
    for r,c in product(ROUNDS,"BD"):
        body=text("front",r,c,n)
        assert f"{target[1]}/11" in body
        if n==0:
            assert all(s in body for s in ("Κήποι στις ταράτσες","Άνεμος στο πέλαγος","Μια νύχτα στο ωδείο"))
            if (r,c)!=("1","B"):assert f"{keep[1]}/11" in body
        else:assert "Κράτησε" in body
    print("front",n,keep,target)


def mix(n):
    levels=[[7,5,4,3],[7,5,10,3]][n]
    active=set(range(n,4))
    x=levels[n:]
    options=[y for y in product(range(11),repeat=len(x)) if sum(y)==20]
    def distance(y):return sum(abs(a-b) for a,b in zip(x,y))
    def distort(y):return max(abs(a*20-b*sum(x)) for a,b in zip(x,y))
    def square(y):return sum((a*20-b*sum(x))**2 for a,b in zip(x,y))
    ranked=sorted(set(distort(y) for y in options))
    pct=lambda v:f"{100*v/(20*sum(x)):.2f}".replace(".",",")
    for c in "BD":
        assert pct(ranked[0]) in text("mix","1",c,n)
    assert pct(ranked[1]) in text("mix","1","D",n)
    best=min(options,key=square)
    for i,a,b in zip(sorted(active),x,best):
        if a!=b:assert f"{['Φωνή','Μπάσο','Τύμπανα','Πλήκτρα'][i]} {a} → {b}" in text("mix","2","D",n)
    costs={}
    for i in range(2,5):
        for s in combinations(range(4),i):
            toggles=len(active.symmetric_difference(s))
            delta=abs(sum(levels[j] for j in s)-20)
            costs.setdefault(toggles,[]).append(toggles+delta)
    mute=min(costs[1])-1
    assert f"{mute} πατήματα ±" in text("mix","2","B",n)
    changed=min(min(entries) for k,entries in costs.items() if k>0)
    for cost in (min(costs[0]),changed):
        assert re.search(fr"{cost} πατήμα|{cost} πάτημα",text("mix","3","B",n))
    border=[]
    for cost in sorted({distance(y) for y in options}):
        guarantee=max(20-max(y) for y in options if distance(y)==cost)
        if not border or guarantee>border[-1][0]:
            border.append((guarantee,cost))
            assert f"Τουλάχιστον {guarantee} · {cost} " in text("mix","3","D",n)
    print("mix",n,best,mute,border)


if __name__=="__main__":
    for n in (0,1):
        for p in ("mix","moon","front"):
            for r,c in product(ROUNDS,CODES):
                alias=branch(r,c,p)
                assert text(p,r,c,n)==text(p,r,"B" if alias in "AB" else "D",n)
        moon(n)
        front(n)
        mix(n)
