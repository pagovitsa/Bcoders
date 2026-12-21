"""Check the numbers in the competing proposals independently of the React code."""
from itertools import product
from fractions import Fraction


def frontier(partial,item):
    min_qty=list(partial)
    min_qty[item]+=1
    choices=[]
    for qty in product(*(range(low,high+1) for low,high in zip(min_qty,[7,5,6,4]))):
        mass=sum(a*b for a,b in zip(qty,[8,18,5,23]))
        if sum(qty)<=10 and mass<=120:
            choices.append((sum(qty),mass))
    return max(choices,default=None)


def displacement(frames,alternative):
    # Compare each internal cut as a fraction of total running time.
    return sum(abs(Fraction(sum(frames[:i]),sum(frames))-Fraction(sum(alternative[:i]),20)) for i in [1,2,3])


def cuts(frames):
    options=[v for v in product(range(2,11),repeat=4) if sum(v)==20]
    cost=min(displacement(frames,v) for v in options)
    return [v for v in options if displacement(frames,v)==cost]


def watering(plants,horizon):
    return {i for i in range(1,horizon+1) if any(i%d==0 for d in plants)}


def verify():
    assert frontier([0,0,0,4],0)==(9,120)
    assert frontier([0,0,0,4],1)==(7,120)
    assert frontier([0,1,0,4],2)==(7,120)
    assert frontier([0,1,0,4],0)==(6,118)
    assert frontier([0,2,0,3],0)[0]==7
    assert frontier([0,2,0,3],2)[0]==8
    assert (5,4,7,4) in cuts([6,4,8,5])
    assert len(watering([9],42)-watering([7],42))==4
    assert not watering([14],42)-watering([7],42)
    assert len(watering([9],28)-watering([7],28))==3
    assert watering([21],42)-watering([14],42)=={21}
    assert watering([7],42)-watering([14],42)=={7,21,35}


if __name__=="__main__":
    verify()
    for partial in ([0,0,0,4],[0,1,0,4],[0,2,0,3]):
        print(partial,[frontier(partial,i) for i in range(4)])
    print(cuts([6,4,8,5]),cuts([6,7,4,5]))
    print([sum(i%d==0 for i in range(1,43)) for d in (5,9,7,14,7,21)])
