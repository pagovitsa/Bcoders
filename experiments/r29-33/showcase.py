"""An offline viewer of the exact study TSX. Scores come from Next.js captures."""
from pathlib import Path
import base64, json, os, subprocess
base=Path('/opt/bcoders/base/node_modules')
scores=json.loads(Path('scores.json').read_text())
focus=json.loads(Path('focus.json').read_text())
builds={}
for k,v in scores['scores'].items():
 stage,name=k.split('/')
 arm,app=name.split('-')
 src=Path('design')/arm.upper()/stage/(app+'.tsx')
 wrapper=f"""import {{createRoot}} from 'react-dom/client'
 import Studio from './{src}'
 createRoot(document.querySelector('#app')).render(<Studio/>)
 """
 env={'PATH':os.environ['PATH'],'NODE_PATH':str(base)}
 proc=subprocess.run(['/opt/bcoders/tools/node_modules/.bin/esbuild','--loader=tsx','--bundle','--minify','--jsx=automatic','--define:process.env.NODE_ENV="production"','--legal-comments=inline'],input=wrapper.encode(),capture_output=True,env=env)
 if proc.returncode:raise ValueError(proc.stderr.decode()[:500])
 builds[k]=base64.b64encode(proc.stdout).decode()
html="""<!doctype html><html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bcoders · Συγκριτική δοκιμή</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f5f2;color:#12382f;font:15px/1.45 system-ui,sans-serif}
header{display:flex;align-items:center;gap:12px;padding:13px 3.2%;background:#102f28;color:white}
header b{font-size:21px;letter-spacing:-.8px}header span{font-size:12px;letter-spacing:1px;color:#c5e1cd}
header span:last-child{margin-left:auto}main{max-width:1710px;padding:0 3.2%;margin:auto}
nav,section,.bar,.pill,.fact{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
nav{padding:16px 0;justify-content:space-between}button{border:1px solid #afc0b9;color:inherit;background:#fcfdfb;padding:10px 15px;border-radius:8px;font:inherit;font-weight:600;cursor:pointer}
button:hover{border-color:#185a43}button:focus-visible{outline:3px solid #cf7306;outline-offset:3px}
button[aria-pressed=true]{background:#17583f;color:#fff;border-color:#17583f}
.fact{padding:14px 0;gap:24px;border-top:1px solid #c9d6d0;min-height:60px}
#caption{font-weight:bold;font-size:18px;margin-right:auto}output{font-variant-numeric:tabular-nums}
#frame{display:block;width:100%;margin:auto;height:clamp(670px,77vh,950px);border:1px solid #c2cec9;border-radius:12px;background:white}
#frame.mobile{width:min(392px,100%);height:846px}
details{padding:15px 0;max-width:980px}summary{cursor:pointer;font-weight:bold}p{margin:8px 0}
footer{padding:12px 0 30px;color:#486256;font-size:13px}
@media(max-width:800px){nav{gap:10px}.fact{gap:10px}#caption{width:100%}button{font-size:13px;padding:9px 10px}header span:last-child{display:none}#frame{height:760px}}
</style>
<header><b>Bcoders</b><span>R29 – R33</span><span>ΕΣΩΤΕΡΙΚΟ ΕΡΓΑΣΤΗΡΙΟ</span></header>
<main><nav aria-label="Σύγκριση"><section class="bar" id="app"></section><section id="arm"></section><section id="stage"></section><section><button id="phone">Κινητό</button><button id="reset">Από την αρχή</button></section></nav>
<div class="fact" aria-live="polite"><span id="caption"></span><output id="qa"></output><output id="grade"></output><output id="keys"></output></div>
<iframe sandbox="allow-scripts" id="frame" title="Διαδραστικό πρωτότυπο"></iframe>
<details><summary>Τι μετρήσαμε</summary>
<p>Α · Συνήθης διαδικασία της Bcoders. Β · Οδηγίες του 100x για σχεδιασμό και μία αναθεώρηση. Γ · Εσωτερική μέθοδος με προτεραιότητα στην απόφαση του χρήστη.</p>
<p>Το QA περιλαμβάνει κοινή λειτουργική ροή, διάταξη, σφάλματα και axe σε Chromium. Η εστίαση μετρήθηκε σε ενέργεια και αναίρεση. Η βαθμολογία είναι μέσος όρος τριών τυφλών κριτών AI στο ίδιο μοντέλο, πάνω σε λήψεις Next.js. Η ανεξάρτητη δοκιμή προτίμησης αξιολογείται χωριστά. Τα δύο έργα δεν επαρκούν για γενίκευση.</p>
<p>Δοκίμασε τη Λίνδο με τρία άτομα ή πότισε τα σημερινά φυτά και πάτησε αναίρεση. Τοπική αναπαραγωγή React από τα ίδια TSX, χωρίς διακομιστή ή αποθήκευση. Η εναλλαγή έκδοσης μηδενίζει το παράδειγμα.</p></details>
<footer>Συνθετικά δεδομένα · Οι ενέργειες μένουν σε αυτό το παράθυρο · Αποδεικτικά και πηγαία αρχεία στο συνοδευτικό ZIP.</footer></main>
<script>
const data=DATA,score=SCORES,focus=FOCUS
const $=id=>document.getElementById(id)
const labels={app:{harbor:'Ανεμολόγιο',mint:'Ρίζωμα'},arm:{east:'Α · Bcoders',lake:'Β · 100x',reed:'Γ · Εσωτερική'},stage:{first:'Πριν',last:'Μετά'}}
const state={app:'harbor',arm:'east',stage:'last'}
for(const [group,items] of Object.entries(labels))for(const [key,text] of Object.entries(items)){
 let b=document.createElement('button');b.textContent=text;b.value=key;b.onclick=()=>{state[group]=key;render()};$(group).append(b)
}
function render(){
 for(const g of Object.keys(labels))for(const b of $(g).children)b.setAttribute('aria-pressed',state[g]===b.value)
 const id=state.stage+'/'+state.arm+'-'+state.app,x=score[id]
 $('caption').textContent=labels.app[state.app]+' · '+labels.arm[state.arm]
 $('qa').textContent=x.eligible?'QA ✓ και στα δύο πλάτη':'QA · εκκρεμές εύρημα'
 $('grade').textContent='Οπτική κρίση · '+x.mean.toLocaleString('el-GR',{minimumFractionDigits:1,maximumFractionDigits:1})+'/100'
 $('keys').textContent='Εστίαση · '+Object.values(focus[id]).filter(Boolean).length+'/2'
 $('frame').srcdoc='<!doctype html><html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><div id="app"></div><script src="data:text/javascript;charset=utf-8;base64,'+data[id]+'"><'+'/script>'
}
$('phone').onclick=()=>$('phone').setAttribute('aria-pressed',$('frame').classList.toggle('mobile'))
$('phone').setAttribute('aria-pressed',false)
$('reset').onclick=render
render()
</script></html>"""
html=html.replace('SCORES',json.dumps(scores['scores'])).replace('FOCUS',json.dumps(focus)).replace('DATA',json.dumps(builds))
html+='\n<!--\n'+(base/'react/LICENSE').read_text()+'\n'+(base/'react-dom/LICENSE').read_text()+'\n-->'
Path('Bcoders-Lab.html').write_text(html)
