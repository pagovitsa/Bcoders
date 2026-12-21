"""Evaluate short submitted paths on a live DOM or two independent state machines."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
here=Path(__file__).parent

def debug(steps,bug):
    i=n=p='-'
    for s in steps:
        if s in ('a','b','c'):
            if bug!=1 and not (bug==2 and i==s):
                n='-'
            if bug==3:
                p='-'
            i=s
        elif s=='clean' and i!='-':
            text={'a':' tea ','b':'Tea','c':'lime'}[i]
            n=(text if bug==4 else text.strip()).upper()
            if bug==5 and i=='b':
                n=text
        elif s=='post':
            if n!='-' or bug==6:
                p=n
            if bug==7:
                n='-'
        elif s=='clear':
            i=n='-'
            if bug==8:
                p='-'
        elif s=='revoke' and bug!=9:
            p='-'
    return '|'.join((i,n,p))


def gate(steps,bug):
    # Each record consists of its test state and external approval.
    stack=[(False,False)]
    for s in steps:
        tested,approved=stack[-1]
        if s in ('test','fail'):
            passed=s=='test'
            if not (bug==1 and not passed):
                stack[-1]=passed,(approved if bug==2 or (bug==3 and passed and tested)
                                   or (bug==4 and not tested) else False)
        elif s=='peer' or (s=='self' and bug==5):
            if tested or bug==4:
                stack[-1]=tested,True
        elif s=='veto' and bug!=6:
            stack[-1]=tested,False
        elif s=='edit':
            stack.append(stack[-1] if bug==7 else (False,False))
        elif s=='undo' and len(stack)>1:
            stack.pop()
            if bug==8:
                stack[-1]=False,False
    return 'PASS' if stack[-1]==(True,True) or (bug==9 and stack[-1][0]) else 'HOLD'


UI="""<!doctype html><meta charset="utf-8"><main></main><output></output>
<script>
(()=>{
let k=0, q=[0,0], ok=[false,false]
const bug=BUG
function act(s){
  if(s==='A'||s==='B'){
    let next=Number(s==='B')
    if(bug===1)ok[k]=false
    if(bug===2 && next!==k)q[next]=q[k]
    k=next
  }
  if(s==='add'||s==='sub'){
    let m=Math.max(bug===3?-1:0,Math.min(bug===4?3:2,q[k]+(s==='add'?1:-1)))
    if(m!==q[k] ? bug!==5 : bug===6)ok[k]=false
    q[k]=m
  }
  if(s==='save'&&(q[k]>0||bug===7))ok[bug===8?0:k]=true
  if(s==='reset'){
    q=[0,0];ok=[false,false];if(bug!==9)k=0
  }
  document.querySelector('output').textContent=['AB'[k],...q.map((v,i)=>v+(ok[i]?'+':'-'))].join('|')
}
for(let s of ['A','B','add','sub','save','reset']){
 let b=document.createElement('button');b.textContent=s;b.onclick=()=>act(s);document.querySelector('main').append(b)
}
act('init')
})()
</script>"""


def ui(page,steps,bug):
    page.set_content(UI.replace('BUG',str(bug)))
    for s in steps:
        page.get_by_role('button',name=s,exact=True).click()
    return page.locator('output').inner_text()


actions={'ui':'A B add sub save reset','debug':'a b c clean post clear revoke','gate':'test fail peer self edit undo veto'}
positive={'ui':lambda v:'+' in v,'debug':lambda v:v.split('|')[-1]!='-','gate':lambda v:v=='PASS'}


def measure(kind,paths,page):
    assert len(paths)==4
    outputs=[]
    matches=[]
    for path in paths:
        steps=path['steps']
        assert 1<=len(steps)<=6 and set(steps)<=set(actions[kind].split())
        values=[ui(page,steps,k) if kind=='ui' else {'debug':debug,'gate':gate}[kind](steps,k)
                for k in range(10)]
        outputs.append(values)
        matches.append(values[0]==path['expect'])
    signatures=[''.join(str(int(ok and row[i]!=row[0])) for ok,row in zip(matches,outputs)) for i in range(10)]
    return dict(positive=any(ok and positive[kind](row[0]) for ok,row in zip(matches,outputs)),
                false_alarms=matches.count(False),detected=[i for i in range(1,10) if '1' in signatures[i]],
                distinct=sum(signatures.count(s)==1 for s in signatures[1:]),outputs=outputs)


if __name__=='__main__':
    order=json.loads((here/'order.json').read_text())
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
        page=browser.new_page(offline=True)
        results={key:measure(meta['kind'],json.loads((here/'entries'/f'{key}.json').read_text()),page)
                 for key,meta in order.items()}
        browser.close()
    print(json.dumps(results,indent=2))
