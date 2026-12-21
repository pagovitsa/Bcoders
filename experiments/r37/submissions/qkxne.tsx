"use client"

import { useState } from "react"

const fields = [
  ["Θέμα μαθήματος", "Σπόροι", "Άνθη", "Φύλλα"],
  ["Τρόπος μάθησης", "Παρατήρηση", "Σκίτσο", "Πείραμα"],
  ["Διαθέσιμος χρόνος", "Μισή ώρα", "Μία ώρα", "Δύο ώρες"]
] as const

// Οι σημειώσεις της έκθεσης δεν ορίζουν κανόνες ξενάγησης.
export function decide(_x: number[]): string {
  return "Περίπατος στον κήπο"
}

function Flower() {
  return <svg viewBox="0 0 320 180" aria-hidden="true">
    <path d="M167 177Q188 136 162 71M172 167Q126 109 79 103M176 145Q209 98 264 90" fill="none" stroke="#abd58b" strokeWidth="3"/>
    <path fill="#abd58b" d="M169 164Q148 89 51 98Q95 158 169 164M179 136Q185 67 276 79Q244 123 179 136"/>
    <path fill="#639d74" d="M167 163Q96 168 85 120ZM179 136Q245 144 261 88Z"/>
    {Array.from({length:10},(_,i)=>
      <ellipse key={i} cx="160" cy="27" rx="13" ry="28" fill="#fff5db" transform={`rotate(${i*36} 160 65)`}/>
    )}
    <circle cx="160" cy="65" r="21" fill="#ffb63f"/>
    <path fill="#ffce6d" d="M66 31q0 14 13 14Q66 45 66 59Q66 45 53 45Q66 45 66 31M237 14q0 19 17 19Q237 33 237 52Q237 33 220 33Q237 33 237 14"/>
    <g fill="#ff9466"><circle cx="40" cy="77" r="5"/><circle cx="279" cy="58" r="5"/><circle cx="253" cy="146" r="7"/></g>
  </svg>
}

export default function Studio() {
  const [x,set] = useState([0,0,0])
  const answer = decide(x)
  const change = (i:number,j:number) => x.map((n,k)=>i===k ? j : n)
  const alt = fields.flatMap(([, ...opts],i) =>
    opts.map((name,j)=>({name,next:change(i,j),skip:x[i]===j}))
  ).find(a=>!a.skip && decide(a.next)!==answer)

  return <main className="garden" lang="el">
    <style>{`
      .garden{background:#f7f6ec;color:#153f32;font:16px/1.5 system-ui,sans-serif;min-height:100svh;display:grid;align-content:center;padding:clamp(14px,4vw,60px)}
      .garden,.garden *{box-sizing:border-box}
      .garden article{width:min(920px,100%);margin:auto}
      .garden header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-bottom:1px solid #becbbd;padding-bottom:14px}
      .garden small{font-weight:750;font-size:12px;letter-spacing:.13em;text-transform:uppercase}
      .garden button,.garden select{font:inherit;color:inherit;cursor:pointer;border:1px solid #869e8b;border-radius:12px;background:transparent;padding:10px 16px}
      .garden button{font-size:14px;font-weight:600;border-radius:28px}
      .garden button:hover,.garden select:hover{background:#e8eedc}
      .garden :focus-visible{outline:3px solid #c65414;outline-offset:3px}
      .garden .pair{display:grid;grid-template-columns:1fr 1fr;gap:clamp(28px,6vw,88px);padding-top:clamp(20px,4vw,50px)}
      .garden h1,.garden h2{font:normal clamp(36px,5vw,56px)/1.12 Georgia,serif;letter-spacing:-.03em;margin:0 0 12px}
      .garden label{display:block;font-weight:650;margin-top:20px;font-size:15px}
      .garden select{display:block;width:100%;margin-top:7px;background:white;font:400 17px/1.5 system-ui;min-height:50px}
      .garden section{background:#154c3c;color:#fff9e7;border-radius:120px 120px 24px 24px;padding:26px clamp(16px,3vw,34px);align-self:start;text-align:center}
      .garden svg{display:block;width:min(100%,330px);margin:0 auto 20px}
      .garden h2{font-size:clamp(28px,3.3vw,39px);margin:10px 0 24px;text-wrap:balance}
      .garden section small{color:#ffce6d}
      .garden details{border-top:1px solid #729884;text-align:left;padding-top:12px}
      .garden summary{cursor:pointer;font-weight:650;padding:9px 0}
      .garden summary:focus-visible{outline-color:#ffce6d}
      @media(max-width:740px){.garden .pair{grid-template-columns:minmax(0,1fr)}.garden article{max-width:470px}.garden svg{width:172px}.garden section{padding-top:16px;border-radius:28px}.garden label{margin-top:12px}}
    `}</style>
    <article>
      <header>
        <small>Βοτανικός κήπος</small>
        <button type="button" data-testid="reset" onClick={()=>set([0,0,0])}>↺ Επαναφορά</button>
      </header>
      <div className="pair">
        <div>
          <h1>Η τάξη ανθίζει</h1>
          Σχεδίασε την ξενάγηση της τάξης σου.
          {fields.map(([label,...opts],i)=>
            <label key={label}>{label}
              <select aria-label={label} data-testid={`f${i}`} value={x[i] ?? 0}
                onChange={e=>set(change(i,Number(e.target.value)))}>
                {opts.map((name,j)=><option key={name} value={j}>{name}</option>)}
              </select>
            </label>
          )}
          {alt && <button type="button" data-testid="alternative" onClick={()=>set(alt.next)}>
            Δοκίμασε {alt.name} για {decide(alt.next)}
          </button>}
        </div>
        <section>
          <Flower/>
          <small>Προτεινόμενη ξενάγηση</small>
          <h2 data-testid="answer" aria-live="polite">{answer}</h2>
          <details>
            <summary>Αποστολή για την τάξη</summary>
            <div aria-live="polite">Βρείτε {2+(x[2] ?? 0)} {["σπόρους","άνθη","φύλλα"][x[0] ?? 0]}. {[
              "Ποιες διαφορές βλέπετε στο σχήμα τους;",
              "Σχεδιάστε τα περιγράμματά τους στο ίδιο χαρτί.",
              "Μαντέψτε το μήκος τους και ελέγξτε με έναν χάρακα."
            ][x[1] ?? 0]}</div>
          </details>
        </section>
      </div>
    </article>
  </main>
}
