from pathlib import Path
from base64 import b64encode
from html import escape
import json

root = Path("final")
rows = json.loads(Path("evidence/results.json").read_text())["rows"]
panels = {}
for code, label, cover, feature, risk in (
    ("flint","Γ · Υβριδική","Η Σειρήνα στη θάλασσα","Οκτώ κάθετα αποκόμματα με όλα τα στοιχεία της συναυλίας.","Η κύρια αφίσα μικραίνει και τα αποκόμματα διαβάζονται με περιστροφή."),
    ("reed","Δ · Συνδυαστική","Ψάρι που πηδά πάνω από κύματα","Τέσσερις όρθιες προσκλήσεις στη βασική σύνθεση. Δοκίμασε μεγαλύτερο τίτλο για να δεις πώς αλλάζουν.","Στο σχέδιο «Σερενάτα» ο τίτλος πλησιάζει την άκρη του φύλλου."),
    ("coral","Α · Καθολική","Γάτα στο πιάνο","Δύο μεγάλες προσκλήσεις με γραμμές κοπής και νέα διακοσμητικά στα πλαϊνά.","Η μικρή επιγραφή κάτω από την ημερομηνία διαβάζεται δύσκολα στο κινητό."),
    ("elm","Β · Στοχευμένη","Δύο ψάρια μπροστά στον ήλιο","Τέσσερα όμοια φυλλάδια ανά φύλλο, με οδηγούς κοπής.","Η νότα είναι η μόνη σαφής μουσική αναφορά. Η λύση θυμίζει την κλασική εκτύπωση τεσσάρων αντιτύπων."),
):
    panels[code] = dict(rows[code], label=label, cover=cover, feature=feature, risk=risk)
Path("evaluation.json").write_text(json.dumps(panels,ensure_ascii=False,indent=2))
html = ["""<!DOCTYPE html>
<html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Κύμα · Τέσσερα εργαστήρια αφίσας</title>
<style>
*{box-sizing:border-box}
:root{--ink:#17202a;--blue:#1748ce;--line:#c8c8c3;--sheet:#f6f5f0;color:var(--ink);background:var(--sheet);font:16px/1.5 system-ui,sans-serif}
body,h1,h2,p{margin:0}button,select{cursor:pointer;font:inherit;color:inherit}button{border:none;background:none;padding:0}
main{width:min(1520px,93%);margin:0 auto}
header,footer,.row,#toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{padding:21px 0 16px;border-bottom:2px solid;letter-spacing:-.03em}
header b{font-size:23px}header b span{color:var(--blue)}.meta{font-weight:650;font-size:13px;letter-spacing:.03em;color:#3e4853}
.intro{display:grid;grid-template-columns:1.55fr 1fr;gap:24px;align-items:end;margin:clamp(28px,5vh,58px) 0}
h1{font-size:clamp(36px,4vw,70px);letter-spacing:-.055em;line-height:1.03;font-weight:650}
.intro p{font-size:clamp(15px,1.25vw,19px);color:#38424d;max-width:54ch}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(12px,1.6vw,32px)}
.cover{display:block;width:100%;text-align:left;border-top:1px solid;min-height:44px}
.cover span{display:flex;justify-content:space-between;font-size:18px;font-weight:650;padding:.65rem 0}
.cover span b{font-size:14px;color:var(--blue);font-weight:650}
.cover img{display:block;width:100%;height:auto;aspect-ratio:3/4;outline:1px solid #0001;box-shadow:0 6px 12px #2531360e}
.cover:hover img{outline:3px solid var(--blue);outline-offset:3px}
:focus-visible,summary:focus-visible{outline:3px solid var(--blue);outline-offset:4px}
#toggle,#back{background:#152238;color:white;font-weight:600;border-radius:4px;padding:.7rem 1rem}
footer{padding:22px 0 32px;flex-wrap:wrap}
#scores{border-top:2px solid;margin-bottom:4rem;padding:1.7rem 0}
#scores p{max-width:82ch;margin:12px 0 26px}
.summary{border-top:4px solid var(--blue);padding-top:12px}
.summary div{border-bottom:1px solid var(--line);padding:.6rem 0}
details{margin-top:14px}summary{cursor:pointer;font-weight:600}
li{margin:8px 0}ul{padding-left:1.3rem}
#stage{height:100vh;height:100dvh;background:#fff}
#toolbar{background:#f6f5f0;border-bottom:1px solid var(--line);height:56px;padding:0 16px}
#back{padding:.45rem .8rem;font-size:14px}select{font-weight:600;background:white;padding:.35rem .65rem;border:1px solid #767d80;border-radius:4px}
iframe{display:block;width:100%;height:calc(100% - 56px);border:0}
@media(max-width:880px){.grid{grid-template-columns:1fr 1fr;gap:24px}.intro{grid-template-columns:1fr;gap:14px}.intro p{max-width:65ch}}
@media(max-width:580px){main{width:90%}.grid{grid-template-columns:1fr}.meta{font-size:12px}.intro{margin:22px 0 26px}header{padding:12px 0}.cover img{max-height:68vh;object-fit:contain;outline:none;box-shadow:none}.cover span{padding:10px 0}#back{font-size:13px}#toolbar{padding:0 9px}#toolbar .meta{display:none}header .meta{max-width:145px;text-align:right}footer{align-items:flex-start}}
</style>
<body><main id="gallery"><header><b>Bcoders<span>.</span></b><span class="meta">R02 &nbsp; / &nbsp; 20.12.2026</span></header>
<section class="intro"><h1>Μία συναυλία.<br>Τέσσερις αφίσες.</h1>
<p>Διάλεξε ένα εργαστήριο και φτιάξε την αφίσα σου για το «Κύμα». Δοκίμασε και τα τέσσερα πριν αποκαλύψεις ποια ομάδα έφτιαξε το καθένα.</p></section>
<div class="grid">"""]
def encoded(path):
    return b64encode(path.read_bytes()).decode()

