"use client"

import { useState } from "react"

const fields = [
  ["Ημέρα παραλαβής", "Πέμπτη", "Παρασκευή", "Σάββατο"],
  ["Προέλευση", "Μέλη", "Μαθήματα", "Συνεργάτες"],
  ["Παρτίδα", "Μικρή", "Μεσαία", "Μεγάλη"],
] as const

function slot([day, source, size]: number[]) {
  if (source === 1 && (size === 1 || size === 2)) return 2
  if ((day === 1 || day === 2) && (size === 0 || size === 1)) return 3
  return 0
}

export function decide(x: number[]): string {
  return ["Δευτέρα βράδυ", "Δευτέρα πρωί", "Τρίτη πρωί", "Τρίτη βράδυ"][slot(x)]!
}

function suggest(x: number[]) {
  const current = decide(x)
  for (const [i, field] of fields.entries()) {
    for (const [j, option] of field.slice(1).entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (result !== current) return { next, result, option, label: field[0] }
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const other = suggest(x)
  const why = slot(x) === 2
    ? "Για μεσαίες και μεγάλες παρτίδες από μαθήματα, ο κανόνας των μαθημάτων υπερισχύει της ημέρας παραλαβής."
    : slot(x) === 3
    ? "Η παραλαβή έγινε Παρασκευή ή Σάββατο και η παρτίδα είναι μικρή ή μεσαία. Δεν ισχύει η εξαίρεση των μαθημάτων."
    : "Δεν ισχύει ειδικός κανόνας για αυτή την παρτίδα. Ισχύει ο βασικός κύκλος του εργαστηρίου."
  return (
    <main className="clay">
      <style>{`
        body{margin:0}
        .clay,.clay *{box-sizing:border-box}
        .clay{min-height:100vh;background:#f6f1e7;color:#2b302a;padding:clamp(16px,6vw,88px) 5%;font:16px/1.5 system-ui,sans-serif}
        .clay header,.clay section{max-width:860px;margin:auto;display:flex;align-items:center;gap:18px}
        .clay header{padding-bottom:28px}
        .clay small{font-weight:700;letter-spacing:.11em;font-size:12px;color:#903f25}
        .clay h1,.clay output{font:normal clamp(32px,5vw,56px)/1.13 Georgia,serif;letter-spacing:-.03em;margin:6px 0}
        .clay header svg{width:clamp(66px,13vw,132px);margin-left:auto;flex:none}
        .clay section{align-items:stretch;background:#fffcf6;border:1px solid #ded5c7;border-radius:22px;padding:10px;box-shadow:0 12px 36px #5634120c}
        .clay section>div,.clay article{flex:1;min-width:0;padding:clamp(16px,3vw,34px)}
        .clay label{display:block;font-weight:600;font-size:15px;margin-bottom:18px}
        .clay select,.clay button{font:inherit;font-size:16px;cursor:pointer;min-height:44px}
        .clay select{display:block;width:100%;margin-top:5px;padding:10px;background:white;color:#2b302a;border:1px solid #908577;border-radius:8px;font-weight:400}
        .clay button{border:0;background:none;color:#903f25;padding:0;text-decoration:underline;text-underline-offset:4px}
        .clay article{background:#193e37;color:#fff9ee;border-radius:14px;display:flex;flex-direction:column;justify-content:center}
        .clay article small{color:#f9c29d}
        .clay output{display:block;font-size:clamp(32px,4vw,44px);margin:12px 0 20px}
        .clay details{border-top:1px solid #ffffff50;padding:12px 0;font-size:15px}
        .clay summary{cursor:pointer;padding:8px 0}
        .clay article button{background:#ffd5b5;color:#422013;padding:12px 16px;text-decoration:none;text-align:left;border-radius:10px;margin-top:12px}
        .clay button:hover,.clay summary:hover{text-decoration:underline}
        .clay :focus-visible{outline:3px solid #a0431d;outline-offset:3px}
        .clay article :focus-visible{outline-color:#ffda8b}
        @media(max-width:740px){.clay section{flex-direction:column;gap:0}.clay header{padding-bottom:14px}.clay label{margin-bottom:10px}}
      `}</style>
      <header>
        <div>
          <small>ΕΡΓΑΣΤΗΡΙΟ ΚΕΡΑΜΙΚΗΣ</small>
          <h1>Η βάρδια του πηλού</h1>
          Κύκλος ψησίματος για την επόμενη εβδομάδα
        </div>
        <svg viewBox="0 0 128 112" aria-hidden="true">
          <circle cx="87" cy="40" r="37" fill="#edb65f"/>
          <path fill="#af4d30" d="M22 9h42v6C42 37 86 31 86 66q0 26-28 39H28Q1 92 1 66c0-35 43-29 21-51Z"/>
          <path d="M9 49q34 15 69 0M5 61q38 15 77 0M14 87q29 10 58 0" fill="none" stroke="#ffe0bd" strokeWidth="4"/>
          <path fill="#26574c" d="M63 63h64q-2 33-21 36v6H84v-6Q65 96 63 63"/>
        </svg>
      </header>
      <section aria-label="Επιλογή κύκλου">
        <div>
          {fields.map(([label, ...options], i) => (
            <label key={label}>{label}
              <select data-testid={`f${i}`} value={x[i]} onChange={e => {
                const next = [...x]
                next[i] = Number(e.currentTarget.value)
                setX(next)
              }}>
                {options.map((name, j) => <option key={name} value={j}>{name}</option>)}
              </select>
            </label>
          ))}
          <button type="button" data-testid="reset" onClick={() => setX([0, 0, 0])}>Επαναφορά επιλογών</button>
        </div>
        <article>
          <small>ΠΡΟΤΕΙΝΟΜΕΝΟ ΨΗΣΙΜΟ</small>
          <output data-testid="answer" aria-live="polite">{decide(x)}</output>
          <details>
            <summary>Γιατί αυτός ο κύκλος;</summary>
            {why}
          </details>
          {other && <button type="button" data-testid="alternative" onClick={() => setX(other.next)}>
            Αλλαγή σε «{other.option}» ({other.label})<br/>
            <strong>→ {other.result}</strong>
          </button>}
        </article>
      </section>
    </main>
  )
}
