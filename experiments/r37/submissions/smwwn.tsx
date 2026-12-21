"use client"

import { useState } from "react"

const fields = [
  ["Μορφή έργου", ["Μονή λήψη", "Δίπτυχο", "Σειρά"]],
  ["Κατάσταση λεζάντας", ["Έτοιμη", "Πρόχειρη", "Απούσα"]],
  ["Υλικό υποβολής", ["Ψηφιακό αρχείο", "Εκτύπωση", "Και τα δύο"]]
] as const

const routes = [
  "Αρχείο έκθεσης", "Έλεγχος διάταξης", "Επιμέλεια κειμένου", "Αίτημα λεζάντας"
] as const

function route([form, caption, media]: number[]) {
  if (caption === 2) return 3
  if (form && media) return 1
  if (caption === 1) return 2
  return 0
}

export function decide(x: number[]): string {
  return routes[route(x)]
}

const reasons = [
  "Η λεζάντα είναι έτοιμη και δεν απαιτείται έλεγχος διάταξης.",
  "Η εκτύπωση περιλαμβάνει πολλές λήψεις. Η διάταξη προηγείται της επιμέλειας.",
  "Η λεζάντα χρειάζεται επιμέλεια και δεν εκκρεμεί έλεγχος διάταξης.",
  "Λείπει η λεζάντα. Ζητήστε την πρώτα από τον φωτογράφο."
]

function suggest(x: number[]) {
  for (const [i, [field, options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (result !== decide(x)) return { field, option, next, result }
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const alt = suggest(x)
  return <main className="folio">
    <style>{`
      .folio,.folio *{box-sizing:border-box}
      .folio{--ink:#172e2b;--red:#a83117;background:#f6f3eb;color:var(--ink);font:16px/1.45 Arial,sans-serif;max-width:950px;margin:auto;padding:clamp(16px,4vw,48px)}
      .folio header,.folio button,.folio footer{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .folio header{border-bottom:1px solid;padding-bottom:15px;font-size:14px;font-weight:bold}
      .folio h1{font:normal clamp(31px,6vw,64px)/1.1 Georgia,serif;letter-spacing:-.04em;margin:.48em 0 .58em}
      .folio button,.folio select{cursor:pointer;color:inherit;font:inherit;background:transparent;border:none;padding:0}
      .folio header button{color:var(--red)}
      .folio button:hover,.folio summary:hover{text-decoration:underline}
      .folio :focus-visible{outline:3px solid #1661d2;outline-offset:3px}
      .folio article{display:grid;grid-template-columns:1fr 1.12fr;gap:6%}
      .folio label{display:block;font-weight:bold;font-size:15px;margin-bottom:20px}
      .folio label span{font:14px monospace;color:var(--red);margin-right:12px}
      .folio select{display:block;width:100%;margin-top:7px;background:#fffdf7;border:1px solid #959e93;padding:12px;font:16px Arial,sans-serif;border-radius:4px}
      .folio select:hover{border-color:var(--ink)}
      .folio section{background:var(--ink);color:#fffdf5;padding:20px;align-self:start}
      .folio svg{width:100%;display:block;margin-bottom:18px}
      .folio small{font-weight:bold;letter-spacing:.08em;color:#ffb48c}
      .folio h2{font:normal clamp(23px,3vw,32px)/1.2 Georgia,serif;margin:5px 0 12px}
      .folio details{border-top:1px solid #72807c;font-size:15px}
      .folio summary{padding-top:12px;cursor:pointer}
      .folio footer{margin-top:24px;border-top:1px solid #b5b9ae;padding-top:18px;flex-wrap:wrap;font-size:14px}
      .folio footer button{background:#fffdf7;text-align:left;border:1px solid #b5b9ae;border-radius:4px;padding:12px 16px;flex-wrap:wrap}
      .folio footer b{color:var(--red)}
      @media(max-width:680px){.folio article{display:block}.folio label{margin-bottom:14px}.folio header{font-size:13px}.folio footer button{width:100%}}
    `}</style>
    <header>
      <span>◩　Φωτογραφική έκθεση</span>
      <button data-testid="reset" onClick={() => setX([0, 0, 0])}>↺ Επαναφορά</button>
    </header>
    <h1>Πριν από το κάδρο</h1>
    <article>
      <div>
        {fields.map(([name, options], i) => <label key={name}>
          <span aria-hidden="true">0{i + 1}</span>{name}
          <select aria-label={name} data-testid={`f${i}`} value={x[i]}
            onChange={e => setX(x.map((v, k) => k === i ? Number(e.target.value) : v))}>
            {options.map((opt, j) => <option key={opt} value={j}>{opt}</option>)}
          </select>
        </label>)}
      </div>
      <section>
        <svg viewBox="0 0 360 128" aria-hidden="true">
          <path fill="#f3c598" d="M0 0H360V128H0Z"/>
          <circle cx="248" cy="49" r="32" fill="#dc4820"/>
          <path fill="#ae7152" d="M0 61L78 25 139 60 162 56 226 81 360 47V128H0Z"/>
          <path fill="#52766b" d="M0 86L99 72 169 89 255 62 291 66 360 27V128H0Z"/>
          <path fill="#284742" d="M0 44L68 76 107 79 175 108 274 98 360 65V128H0Z"/>
          <path stroke="#172e2b" strokeWidth="8" d={x[0] === 2 ? "M120 0V128M240 0V128" : x[0] ? "M180 0V128" : ""}/>
        </svg>
        <small>Προορισμός συμμετοχής</small>
        <h2 data-testid="answer" aria-live="polite">{decide(x)}</h2>
        <details>
          <summary>Γιατί εδώ;</summary>
          <p>{reasons[route(x)]}</p>
        </details>
      </section>
    </article>
    {alt && <footer>
      <strong>Δοκιμή αλλαγής</strong>
      <button data-testid="alternative" onClick={() => setX(alt.next)}>
        <span>{alt.field} · {alt.option}</span>
        <b>→ {alt.result}</b>
      </button>
    </footer>}
  </main>
}
