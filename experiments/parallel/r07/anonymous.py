from offers import *
import sys
def source(idx,rep):
    first=int('100011101010'[idx-1])
    if rep==1:return 1-first
    if rep==2:return int('110010010101'[idx-1])
    return first

def pack(runner):
    limits={q['id']:q['limits'] for q in json.loads(read(root/'counters.json'))}
    data=json.loads(read(root/'tested.json'))
    rows=offers()
    for o in rows:
        i=o['id']-1
        if i<9:
            p=['mix','moon','front'][i%3]
            o['outputs']=[json.loads(read(runner/'evidence'/str(i//3+1)/p/c/'report.json'))['response'] for c in 'BD']
        else:
            o['outputs']=[[data[str(i-9)+str(choice)][lim]['tip'] for lim in ['10','8']] for choice in [0,1]]
    for rep in range(3):
        offset=rep*4
        for mode in 'TDPJ':
            out=[]
            for o in rows[offset:]+rows[:offset]:
                i=o['id']
                if mode=='J' and i<10:continue
                q={'id':i,'goal':o['goal']}
                for a,label in enumerate("XY"):
                    pos=(source(i,rep)+a)%2
                    q[label]={}
                    if mode!='J':q[label]['idea']=o['pair'][pos]
                    if mode=='T':q[label]['caution']=limits[i][pos]
                    if mode in 'DJ':q[label]['visible']=o['outputs'][pos]
                out.append(q)
            save(Path('sheets')/(mode+str(rep)+'.json'),out)

if __name__=="__main__":
    Path('sheets').mkdir(exist_ok=True)
    pack(Path(sys.argv[1]))
