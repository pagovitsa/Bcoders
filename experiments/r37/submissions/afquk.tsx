"use client"
import {useState} from "react"

const fields = [
  {label:"Τιράζ", options:["Μικρό","Μεσαίο","Μεγάλο"]},
  {label:"Εργασία", options:["Δίπλωμα","Κοπή","Διάτρηση"]},
  {label:"Υλικό", options:["Χαρτόνι","Χαρτί γραφής","Ιλουστρασιόν"]}
]
const start = [0,0,0]

export function decide(x: number[]): string {
  return x[0] === 0 ? "Πάγκος χειρός" : "Αυτόματη γραμμή"
}

function change(x:number[], i:number, value:number) {
  return x.map((n,j)=>i===j ? value : n)
}

function alternative(x:number[]) {
  for (const [i,field] of fields.entries()) {
    for (const [v,option] of field.options.entries()) {
      if (x[i]===v) continue
      const next = change(x,i,v)
      const result = decide(next)
      if (result!==decide(x)) return {next,option,result,label:field.label}
    }
  }
}

export default function Studio() {
  const [x,set] = useState(start)
  const [saved,save] = useState<number[]|null>(null)
  const alt = alternative(x)
  return <main className="press" lang="el">
    <style>{`
      .press,.press *{box-sizing:border-box}
      .press{background:#f4f1e7;color:#15282d;min-height:100vh;padding:clamp(12px,4vw,60px);font:16px/1.45 Arial,sans-serif}
      .press article{max-width:900px;margin:auto;border-top:4px solid}
      .press header,.press nav,.press footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .press header{padding:14px 0;font:bold 13px monospace;letter-spacing:2px}
      .press header i{width:16px;height:16px;border-radius:50%;background:#13262b;box-shadow:-20px 0 #ffce1d,-40px 0 #e62b66,-60px 0 #00b3ca}
      .press h1{font:bold clamp(30px,6.6vw,68px)/1.07 Georgia,serif;letter-spacing:-.04em;margin:8px 0 30px}
      .press section{display:grid;grid-template-columns:47% 53%;border:1px solid;box-shadow:4px 5px #15282d}
      .press form,.press aside{padding:clamp(16px,3vw,34px);min-width:0}
      .press form{background:#fffef9}
      .press h2{font-size:18px;margin:0}
      .press button,.press select{font:inherit;color:inherit;cursor:pointer;min-height:44px;background:transparent;border:0;padding:0;text-decoration:underline;text-underline-offset:4px}
      .press button:hover{text-decoration-thickness:3px}
      .press :focus-visible{outline:3px solid #d62e67;outline-offset:3px}
      .press label{display:block;font-weight:bold;margin-top:16px}
      .press label span{font:14px monospace;color:#62635b;margin-right:10px}
      .press select{display:block;margin-top:5px;width:100%;padding:10px;background:white;border:1px solid #667377;border-radius:4px;text-decoration:none;font-weight:400}
      .press aside{background:#15282d;color:#fffef9;display:flex;flex-direction:column;align-items:flex-start}
      .press aside h2{color:#8ce3e4;font-size:16px;letter-spacing:.04em}
      .press strong{font:bold clamp(32px,5vw,51px)/1.07 Georgia,serif;letter-spacing:-.03em;display:block;margin:24px 0 14px}
      .press p{margin:0 0 26px}
      .press aside button{display:grid;gap:3px;width:100%;margin-top:auto;background:#ffda4b;color:#15282d;padding:14px 16px;border-radius:4px;text-align:left;text-decoration:none}
      .press aside button:hover{background:#ffe784}
      .press aside button:focus-visible{outline-color:white}
      .press footer{margin-top:24px;gap:8px;border-top:1px dashed;padding-top:10px}
      .press footer button{font-size:15px;text-align:left}
      @media(max-width:700px){.press section{grid-template-columns:100%}.press h1{margin-bottom:20px}.press nav{gap:4px}.press label{margin-top:10px}}
    `}</style>
    <article>
      <header>ΤΥΠΟΓΡΑΦΕΙΟ<i aria-hidden="true"/></header>
      <h1>Μετά το πιεστήριο</h1>
      <section>
        <form onSubmit={e=>e.preventDefault()}>
          <nav>
            <h2>Παρτίδα</h2>
            <button type="button" data-testid="reset" onClick={()=>set(start)}>Επαναφορά</button>
          </nav>
          {fields.map((f,i)=><label key={f.label}>
            <span aria-hidden="true">0{i+1}</span>{f.label}
            <select data-testid={"f"+i} aria-label={f.label} value={x[i]}
              onChange={e=>set(change(x,i,Number(e.target.value)))}>
              {f.options.map((o,v)=><option key={o} value={v}>{o}</option>)}
            </select>
          </label>)}
        </form>
        <aside>
          <h2>Σταθμός φινιρίσματος</h2>
          <strong data-testid="answer" aria-live="polite">{decide(x)}</strong>
          <p>{x[0]===0 ? "Το μικρό τιράζ περνά από το χέρι." : "Για αυτό το τιράζ ισχύει η προεπιλογή."}</p>
          {alt && <button type="button" data-testid="alternative" onClick={()=>set(alt.next)}>
            <span>Αλλαγή σε «{alt.option}» ({alt.label})</span>
            <b>→ {alt.result}</b>
          </button>}
        </aside>
      </section>
      <footer>
        <button type="button" onClick={()=>save(x)}>Κράτησε παρτίδα για επανάληψη</button>
        <div aria-live="polite">{saved && <button type="button" onClick={()=>set(saved)}>
          Ανάκληση · {fields.map((f,i)=>f.options[saved[i] ?? 0]).join(" / ")}
        </button>}</div>
      </footer>
    </article>
  </main>
}
