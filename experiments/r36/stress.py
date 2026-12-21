"""Post hoc sensitivity only. Rotate query tags, holding questions and frozen engine fixed."""
import copy
import json
from pathlib import Path
import tempfile
import subprocess as sp
import sys

def load(n):
    return json.loads(Path(n+'.json').read_text())

base=load('source')
truth=load('truth')
original=load('ranking-seed')
arms=['A','B','C','D','E','minusS']
out={}
for tag,keys in [('topic',['topic']),('symbol',['symbol']),('both',['symbol','topic'])]:
    scores={a:dict(wanted=0,hits=0,questions=0,complete=0,changed=0) for a in arms}
    for shift in range(1,6):
        altered=copy.deepcopy(base)
        for project,pack in altered.items():
            for i,q in enumerate(pack['questions'][:6]):
                other=base[project]['questions'][(i+shift)%6]
                for key in keys:q[key]=other[key]
        with tempfile.TemporaryDirectory() as d:
            Path(d,'source.json').write_text(json.dumps(altered))
            Path(d,'calls.json').write_bytes(Path('calls.json').read_bytes())
            sp.run([sys.executable,'-I',str(Path('memory.py').resolve()),sys.argv[1],'restart'],
                    check=True,stdout=sp.DEVNULL,cwd=d)
            ranking=json.loads(Path(d,'ranking-restart.json').read_text())
        for project in base:
            for i in range(6):
                name=project+str(i)
                ref=set(truth[name])
                key=name+'-full'
                assert ranking[key]['B']==original[key]['B']
                for a in arms:
                    got=set(ranking[key][a])
                    r=scores[a]
                    r['questions']+=1
                    r['wanted']+=len(ref)
                    r['hits']+=len(got&ref)
                    r['complete']+=int(ref<=got)
                    r['changed']+=int(got!=set(original[key][a]))
    out[tag]=scores
print(json.dumps(out,indent=2))
