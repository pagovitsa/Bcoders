from pathlib import Path
import json,secrets
root=Path(__file__).parent
def read(n):
    return json.loads((root/(n+'.json')).read_text())
def new(n,d):
    with (root/(n+'.json')).open('x') as f:
        json.dump(d,f,ensure_ascii=False,indent=1)
        f.write('\n')
order={}
for g in '123':
    blind={}
    for k,t in read('tasks'+g).items():
        arms=list('pie')
        secrets.SystemRandom().shuffle(arms)
        order[k]=arms
        blind[k]=dict(task=t['task'],controls=[read('out'+a+g)[k]['control'] for a in arms])
    new('blind'+g,blind)
new('order',order)
