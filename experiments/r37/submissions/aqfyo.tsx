"use client"
import { useState } from "react"

const fields = [
  ["Ημέρα παραλαβής", "Πέμπτη", "Παρασκευή", "Σάββατο"],
  ["Προέλευση", "Μέλη", "Μαθήματα", "Συνεργάτες"],
  ["Παρτίδα", "Μικρή", "Μεσαία", "Μεγάλη"]
] as const

const slots = ["Δευτέρα βράδυ", "Δευτέρα πρωί", "Τρίτη πρωί", "Τρίτη βράδυ"] as const
const reasons = [
  "Δεν ισχύει ειδικός κανόνας. Χρησιμοποιείται ο συνήθης κύκλος.",
  "Χαμηλή προτεραιότητα για μέλη ή μαθήματα με παραλαβή Πέμπτη ή Παρασκευή.",
  "Υψηλή προτεραιότητα για μεσαίες ή μεγάλες παρτίδες μαθημάτων. Υπερισχύει κάθε άλλου κανόνα.",
  "Μέση προτεραιότητα για μικρές ή μεσαίες παρτίδες Παρασκευής ή Σαββάτου. Προηγείται του κανόνα χαμηλής προτεραιότητας."
]

function rule(x: number[]) {
  const [day, source, size] = x
  if (source === 1 && size !== 0) return 2
  if (day !== 0 && size !== 2) return 3
  if (day !== 2 && source !== 2) return 1
  return 0
}

export function decide(x: number[]): string {
  return slots[rule(x)]
}

function change(x: number[], field: number, value: number) {
  return x.map((n, i) => i === field ? value : n)
}

function alternative(x: number[]) {
  for (const [i, [label, ...options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = change(x, i, j)
      const answer = decide(next)
      if (answer !== decide(x)) return { next, label, option, answer }
    }
  }
}

const start = [0, 0, 0]

export default function Studio() {
  const [x, setX] = useState(start)
  const alt = alternative(x)
  return <main className="pottery">
    <style>{`
      .pottery{max-width:760px;margin:5vh auto;padding:clamp(16px,4vw,40px);background:#faf4ea;color:#302921;font:16px/1.5 system-ui,sans-serif;border-radius:22px}
      .pottery *{box-sizing:border-box}
      .pottery header,.pottery nav{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .pottery header{border-bottom:1px solid #d5c6b5;padding-bottom:24px;color:#903f25}
      .pottery h1,.pottery h2{color:#302921;margin:6px 0 0;font:normal clamp(30px,5vw,46px)/1.14 Georgia,serif;letter-spacing:-.03em}
      .pottery small{font-size:13px;font-weight:650;letter-spacing:.05em}
      .pottery svg{width:26%;flex:none}
      .pottery nav{margin:18px 0 12px}
      .pottery h2{font-size:23px;margin:0}
      .pottery button,.pottery summary{cursor:pointer}
      .pottery button{font:600 14px/1.5 system-ui;color:#893b23;border:0;background:transparent;min-height:44px;padding:4px}
      .pottery button:hover,.pottery summary:hover{text-decoration:underline}
      .pottery :focus-visible{outline:3px solid #367ade;outline-offset:3px}
      .pottery section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr));gap:14px}
      .pottery label{font-size:14px;font-weight:600}
      .pottery select{display:block;width:100%;margin-top:6px;border:1px solid #a4917c;border-radius:9px;padding:12px;background:#fffdf9;font:normal 16px system-ui;color:#302921}
      .pottery article{margin-top:24px;background:#184640;color:#fffaf0;border-radius:14px;padding:20px}
      .pottery article div{font:normal clamp(26px,5vw,40px)/1.3 Georgia,serif;margin:4px 0 12px}
      .pottery details{border-top:1px solid #ffffff50;padding-top:12px;font-size:15px}
      .pottery summary{color:#ffdcac;font-weight:600}
      .pottery p{margin:8px 0 0}
      .pottery .try{display:block;width:100%;margin-top:12px;padding:13px;background:#f4e3d4;border-radius:10px}
      @media(max-width:480px){.pottery{margin:0 auto}.pottery nav{flex-wrap:wrap;gap:0}.pottery svg{width:22%}}
    `}</style>
    <header>
      <div><small>Εργαστήριο κεραμικής</small><h1>Η βάρδια του πηλού</h1></div>
      <svg viewBox="0 0 186 112" aria-hidden="true">
        <circle cx="128" cy="42" r="41" fill="#edb65f"/>
        <path fill="#bd5c38" d="M56 5h44c-20 46 45 39 5 101H51C11 44 76 51 56 5"/>
        <path fill="#184640" d="M95 60h84q-3 31-30 41v5h-24v-5q-27-10-30-41"/>
        <path d="M43 58q17 13 40 7m-40 4q17 13 40 7m23-8h62" fill="none" stroke="#faf4ea" strokeWidth="4"/>
        <path d="M6 80h58q0 17-17 26H23Q6 97 6 80" fill="#ebaa58"/>
      </svg>
    </header>
    <nav>
      <h2>Στοιχεία παρτίδας</h2>
      <button type="button" data-testid="reset" onClick={() => setX(start)}>↺ Επαναφορά</button>
    </nav>
    <section>
      {fields.map(([label, ...options], i) => <label key={label}>{label}
        <select data-testid={`f${i}`} value={x[i]} onChange={e => setX(change(x, i, Number(e.target.value)))}>
          {options.map((name, j) => <option key={name} value={j}>{name}</option>)}
        </select>
      </label>)}
    </section>
    <article>
      <small>Ψήσιμο · Επόμενη εβδομάδα</small>
      <div data-testid="answer" aria-live="polite">{decide(x)}</div>
      <details>
        <summary>Γιατί αυτός ο κύκλος;</summary>
        <p>{reasons[rule(x)]}</p>
      </details>
    </article>
    {alt && <button className="try" type="button" data-testid="alternative" onClick={() => setX(alt.next)}>
      {alt.label} · Δοκίμασε «{alt.option}» → {alt.answer}
    </button>}
  </main>
}
