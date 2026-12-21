"use client"
import {useState} from "react"

const fields = [
  ["Μορφή έργου", "Μονή λήψη", "Δίπτυχο", "Σειρά"],
  ["Κατάσταση λεζάντας", "Έτοιμη", "Πρόχειρη", "Απούσα"],
  ["Υλικό υποβολής", "Ψηφιακό αρχείο", "Εκτύπωση", "Και τα δύο"]
]
const start = [0,0,0]

export function decide(x: number[]): string {
  const [form,caption,medium] = x
  if (caption === 2) return "Αίτημα λεζάντας"
  if (form && medium) return "Έλεγχος διάταξης"
  if (caption === 1) return "Επιμέλεια κειμένου"
  return "Αρχείο έκθεσης"
}

function alternative(x:number[], answer:string) {
  for (const [i,field] of fields.entries()) {
    for (const [j,option] of field.slice(1).entries()) {
      if (j === x[i]) continue
      const next = x.with(i,j)
      const result = decide(next)
      if (result !== answer) return {next,result,option,label:field[0]}
    }
  }
}

export default function Studio() {
  const [x,setX] = useState(start)
  const [negative,setNegative] = useState(false)
  const answer = decide(x)
  const alt = alternative(x,answer)
  return <main className="exhibit" lang="el">
    <style>{css}</style>
    <header>
      <small>Φωτογραφική έκθεση</small>
      <button type="button" data-testid="reset" onClick={()=>{setX(start);setNegative(false)}}>↺ Επαναφορά</button>
    </header>
    <h1>Πριν από το κάδρο</h1>
    <div className="workbench">
      <div>
        <h2>Νέα συμμετοχή</h2>
        {fields.map(([label,...options],i)=>
          <label key={label}>{label}
            <select data-testid={"f"+i} value={String(x[i])} onChange={e=>setX(x.with(i,Number(e.target.value)))}>
              {options.map((o,j)=><option key={o} value={String(j)}>{o}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="print">
        <div className="proof" aria-hidden="true" style={{filter:negative?"invert(1)":"none"}}>
          {fields.slice(0,(x[0]??0)+1).map((_,i)=><i key={i}/>)}
        </div>
        <button type="button" className="switch" aria-pressed={negative} onClick={()=>setNegative(!negative)}>
          {negative?"Προβολή θετικού":"Προβολή αρνητικού"}
        </button>
        <h2>Προορισμός</h2>
        <div className="destination" data-testid="answer" aria-live="polite">{answer}</div>
        {alt && <button className="change" type="button" data-testid="alternative" onClick={()=>setX(alt.next)}>
          <span>Αλλαγή · {alt.label}</span>
          {alt.option} → {alt.result}
        </button>}
      </div>
    </div>
  </main>
}

const css = `
.exhibit,.exhibit *{box-sizing:border-box}
.exhibit{max-width:930px;margin:3vw auto;padding:clamp(16px,4vw,48px);background:#f6f3eb;color:#192e2a;font:16px/1.45 Arial,sans-serif}
.exhibit header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-bottom:1px solid;padding-bottom:14px}
.exhibit small,.exhibit h2{font:bold 13px/1.5 Arial,sans-serif;letter-spacing:.07em;margin:0}
.exhibit small:before{content:"";display:inline-block;width:14px;height:14px;background:#d84d25;border-radius:50%;vertical-align:-2px;margin-right:9px}
.exhibit h1{font:normal clamp(35px,6.6vw,74px)/1.08 Georgia,serif;letter-spacing:-.04em;margin:26px 0 34px}
.exhibit button,.exhibit select{color:inherit;background:transparent;font:inherit;border:1px solid currentColor;cursor:pointer;border-radius:4px;padding:10px 13px;max-width:100%}
.exhibit button{font-size:14px;font-weight:bold}
.exhibit button:hover{text-decoration:underline;text-underline-offset:3px}
.exhibit :focus-visible{outline:3px solid #1460ae;outline-offset:3px}
.exhibit .workbench{display:grid;grid-template-columns:1fr 1.15fr;gap:5%}
.exhibit .workbench>div{min-width:0}
.exhibit label{display:block;font:bold 15px/1.45 Arial,sans-serif;margin:23px 0}
.exhibit select{display:block;width:100%;margin-top:7px;background:#fffefa;font:normal 17px Arial;height:49px;border-color:#7f8981}
.exhibit .print{background:#18332e;color:#fffefa;padding:clamp(15px,3vw,26px)}
.exhibit .proof{display:flex;height:110px;gap:5px}
.exhibit i{flex:1;background:
 linear-gradient(155deg,transparent 58%,#18332e 58.5%),
 linear-gradient(32deg,#54766d 42%,transparent 42.5%),
 radial-gradient(circle at 62% 35%,#e35e30 0 21px,transparent 22px),#f3d9b2}
.exhibit i:nth-child(2){transform:scaleX(-1);filter:grayscale(1)}
.exhibit i:nth-child(3){filter:sepia(.7)}
.exhibit .switch{padding:7px 0;border:none;font-weight:normal;text-decoration:underline;margin-bottom:12px}
.exhibit .print :focus-visible{outline-color:#ffbf88}
.exhibit .destination{font:normal clamp(23px,3.3vw,34px)/1.2 Georgia,serif;margin:5px 0 20px}
.exhibit .change{background:#ffdfaf;color:#18332e;width:100%;border:0;text-align:left;overflow-wrap:anywhere}
.exhibit .change span{display:block;font-weight:normal;margin-bottom:4px}
@media(max-width:680px){
 .exhibit .workbench{grid-template-columns:100%;gap:8px}
 .exhibit label{margin:14px 0}
 .exhibit h1{margin:18px 0}
 .exhibit .proof{height:72px}
}
`
