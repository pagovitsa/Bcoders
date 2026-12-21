"""Local ranking. No expected IDs or case answers. Topic and symbol come from first lexical match."""
import re
import hashlib
import json
import unicodedata
from pathlib import Path
import numpy as np

calls=json.loads(Path('calls.json').read_text())
edges={tuple(p) for p in calls['pairs']}
arms='BCDEF'
alphabet=dict(zip('αβγδεζηθικλμνξοπρστυφχψω',['a','v','g','d','e','z','i','th','i','k','l','m','n','x','o','p','r','s','t','y','f','ch','ps','o'],strict=True))
stop=set('the and with how which what from for when into are you can this one that not gia kai poia pos pou ton tin mia ena ston stin sto pote poio oi ta'.split())

def normalize(text):
    decomp=unicodedata.normalize('NFD',text.casefold())
    s=''.join(alphabet.get(c,c) for c in decomp if not unicodedata.combining(c))
    for before,after in [('ou','u'),('ei','i'),('oi','i'),('ai','e'),('y','i'),('w','o'),('ch','x'),('8','th')]:
        s=s.replace(before,after)
    words=[t for t in re.findall('[a-z0-9]+',s) if len(t)>=3 and t not in stop]
    return ' '.join(t[:5] if len(t)>5 else t for t in words)

class Semantic:
    def __init__(self,docs):
        self.vocab={w:i for i,w in enumerate(sorted(set(' '.join(docs).split())))}
        m=np.stack([self.vector(d) for d in docs])
        self.weights=np.log((len(docs)+1)/(1+(m>0).sum(axis=0)))+1
        z=m*self.weights
        z/=np.maximum(1e-10,np.linalg.norm(z,axis=1,keepdims=True))
        self.axes=np.linalg.svd(z,full_matrices=False)[2][:6].T
        self.docs=z@self.axes
        self.docs/=np.maximum(1e-10,np.linalg.norm(self.docs,axis=1,keepdims=True))
    def vector(self,text):
        v=np.zeros(len(self.vocab))
        for word in text.split():
            if word in self.vocab:v[self.vocab[word]]+=1
        return v
    def search(self,text):
        z=(self.vector(text)*self.weights)@self.axes
        return np.maximum(0,(self.docs@z)/max(1e-10,np.linalg.norm(z))).round(9)

cache={}
def rank(arm,project,who,q,rows):
    assert arm in arms
    def sha(r):return hashlib.sha256(r[3].encode()).hexdigest()
    lexical=sorted((r for r in rows if r[4]>0),key=lambda r:(-r[4],sha(r)))
    if not lexical:return dict(route='none',ids=[],size=0)
    first=lexical[0]
    route=arm
    if arm=='F':
        route='B'
        if len(lexical)>1 and len(set(normalize(first[3]).split())&set(q.split()))>=2:
            if first[1]==lexical[1][1]:route='C'
            elif first[2]==lexical[1][2]:route='D'
    if arm=='E':
        scope=tuple((r[0],r[3],r[5]) for r in rows)
        key=project,who
        if key not in cache or cache[key][0]!=scope:
            cache[key]=scope,Semantic([normalize(r[3]) for r in rows])
        semantic=cache[key][1].search(q)
    scored=[]
    for i,r in enumerate(rows):
        score=r[4]/first[4]
        if route in 'CE':score+=int(r[1]==first[1])
        if route in 'DE':
            score+=1 if r[2]==first[2] else .6 if tuple(sorted((first[2],r[2]))) in edges else 0
        if route=='E':score+=float(semantic[i])
        if score>0:scored.append((-score,sha(r),r[0],r[3]))
    chosen=sorted(scored)[:3]
    size=len('\n'.join(r[3] for r in chosen).encode())
    assert size<=1100
    return dict(route=route,ids=[r[2] for r in chosen],size=size)
