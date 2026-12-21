"use client"

import { useState } from "react"

const fields = [
  ["Μορφή έργου", "Μονή λήψη", "Δίπτυχο", "Σειρά"],
  ["Κατάσταση λεζάντας", "Έτοιμη", "Πρόχειρη", "Απούσα"],
  ["Υλικό υποβολής", "Ψηφιακό αρχείο", "Εκτύπωση", "Και τα δύο"]
] as const

export function decide(x: number[]): string {
  if (x[1] === 2) return "Αίτημα λεζάντας"
  if (x[0] && x[2]) return "Έλεγχος διάταξης"
  if (x[1] === 1) return "Επιμέλεια κειμένου"
  return "Αρχείο έκθεσης"
}

function alternative(x: number[]) {
  const current = decide(x)
  for (const [i, field] of fields.entries()) {
    for (const [j, option] of field.slice(1).entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (current !== result) return { next, option, result }
    }
  }
}

const start = [0, 0, 0]

export default function Studio() {
  const [x, setX] = useState(start)
  const [dark, setDark] = useState(false)
  const alt = alternative(x)
  const mat = dark ? "#172828" : "#f6f2e9"
  return (
    <main className="salon">
      <style>{`
        body{margin:0}
        .salon,.salon *{box-sizing:border-box}
        .salon{min-height:100vh;padding:clamp(16px,6vw,88px) 5%;background:#e8e5db;color:#172828;font:16px/1.5 Arial,sans-serif}
        .salon article{max-width:870px;margin:auto;border-top:3px solid;padding-top:18px}
        .salon small{font:bold 12px/1.5 Arial;letter-spacing:.13em;text-transform:uppercase;color:#923a23}
        .salon h1{font:normal clamp(33px,6vw,64px)/1.15 Georgia,serif;letter-spacing:-.04em;margin:10px 0 28px}
        .salon .sheet{display:grid;grid-template-columns:1fr 1.1fr;background:#fffefa;box-shadow:0 12px 30px #49372112}
        .salon .sheet>div{padding:clamp(20px,4vw,40px);min-width:0}
        .salon label{display:block;font-weight:bold;font-size:15px}
        .salon label span{font:14px monospace;color:#923a23;margin-right:10px}
        .salon button,.salon select{font:inherit;cursor:pointer;color:inherit;min-height:44px}
        .salon select{display:block;width:100%;margin:7px 0 24px;padding:10px;background:#fffefa;border:1px solid #838c84;border-radius:4px;font:normal 16px Arial}
        .salon button{border:0;background:none;text-decoration:underline;text-underline-offset:4px;padding:0}
        .salon button:hover{color:#943b20}
        .salon :focus-visible{outline:3px solid #0072bd;outline-offset:3px}
        .salon .print{background:#f6f2e9}
        .salon figure{padding:18px;margin:0;border:1px solid #948f82}
        .salon svg{display:block;width:100%}
        .salon .print label{display:flex;align-items:center;gap:8px;cursor:pointer;min-height:44px;font-size:14px;font-weight:400;margin-bottom:12px}
        .salon input{accent-color:#172828;width:18px;height:18px;margin:0}
        .salon strong{display:block;font: bold clamp(22px,3vw,30px)/1.2 Georgia,serif;margin:5px 0 16px}
        .salon .try{display:block;background:#203d39;color:white;width:100%;text-align:left;text-decoration:none;padding:12px 16px;border-radius:4px}
        .salon .try:hover{background:#89361f;color:white}
        @media(max-width:680px){.salon .sheet{grid-template-columns:100%}.salon select{margin-bottom:14px}.salon h1{margin-bottom:18px}}
      `}</style>
      <article>
        <small>Φωτογραφική έκθεση · Υποδοχή</small>
        <h1>Πριν από το κάδρο</h1>
        <div className="sheet">
          <div>
            {fields.map(([title, ...options], i) => (
              <label key={title}>
                <span aria-hidden="true">0{i + 1}</span>{title}
                <select aria-label={title} data-testid={"f" + i} value={x[i]}
                  onChange={e => {
                    const next = [...x]
                    next[i] = Number(e.target.value)
                    setX(next)
                  }}>
                  {options.map((name, j) => <option key={name} value={j}>{name}</option>)}
                </select>
              </label>
            ))}
            <button type="button" data-testid="reset" onClick={() => {
              setX(start)
              setDark(false)
            }}>Επαναφορά επιλογών</button>
          </div>
          <div className="print">
            <figure style={{background: mat}}>
              <svg viewBox="0 0 360 112" role="img" aria-label="Δείγμα ανάρτησης με τοπίο">
                <path fill="#efb78d" d="M0 0H360V112H0Z"/>
                <circle cx="231" cy="38" r="26" fill="#fffae3"/>
                <path fill="#bf5639" d="M0 87L96 23L195 77L360 30V112H0Z"/>
                <path fill="#396c67" d="M0 96L142 52L192 68L298 26L360 61V112H0Z"/>
                <path fill="#112e32" d="M0 61L164 98L360 59V112H0Z"/>
                {x[0] !== 0 && <path stroke={mat} strokeWidth="9"
                  d={x[0] === 1 ? "M180 0V112" : "M120 0V112M240 0V112"}/>}
              </svg>
            </figure>
            <label><input type="checkbox" checked={dark}
              onChange={e => setDark(e.target.checked)}/>Σκούρο πασπαρτού</label>
            <small>Προορισμός έργου</small>
            <strong data-testid="answer" aria-live="polite">{decide(x)}</strong>
            {alt && <button className="try" type="button" data-testid="alternative"
              onClick={() => setX(alt.next)}>
              Δοκίμασε «{alt.option}» → {alt.result}
            </button>}
          </div>
        </div>
      </article>
    </main>
  )
}
