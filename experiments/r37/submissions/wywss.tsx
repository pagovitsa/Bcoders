"use client"

import { useState } from "react"

const fields = [
  ["Θέμα μαθήματος", ["Σπόροι", "Άνθη", "Φύλλα"]],
  ["Τρόπος μάθησης", ["Παρατήρηση", "Σκίτσο", "Πείραμα"]],
  ["Διαθέσιμος χρόνος", ["Μισή ώρα", "Μία ώρα", "Δύο ώρες"]]
] as const

const questions = [
  "Πώς ταξιδεύει ένας σπόρος μακριά από το φυτό του;",
  "Ποια έντομα επισκέπτονται τα άνθη και τι αναζητούν;",
  "Σε τι μοιάζουν οι νευρώσεις δύο διαφορετικών φύλλων;"
]

export function decide(x: number[]): string {
  return x[1] === 1 ? "Ατελιέ βοτανικής" : "Περίπατος στον κήπο"
}

function Flower() {
  return <svg viewBox="0 0 220 166" aria-hidden="true">
    <circle cx="119" cy="93" r="77" fill="#efe9c9"/>
    <path d="M92 174Q134 120 125 61M103 155Q89 115 56 92M107 154Q137 111 178 107" fill="none" stroke="#286246" strokeWidth="3"/>
    <path fill="#357554" d="M97 139Q85 79 21 79Q41 131 97 139M129 128Q187 148 210 83Q164 87 129 128"/>
    <path fill="#79a16b" d="M119 110Q77 97 82 48Q120 64 119 110M99 164Q59 135 20 154Q61 179 99 164"/>
    <path d="M31 86L96 138M130 128L199 92M87 61L118 108" stroke="#e1e9be" fill="none"/>
    <g transform="translate(125 52) rotate(12)" fill="#e4774d">
      {Array.from({length:9},(_,i)=><ellipse key={i} cy="-25" rx="12" ry="23" transform={`rotate(${i*40})`}/>)}
      <circle r="19" fill="#843d2d"/><circle r="13" fill="#ffca55"/>
    </g>
  </svg>
}

export default function Studio() {
  const [values,setValues] = useState([0,0,0])
  const result = decide(values)
  const change = (field:number,option:number) =>
    values.map((v,i)=>i===field ? option : v)

  function alternative() {
    for (const [i,[,options]] of fields.entries()) {
      for (const [j,name] of options.entries()) {
        if (values[i] === j) continue
        const next = change(i,j)
        const answer = decide(next)
        if (answer !== result) return <button data-testid="alternative" onClick={()=>setValues(next)}>
          Δοκίμασε «{name}» → {answer}
        </button>
      }
    }
    return null
  }

  return <main className="garden" lang="el">
    <style>{`
      body{margin:0}
      .garden,.garden *{box-sizing:border-box}
      .garden{min-height:100svh;display:grid;place-items:center;padding:clamp(12px,4vw,48px);background:#edf1e8;color:#173f32;font:16px/1.5 system-ui,sans-serif}
      .garden article{width:min(100%,850px);min-width:0;background:#fffdf6;border:1px solid #d5dacb;border-radius:22px;box-shadow:0 16px 55px #183e3012;overflow:hidden}
      .garden header{position:relative;padding:36px 5% 30px;border-bottom:1px solid #d5dacb}
      .garden svg{position:absolute;bottom:0;right:4%;width:26%;max-height:100%;overflow:hidden}
      .garden small{font:bold 12px system-ui;letter-spacing:2px;color:#79522b}
      .garden h1,.garden h2{font:normal clamp(32px,5vw,54px)/1.15 Georgia,serif;margin:8px 0}
      .garden section{padding:28px 5%}
      .garden .choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
      .garden label,.garden summary{font-weight:600;font-size:15px}
      .garden select,.garden button{cursor:pointer;font:500 16px system-ui;color:inherit;border:1px solid #92a99a;background:white;border-radius:9px;min-height:46px;padding:10px 12px}
      .garden select{display:block;width:100%;margin-top:7px}
      .garden aside{background:#184e3d;color:#fffdf6;margin:26px 0 16px;border-radius:15px;padding:24px}
      .garden aside small{color:#d2e7b6}
      .garden h2{font-size:clamp(27px,4vw,39px);margin-bottom:20px}
      .garden aside button{border:0;background:#f8d78e;color:#253926}
      .garden footer{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
      .garden summary{padding:11px 0;cursor:pointer}
      .garden footer button{background:transparent}
      .garden button:hover,.garden select:hover{background:#e2edcf;color:#173f32}
      .garden summary:hover{text-decoration:underline}
      .garden :focus-visible{outline:3px solid #1460c4;outline-offset:3px}
      .garden aside :focus-visible{outline-color:white}
      @media(max-width:680px){
        .garden .choices{grid-template-columns:1fr;gap:12px}
        .garden header,.garden section{padding:20px 5%}
        .garden header{padding-right:30%}
        .garden svg{right:1%;width:30%}
        .garden aside{padding:17px;margin-top:18px}
        .garden footer{flex-wrap:wrap}
      }
    `}</style>
    <article>
      <header>
        <small>ΒΟΤΑΝΙΚΟΣ ΚΗΠΟΣ</small>
        <h1>Η τάξη ανθίζει</h1>
        Επίλεξε ξενάγηση για την τάξη σου.
        <Flower/>
      </header>
      <section>
        <div className="choices">
          {fields.map(([label,options],i)=><label key={label}>{label}
            <select data-testid={`f${i}`} value={values[i] ?? 0}
              onChange={e=>setValues(change(i,Number(e.target.value)))}>
              {options.map((name,j)=><option key={name} value={j}>{name}</option>)}
            </select>
          </label>)}
        </div>
        <aside>
          <small>ΠΡΟΤΕΙΝΟΜΕΝΗ ΞΕΝΑΓΗΣΗ</small>
          <h2 data-testid="answer" aria-live="polite">{result}</h2>
          {alternative()}
        </aside>
        <footer>
          <details>
            <summary>Ερώτηση για την τάξη</summary>
            {questions[values[0] ?? 0]}
          </details>
          <button data-testid="reset" onClick={()=>setValues([0,0,0])}>Επαναφορά</button>
        </footer>
      </section>
    </article>
  </main>
}