options=[]
for i, (code,d) in enumerate(panels.items(),1):
    number=f"{i:02d}"
    options.append(f'<option value="{i}">Έκδοση {number}</option>')
    svg=encoded(root/code/"review"/"default.svg")
    body=encoded(root/code/"index.html")
    html.append(f"""<button class="cover" data-n="{i}"><span>Έκδοση {number} <b>Άνοιγμα ↗</b></span>
        <img src="data:image/svg+xml;base64,{svg}" alt="{escape(d['cover'])}"></button>
        <template id="source{i}">{body}</template>""")

html.append("""</div><footer><button aria-expanded="false" aria-controls="scores" id="toggle">Αποκάλυψη ομάδων και βαθμολογίας</button>
<span class="meta">Εκτός σύνδεσης &nbsp; / &nbsp; Αποθήκευση στον browser &nbsp; / &nbsp; Λήψη SVG</span></footer>
<section id="scores" hidden><h2>Ισοπαλία μεταξύ Α, Γ και Δ</h2>
<p>Κάθε GM οργάνωσε τέσσερις συνεργάτες. Όλες οι εφαρμογές πέρασαν τους 16 ελέγχους και απείχαν το πολύ έναν βαθμό στον σχεδιασμό. Για να ξεχωρίσει μία ομάδα χρειαζόταν διαφορά τουλάχιστον δύο βαθμών στην καινοτομία. Η Α πέτυχε το μέγιστο σε κάθε κατηγορία. Η Δ έφτασε την Α στην καινοτομία και η Γ στον σχεδιασμό.</p><div class="grid">""")
for i,(code,d) in enumerate(panels.items(),1):
    html.append(f'<div class="summary"><span class="meta">Έκδοση {i:02d}</span><h2>{escape(d["label"])}</h2>')
    for x,k,n in [('Λειτουργία','tests',16),('Κρίσιμα','gates',8),('Σχεδιασμός','design',16),('Καινοτομία','idea',8)]:
        html.append(f'<div class="row"><span>{x}</span><b>{d[k]}/{n}</b></div>')
    html.append(f'<p>{escape(d["feature"])}</p><details><summary>Τι πρόσεξαν οι κριτές</summary><p>{escape(d["risk"])}</p></details></div>')
html.append("""</div><p>Οι οπτικές κρίσεις βασίζονται σε τέσσερα στιγμιότυπα ανά έκδοση και σε τρεις κριτές του ίδιου μοντέλου. Μία σύγκριση σε συνθετικό έργο αφορά τις συγκεκριμένες παραδόσεις. Η αποτελεσματικότητα σε άλλα έργα παραμένει ανοιχτή.</p></section></main>
<div id="stage" hidden><div id="toolbar">
<button id="back">← Όλες οι εκδόσεις</button><span class="meta">Κύμα &nbsp; / &nbsp; Bcoders R02</span>
<select id="choose" aria-label="Αλλαγή εργαστηρίου">"""+"".join(options)+"""</select></div>
<iframe id="app" title="Εργαστήριο αφίσας"></iframe></div>
<script>
const el=id=>document.getElementById(id);
let previous;
const show=n=>{
  previous=n;
  el('choose').value=n;
  el('gallery').hidden=true;
  el('stage').hidden=false;
  el('app').srcdoc=new TextDecoder().decode(Uint8Array.from(atob(el('source'+n).content.textContent),c=>c.charCodeAt(0)));
  window.scrollTo(0,0);
  el('back').focus();
};
document.querySelectorAll('.cover').forEach(button=>button.onclick=()=>show(button.dataset.n));
el('choose').onchange=e=>show(e.target.value);
el('back').onclick=()=>{
  el('stage').hidden=true;
  el('app').srcdoc='';
  el('gallery').hidden=false;
  document.querySelector('[data-n="'+previous+'"]').focus();
};
el('toggle').onclick=()=>{
  const hiding=!el('scores').hidden;
  el('scores').hidden=hiding;
  el('toggle').setAttribute('aria-expanded',String(!hiding));
  el('toggle').textContent=hiding?'Αποκάλυψη ομάδων και βαθμολογίας':'Απόκρυψη βαθμολογίας';
  if(!hiding) el('scores').scrollIntoView();
};
</script></body></html>""")
Path('Bcoders-R02.html').write_text(''.join(html),encoding='utf-8')
