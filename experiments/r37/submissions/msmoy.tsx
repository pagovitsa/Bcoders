"use client"

import { useState } from "react"

const fields = [
  {label:"Θέμα μαθήματος", options:["Σπόροι","Άνθη","Φύλλα"]},
  {label:"Τρόπος μάθησης", options:["Παρατήρηση","Σκίτσο","Πείραμα"]},
  {label:"Διαθέσιμος χρόνος", options:["Μισή ώρα","Μία ώρα","Δύο ώρες"]}
]

const questions = [
  "Πώς μπορεί ένας σπόρος να ταξιδέψει μακριά από το φυτό του;",
  "Τι παρατηρείτε στα άνθη που επισκέπτονται οι μέλισσες;",
  "Σε τι διαφέρουν τα φύλλα δύο γειτονικών φυτών;"
]

export function decide(x: number[]): string {
  return x[1] === 1 ? "Ατελιέ βοτανικής" : "Περίπατος στον κήπο"
}

function suggest(x: number[]) {
  const current = decide(x)
  for (const [i, field] of fields.entries()) {
    for (const [j, option] of field.options.entries()) {
      if (x[i] === j) continue
      const next = x.slice()
      next[i] = j
      const result = decide(next)
      if (result !== current) return {next, option, result}
    }
  }
  return null
}

export default function Studio() {
  const [x,setX] = useState([0,0,0])
  const alt = suggest(x)
  return <main className="flora" lang="el">
    <style>{`
      .flora,.flora *{box-sizing:border-box}
      .flora{background:#f5f4e9;color:#163f31;font:16px/1.45 system-ui,sans-serif;min-height:100svh;padding:clamp(12px,5vw,76px)}
      .flora article{max-width:860px;margin:auto}
      .flora header{display:flex;align-items:center;justify-content:space-between;margin-bottom:26px}
      .flora svg{width:24%;max-width:165px;flex:none}
      .flora small{font-weight:700;color:#526845;font-size:14px}
      .flora h1,.flora h2{font-family:Georgia,serif;letter-spacing:-.03em;line-height:1.1;margin:8px 0}
      .flora h1{font-size:clamp(32px,6.6vw,72px);font-weight:500}
      .flora h2{font-size:clamp(26px,4.4vw,44px)}
      .flora button,.flora select,.flora summary{cursor:pointer;min-height:46px;font:inherit;color:inherit}
      .flora :focus-visible{outline:3px solid #99400c;outline-offset:3px}
      .flora .trip :focus-visible{outline-color:white}
      .flora .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:16px}
      .flora label{font-size:15px;font-weight:650}
      .flora select{display:block;width:100%;margin-top:7px;background:#fffefa;padding:0 10px;border:1px solid #758876;border-radius:10px;font-size:16px;font-weight:400}
      .flora button{border:none;background:none;text-decoration:underline;text-underline-offset:4px;padding:8px 0}
      .flora .reset{display:block;margin:4px 0 8px auto;font-size:15px}
      .flora .trip{background:#174737;color:#fffdf2;padding:clamp(17px,4vw,38px);border-radius:24px 24px 24px 4px}
      .flora .trip small{color:#f5db88}
      .flora .trip button{background:#ffe5a0;color:#153a2c;display:block;text-align:left;border-radius:10px;padding:12px 16px;margin-top:22px;text-decoration:none}
      .flora button:hover,.flora summary:hover{text-decoration:underline;text-underline-offset:4px}
      .flora details{margin-top:14px;padding:0 8px}
      .flora summary{font-weight:650;padding:12px 0}
      .flora p{margin:0 0 12px;font:22px/1.4 Georgia,serif}
    `}</style>
    <article>
      <header>
        <div><small>Βοτανικός κήπος · Σχολικές ξεναγήσεις</small>
          <h1>Η τάξη ανθίζει</h1>
        </div>
        <svg viewBox="0 0 152 142" aria-hidden="true">
          <path d="M75 137Q97 92 79 53" fill="none" stroke="#286249" strokeWidth="4"/>
          <path fill="#63814a" d="M84 114Q85 79 144 69Q135 118 84 114"/>
          <path fill="#286249" d="M82 124Q24 124 9 68Q60 69 82 124"/>
          <path d="M39 91L81 125M86 113L123 87" stroke="#cddd98" strokeWidth="2"/>
          {Array.from({length:10},(_,i)=>
            <ellipse key={i} cx="77" cy="24" rx="11" ry="23" fill="#ec875f" transform={`rotate(${i*36} 77 48)`}/>
          )}
          <circle cx="77" cy="48" r="18" fill="#ffda67"/>
          <circle cx="77" cy="48" r="8" fill="#8a411e"/>
        </svg>
      </header>
      <div className="choices">
        {fields.map(({label,options},i)=>
          <label key={label}>{label}
            <select data-testid={`f${i}`} value={x[i]} onChange={e=>{
              const next = x.slice()
              next[i] = Number(e.currentTarget.value)
              setX(next)
            }}>
              {options.map((option,j)=><option key={option} value={j}>{option}</option>)}
            </select>
          </label>
        )}
      </div>
      <button className="reset" type="button" data-testid="reset" onClick={()=>setX([0,0,0])}>Επαναφορά</button>
      <section className="trip">
        <small>Προτεινόμενη ξενάγηση</small>
        <h2 data-testid="answer" aria-live="polite">{decide(x)}</h2>
        {alt && <button type="button" data-testid="alternative" onClick={()=>setX(alt.next)}>
          Δοκίμασε «{alt.option}» → <strong>{alt.result}</strong>
        </button>}
      </section>
      <details>
        <summary>Ερώτηση για την τάξη</summary>
        <p>{questions[x[0] ?? 0]}</p>
      </details>
    </article>
  </main>
}
