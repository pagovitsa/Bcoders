"use client"

import { useState } from "react"

const fields = [
  {label:"Τιράζ", options:["Μικρό","Μεσαίο","Μεγάλο"]},
  {label:"Εργασία", options:["Δίπλωμα","Κοπή","Διάτρηση"]},
  {label:"Υλικό", options:["Χαρτόνι","Χαρτί γραφής","Ιλουστρασιόν"]}
]

export function decide(_x: number[]): string {
  // The available proofing notes do not assign a finishing station.
  return "Αυτόματη γραμμή"
}

function change(x:number[], i:number, value:number) {
  return x.map((v,k) => i===k ? value : v)
}

function alternative(x:number[]) {
  const current=decide(x)
  for (const [i,field] of fields.entries()) {
    for (const [j,label] of field.options.entries()) {
      if (x[i]===j) continue
      const next=change(x,i,j)
      const answer=decide(next)
      if (answer!==current) return {next,label,answer}
    }
  }
}

export default function Studio() {
  const [x,set]=useState([0,0,0])
  const [ticket,save]=useState<number[]|null>(null)
  const alt=alternative(x)
  return <main className="press" lang="el">
    <style>{`
      .press,.press *{box-sizing:border-box}
      .press{color:#191b24;background:#faf8ef;max-width:780px;margin:5vh auto;padding:clamp(16px,4vw,36px);border:1px solid #c6c3b9;font:16px/1.45 Arial,sans-serif;overflow-wrap:anywhere}
      .press header,.press footer,.press aside,.press .strip{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .press .strip{border-bottom:3px solid;padding-bottom:12px}
      .press small{font:bold 12px/1.5 monospace;letter-spacing:1.6px}
      .press i{width:15px;height:15px;border-radius:50%;background:#191b24;box-shadow:-19px 0 #ffce00,-38px 0 #f03978,-57px 0 #00b3e1;flex:none;margin-left:57px}
      .press header{padding:30px 0}
      .press h1{font:bold clamp(32px,5.6vw,54px)/1.07 Georgia,serif;letter-spacing:-.04em;margin:0}
      .press p{margin:10px 0 0;color:#505059}
      .press svg{width:19%;max-width:114px;flex:none}
      .press .sheet{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:16px}
      .press label{font-size:15px;font-weight:bold;min-width:0}
      .press select,.press button{border:1px solid #62616a;border-radius:5px;color:inherit;background:white;cursor:pointer;font:inherit;min-height:46px;padding:8px 12px}
      .press select{display:block;width:100%;margin-top:7px;font:400 16px Arial;max-width:100%}
      .press button{font-size:14px;font-weight:bold}
      .press button:hover,.press select:hover{background:#e5f7fa;border-color:#191b24}
      .press :focus-visible{outline:3px solid #1852c4;outline-offset:3px}
      .press aside{background:#ffda3b;margin:24px 0 18px;padding:20px;border-left:6px solid}
      .press strong{display:block;font:bold clamp(24px,4.4vw,36px)/1.2 Georgia,serif;margin-top:4px}
      .press aside span{font:bold 36px Arial;letter-spacing:-5px;padding-right:6px}
      .press footer{flex-wrap:wrap}
      .press .ink{background:#191b24;color:white;border-color:#191b24}
      .press .ink:hover{background:#404250}
      .press section{border-top:2px dashed #9f9e98;margin-top:20px;padding-top:16px}
      .press section p{margin:5px 0 12px}
      .press section button{margin-right:8px}
      @media(max-width:480px){.press{margin:0 auto}.press header{padding:20px 0}.press svg,.press aside span{display:none}.press aside{padding:14px}.press footer{gap:8px}}
    `}</style>
    <div className="strip"><small>ΤΥΠΟΓΡΑΦΕΙΟ / ΦΙΝΙΡΙΣΜΑ</small><i aria-hidden="true"/></div>
    <header>
      <div>
        <h1>Μετά το πιεστήριο</h1>
        <p>Διάλεξε τα στοιχεία της εκτύπωσης για να δεις τον επόμενο σταθμό.</p>
      </div>
      <svg viewBox="0 0 120 104" aria-hidden="true" fill="none" stroke="#191b24" strokeWidth="2">
        <path d="M5 38 73 9l42 35-68 29Z" fill="#00b3e1" transform="translate(0 26)"/>
        <path d="M5 38 73 9l42 35-68 29Z" fill="#f03978" transform="translate(0 13)"/>
        <path d="M5 38 73 9l42 35-68 29Z" fill="#ffda3b"/>
        <path d="M42 43 84 25M49 49l42-18M57 55l27-12M23 36l12-5m-9-2 7 11"/>
      </svg>
    </header>
    <div className="sheet">
      {fields.map(({label,options},i)=><label key={label}>{label}
        <select data-testid={"f"+i} aria-label={label} value={x[i]}
          onChange={e=>set(change(x,i,Number(e.target.value)))}>
          {options.map((name,j)=><option key={name} value={j}>{name}</option>)}
        </select>
      </label>)}
    </div>
    <aside aria-label="Σταθμός φινιρίσματος">
      <div><small>ΕΠΟΜΕΝΟΣ ΣΤΑΘΜΟΣ</small>
        <strong data-testid="answer" aria-live="polite">{decide(x)}</strong>
      </div>
      <span aria-hidden="true">❯❯</span>
    </aside>
    {alt && <button type="button" data-testid="alternative" onClick={()=>set(alt.next)}>Επίλεξε {alt.label} για {alt.answer}</button>}
    <footer>
      <button type="button" className="ink" onClick={()=>save(x)}>{ticket?"Ενημέρωση δελτίου":"Κράτησε δελτίο"}</button>
      <button type="button" data-testid="reset" onClick={()=>set([0,0,0])}>Επαναφορά</button>
    </footer>
    {ticket && <section aria-label="Πρόχειρο δελτίο">
      <small>ΠΡΟΧΕΙΡΟ ΔΕΛΤΙΟ</small>
      <p aria-live="polite">{fields.map((f,i)=>f.options[ticket[i] ?? 0]).join(" · ")}</p>
      <button type="button" onClick={()=>set(ticket)}>Χρήση δελτίου</button>
      <button type="button" onClick={()=>save(null)}>Αφαίρεση</button>
    </section>}
  </main>
}
