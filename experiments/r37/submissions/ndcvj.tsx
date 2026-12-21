"use client"

import { useState } from "react"

const fields = [
  ["Θέμα μαθήματος", ["Σπόροι", "Άνθη", "Φύλλα"]],
  ["Τρόπος μάθησης", ["Παρατήρηση", "Σκίτσο", "Πείραμα"]],
  ["Διαθέσιμος χρόνος", ["Μισή ώρα", "Μία ώρα", "Δύο ώρες"]]
] as const

const questions = [
  "Πώς θα μπορούσε ένας σπόρος να ταξιδέψει μακριά από το φυτό του;",
  "Τι θα πρόσεχε πρώτα μια μέλισσα σε αυτό το άνθος;",
  "Αν ακολουθήσεις τις νευρώσεις ενός φύλλου, πού σε οδηγούν;"
]

export function decide(x: number[]): string {
  return x[1] === 1 ? "Ατελιέ βοτανικής" : "Περίπατος στον κήπο"
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const answer = decide(x)
  let alternative = null
  for (const [i, [, options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (result !== answer) {
        alternative = (
          <button type="button" className="try" data-testid="alternative" onClick={() => setX(next)}>
            Δοκίμασε «{option}» → {result}
          </button>
        )
        break
      }
    }
    if (alternative) break
  }

  return (
    <main className="garden" lang="el">
      <style>{`
        body{margin:0}
        .garden,.garden *{box-sizing:border-box}
        .garden{background:#e8ede1;color:#173f34;font:16px/1.45 system-ui,sans-serif;
          min-height:100svh;padding:clamp(12px,5vw,70px) 12px}
        .garden article{background:#fffcf2;margin:auto;max-width:800px;border:1px solid #c8d1bc;
          border-radius:24px;padding:clamp(16px,4vw,40px);box-shadow:0 12px 40px #19391a0d}
        .garden header{position:relative;padding:10px 24% 24px 0;border-bottom:1px solid #cbd4c3}
        .garden svg{position:absolute;bottom:0;right:0;width:24%;max-height:140px}
        .garden small{font-weight:700;letter-spacing:.13em;font-size:12px}
        .garden h1,.garden h2{font:normal clamp(34px,6vw,60px)/1.07 Georgia,serif;margin:10px 0 0;
          overflow-wrap:anywhere;letter-spacing:-.03em}
        .garden .choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:26px 0}
        .garden label{font-size:15px;font-weight:600}
        .garden select,.garden button{cursor:pointer;color:inherit;font:inherit;min-height:44px}
        .garden select{display:block;width:100%;margin-top:7px;background:white;border:1px solid #85988b;
          padding:10px;border-radius:9px;font-size:16px;font-weight:400}
        .garden section{background:#194e40;color:#fffdf1;border-radius:16px;padding:clamp(16px,3vw,28px)}
        .garden section small{color:#d8eabe}
        .garden h2{font-size:clamp(28px,4vw,40px);margin-bottom:20px}
        .garden button{border:0;background:none;text-decoration:underline;text-underline-offset:4px;
          padding:4px;font-size:15px;font-weight:600;overflow-wrap:anywhere}
        .garden .try{background:#ffe5a0;color:#263c2d;border-radius:10px;padding:10px 16px;
          text-align:left;text-decoration:none}
        .garden button:hover,.garden summary:hover{text-decoration:underline}
        .garden :focus-visible{outline:3px solid #ba4618;outline-offset:3px}
        .garden .try:focus-visible{outline-color:white}
        .garden footer{display:flex;align-items:baseline;justify-content:space-between;
          gap:6px 24px;flex-wrap:wrap;margin-top:16px}
        .garden details{flex:1 1 270px}
        .garden summary{cursor:pointer;padding:11px 0;font-weight:600}
        .garden p{margin:0 0 10px}
        @media(max-width:670px){.garden .choices{grid-template-columns:1fr;gap:12px;margin:18px 0}}
      `}</style>
      <article>
        <header>
          <small>ΒΟΤΑΝΙΚΟΣ ΚΗΠΟΣ</small>
          <h1>Η τάξη ανθίζει</h1>
          <svg aria-hidden="true" viewBox="0 0 160 148">
            <path d="M75 148Q99 101 89 53M83 126Q70 90 31 85" fill="none" stroke="#28644a" strokeWidth="4"/>
            <path fill="#548358" d="M80 118Q21 116 6 69Q68 69 80 118M82 136Q93 84 154 86Q132 133 82 136"/>
            {Array.from({length:9},(_,i)=>
              <ellipse key={i} cx="90" cy="23" rx="14" ry="23" fill="#ed805e" transform={`rotate(${i*40} 90 45)`}/>
            )}
            <circle cx="90" cy="45" r="18" fill="#ffcf5c"/>
            <circle cx="90" cy="45" r="8" fill="#643c24"/>
          </svg>
        </header>
        <div className="choices">
          {fields.map(([name, options], i) => (
            <label key={name}>{name}
              <select aria-label={name} data-testid={`f${i}`} value={x[i]}
                onChange={event => {
                  const next = [...x]
                  next[i] = Number(event.target.value)
                  setX(next)
                }}>
                {options.map((option, j) => <option key={option} value={j}>{option}</option>)}
              </select>
            </label>
          ))}
        </div>
        <section>
          <small>ΠΡΟΤΕΙΝΟΜΕΝΗ ΞΕΝΑΓΗΣΗ</small>
          <h2 data-testid="answer" aria-live="polite">{answer}</h2>
          {alternative}
        </section>
        <footer>
          <details>
            <summary>Μια ερώτηση για την τάξη</summary>
            <p>{questions[x[0] ?? 0]}</p>
          </details>
          <button type="button" data-testid="reset" onClick={() => setX([0, 0, 0])}>
            Επαναφορά
          </button>
        </footer>
      </article>
    </main>
  )
}
