"""R15. Fixed faulty implementations. An incorrect oracle cannot kill a fault."""
import json
from pathlib import Path
from collections import defaultdict
from playwright.sync_api import sync_playwright

root = Path(__file__).parent
web = """<html lang="el"><meta charset="utf-8"><title>Τραπέζι</title>
<div id="items"></div><button id="R">Καθαρισμός</button>
<button id="G">Επιλογή</button><button id="F">Όλα</button><output></output>
<script>
const frames=[...'ABC']
const paint=()=>{
 const visible=frames.filter(x=>!filter||picked.includes(x));
 items.replaceChildren();
 for(const x of visible){
   const b=document.createElement('button');b.textContent=x;b.id=x;
   b.onclick=()=>press(x);items.append(b)
 }
 document.querySelector('output').value=visible.length+'/'+picked.length
}
let picked=[],filter=false,bug=0;
function press(x){
 if(x==='F'){if(bug!==1)filter=false}
 else if(x==='G'){filter=bug===2?!filter:true}
 else if(x==='R'){if(bug===3)filter=false;if(bug!==4||!filter)picked=[]}
 else if(picked.includes(x)){
   if(bug!==5||!filter)picked=picked.filter(v=>v!==x)
 }else if(picked.length<2||bug===6)picked.push(x)
 else if(bug===7)picked.shift(),picked.push(x)
 paint()
}
for(const x of 'RGF')document.getElementById(x).onclick=()=>press(x);
function test(path,mutation){
 picked=[];filter=false;bug=mutation;paint();
 for(const x of path)document.getElementById(x)?.click();
 return document.querySelector('output').value;
}
paint()
</script></html>"""


def debug(path, bug):
    live, count, has = True, 0, False
    for ch in path:
        if ch == "N":
            live, has = bug != 1 or live, bug == 2 and has
            if bug == 3:
                count = 0
        elif ch == "E":
            live = False
        elif ch == "P" and bug == 4:
            count += 1
        elif ch in "WL" and (live or bug == 5) and (not has or bug == 6):
            if ch == "L" and bug == 7:
                continue
            count += 1
            has = True
    return str(count)


def gate(path, bug):
    build = tested = signed = False
    for ch in path:
        if ch == 'C' and bug != 1:
            build = tested = signed = False
        if ch == 'B':
            build = True
            if bug != 2:
                tested = signed = False
        if ch == 'T' and build:
            tested = True
            if bug != 3:
                signed = False
        if ch == 'X' and bug != 4:
            tested = signed = False
        if ch == 'V' and (tested or bug == 5):
            signed = True
        if ch == 'S' and bug == 6 and tested:
            signed = True
    return 'go' if build and (tested or bug == 5) and signed and bug != 7 else 'hold'


def evaluate(role, entries, run):
    alphabet = {'web':'ABCGRF','debug':'WLENPQ','gate':'BTVSXC'}[role]
    assert len(entries)==4
    evidence, seen = [], defaultdict(list)
    for path, expected in entries:
        assert 1 <= len(path) <= 6 and set(path) <= set(alphabet)
        outputs = [run(path,i) for i in range(8)]
        valid = outputs[0] == expected
        evidence.append(dict(path=path, expected=expected, outputs=outputs, valid=valid))
    for fault in range(8):
        signature=tuple(entry['outputs'][fault] for entry in evidence if entry['valid'])
        seen[signature].append(fault)
    missed=next(v for v in seen.values() if 0 in v)
    return dict(found=7-(len(missed)-1), missed=missed[1:], unique=sum(
        len(v)==1 and 0 not in v for v in seen.values()),
        false=sum(not e['valid'] for e in evidence), evidence=evidence)


def main():
    report={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
        page=browser.new_page(offline=True)
        page.set_content(web)
        def run_web(path, bug):
            return page.evaluate("([p,b])=>test(p,b)", [path,bug])
        assert run_web('AG',0)=='1/1' and debug('LQWNW',0)=='2'
        assert gate('BTV',0)=='go' and gate('BTVX',0)=='hold'
        for name in ['rho','eta','tau','phi']:
            entries=json.loads((root/'answers'/(name+'.json')).read_text())
            report[name]={k:evaluate(k,entries[k],f) for k,f in
                          [('web',run_web),('debug',debug),('gate',gate)]}
        browser.close()
    print(json.dumps(report,indent=2))


if __name__=='__main__':
    main()
