"use client"

import { useState } from "react"

const fields = [
  ["Ημέρα παραλαβής", "Πέμπτη", "Παρασκευή", "Σάββατο"],
  ["Προέλευση", "Μέλη", "Μαθήματα", "Συνεργάτες"],
  ["Παρτίδα", "Μικρή", "Μεσαία", "Μεγάλη"]
] as const

const slots = ["Δευτέρα βράδυ", "Δευτέρα πρωί", "Τρίτη πρωί", "Τρίτη βράδυ"] as const

function rule([d = 0, s = 0, n = 0]: number[]) {
  if (s === 1 && n > 0) return 2
  if (d > 0 && n < 2) return 3
  if (d < 2 && s < 2) return 1
  return 0
}

export function decide(x: number[]): string {
  return slots[rule(x)]
}

const reasons = [
  "Ισχύει η προεπιλογή, καθώς η παρτίδα δεν καλύπτεται από ειδικό κανόνα.",
  "Χαμηλή προτεραιότητα · Έργα μελών ή μαθημάτων που έφτασαν Πέμπτη ή Παρασκευή.",
  "Υψηλή προτεραιότητα · Οι μεσαίες και μεγάλες παρτίδες μαθημάτων υπερισχύουν ανεξάρτητα από την ημέρα.",
  "Μεσαία προτεραιότητα · Μικρή ή μεσαία παρτίδα με παραλαβή Παρασκευή ή Σάββατο."
]

function change(x: number[], i: number, j: number) {
  return x.map((v, k) => k === i ? j : v)
}

function alternative(x: number[]) {
  for (const [i, field] of fields.entries()) {
    for (const [j, option] of field.slice(1).entries()) {
      if (x[i] === j) continue
      const next = change(x, i, j)
      const answer = decide(next)
      if (answer !== decide(x)) return { next, option, answer, label: field[0] }
    }
  }
}

export default function Studio() {
  const [x, set] = useState([0, 0, 0])
  const alt = alternative(x)
  return <main className="kiln" lang="el">
    <style>{`
      body{margin:0;background:#f6f1e7}
      .kiln,.kiln *{box-sizing:border-box}
      .kiln{max-width:820px;margin:auto;padding:clamp(24px,8vh,92px) 5%;font:16px/1.5 system-ui,sans-serif;color:#39271f;overflow-wrap:anywhere}
      .kiln small{font-size:12px;letter-spacing:.11em;font-weight:700;color:#963c22}
      .kiln h1{font:normal clamp(34px,6vw,58px)/1.1 Georgia,serif;letter-spacing:-.04em;margin:10px 0 28px}
      .kiln header{border-top:1px solid #cabab0;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:10px 0}
      .kiln button,.kiln summary,.kiln select{cursor:pointer;font:inherit;color:inherit}
      .kiln button{background:none;border:none;color:#943819;min-height:44px;padding:0;text-decoration:underline;text-underline-offset:4px}
      .kiln button:hover,.kiln summary:hover{color:#5f2412}
      .kiln :focus-visible{outline:3px solid #14756d;outline-offset:3px}
      .kiln section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr));gap:16px}
      .kiln label{font-size:14px;font-weight:600}
      .kiln select{display:block;width:100%;margin-top:7px;background:#fffcf6;border:1px solid #907a69;border-radius:8px;padding:12px;font-size:16px;font-weight:400}
      .kiln article{display:flex;align-items:center;justify-content:space-between;margin:26px 0 6px;padding:20px clamp(18px,4vw,36px);background:#632d21;color:#fff7e9;border-radius:16px;min-height:148px}
      .kiln strong{display:block;font:normal clamp(28px,5vw,43px)/1.2 Georgia,serif;margin-top:8px}
      .kiln svg{width:29%;flex:none;max-width:162px}
      .kiln details{padding:10px 0 14px;border-bottom:1px solid #cabab0;margin-bottom:18px}
      .kiln summary{line-height:2;font-weight:600}
      .kiln .try{display:block;text-align:left;padding:8px 0}
      @media(max-width:480px){.kiln svg{width:24%}.kiln article{font-size:14px}}
    `}</style>
    <small>ΕΡΓΑΣΤΗΡΙΟ ΚΕΡΑΜΙΚΗΣ</small>
    <h1>Η βάρδια του πηλού</h1>
    <header>
      <b>Στοιχεία παρτίδας</b>
      <button data-testid="reset" onClick={() => set([0, 0, 0])}>Επαναφορά</button>
    </header>
    <section>
      {fields.map(([label, ...options], i) =>
        <label key={label}>{label}
          <select aria-label={label} data-testid={"f" + i} value={x[i]}
            onChange={e => set(change(x, i, Number(e.target.value)))}>
            {options.map((o, j) => <option key={o} value={j}>{o}</option>)}
          </select>
        </label>
      )}
    </section>
    <article>
      <div>Ψήσιμο επόμενης εβδομάδας
        <strong data-testid="answer" aria-live="polite">{decide(x)}</strong>
      </div>
      <svg viewBox="0 0 160 120" aria-hidden="true">
        <circle cx="108" cy="33" r="24" fill="#ffc375"/>
        <path fill="#de7954" d="M37 9h43q-17 24 6 40c29 20 9 50-1 60H33C14 84 11 63 32 49Q55 33 37 9"/>
        <path fill="none" stroke="#632d21" strokeWidth="4" d="M43 24h31M43 32h31M24 64l17 12 17-12 17 12 17-12M23 85h71"/>
        <path fill="#ffe1ae" d="M69 72h84q-4 22-27 31v6H95v-6Q74 97 69 72"/>
        <path stroke="#de7954" strokeWidth="3" d="M74 81h74"/>
        <path stroke="#ffc375" d="M8 110h145"/>
      </svg>
    </article>
    <details>
      <summary>Γιατί αυτός ο κύκλος;</summary>
      {reasons[rule(x)]}
      <div>Αν ισχύουν πολλοί κανόνες, εφαρμόζεται εκείνος με την υψηλότερη προτεραιότητα.</div>
    </details>
    {alt && <>
      <small>ΔΟΚΙΜΗ ΑΛΛΑΓΗΣ</small>
      <button className="try" data-testid="alternative" onClick={() => set(alt.next)}>
        {alt.label} · {alt.option} → {alt.answer}
      </button>
    </>}
  </main>
}
