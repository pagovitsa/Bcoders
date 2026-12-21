"use client"

import { useState } from "react"

const fields = [
  ["Υλικό", "Βαμβάκι", "Μαλλί", "Λινό"],
  ["Μέγεθος", "Μικρό", "Μεσαίο", "Μεγάλο"],
  ["Σχέδιο", "Ριγέ", "Μονόχρωμο", "Εμπριμέ"]
]
const start = [0, 0, 0]

export function decide(x: number[]): string {
  const [fiber, size] = x
  return (fiber === 1 || fiber === 2) && (size === 1 || size === 2)
    ? "Μαξιλαροθήκες" : "Ελεύθερη χρήση"
}

function alternative(x: number[]) {
  for (const [i, field] of fields.entries()) {
    for (const [j, label] of field.slice(1).entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const answer = decide(next)
      if (answer !== decide(x)) return { next, label, answer, field: field[0] }
    }
  }
}

function description(x: number[]) {
  return x.map((n,i) => fields[i]?.[n+1]).join(" · ")
}

export default function Studio() {
  const [x, setX] = useState(start)
  const [saved, save] = useState<number[] | null>(null)
  const alt = alternative(x)
  const [fiber = 0, size = 0, print = 0] = x
  const pattern = [
    "repeating-linear-gradient(90deg,#ffefd166 0 7px,transparent 7px 16px)",
    "none",
    "radial-gradient(circle,#fff1bc 2px,#7a2632 3px 5px,transparent 6px)"
  ]
  return <main className="sew" lang="el">
    <style>{styles}</style>
    <article>
      <header>
        <small><span aria-hidden="true">✂</span> Εργαστήριο ραπτικής</small>
        <h1>Δεύτερη βελονιά</h1>
        Διάλεξε τα χαρακτηριστικά του υφάσματος που πήρες ως δωρεά.
      </header>
      <div className="tabletop">
        <div className="choices">
          {fields.map(([name, ...options], i) =>
            <label key={name}>{name}
              <select aria-label={name} data-testid={"f"+i} value={x[i]}
                onChange={event => {
                  const next = [...x]
                  next[i] = Number(event.target.value)
                  setX(next)
                }}>
                {options.map((opt,j) => <option key={opt} value={j}>{opt}</option>)}
              </select>
            </label>)}
          <button data-testid="reset" onClick={() => setX(start)}>Επαναφορά επιλογών</button>
        </div>
        <section>
          <div className="fabric" aria-hidden="true" style={{
            width: (53+size*14)+"%",
            backgroundColor: ["#177470","#a44150","#ae702c"][fiber],
            backgroundImage: pattern[print]
          }}/>
          <small>Πρόταση για το κομμάτι</small>
          <h2 data-testid="answer" aria-live="polite">{decide(x)}</h2>
          {alt && <button className="swap" data-testid="alternative" onClick={() => setX(alt.next)}>
            Άλλαξε το πεδίο «{alt.field}» σε «{alt.label}» για να δεις την πρόταση «{alt.answer}»
          </button>}
        </section>
      </div>
      <footer>
        <button className="pin" onClick={() => save(x)}>
          {saved ? "Αντικατάσταση δείγματος" : "Κράτησε δείγμα"}
        </button>
        <div role="status">{saved ?
          <button onClick={() => setX(saved)}>Φόρτωσε το δείγμα «{description(saved)}»</button>
          : "Κράτησε τις επιλογές σου για να τις επαναφέρεις όσο δοκιμάζεις άλλα υφάσματα."}
        </div>
      </footer>
    </article>
  </main>
}

const styles = `
.sew,.sew *{box-sizing:border-box}
.sew{min-height:100svh;display:grid;place-items:center;padding:clamp(10px,4vw,48px);background:#f1ece2;color:#253c37;font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
.sew article{width:min(100%,850px);min-width:0;background:#fffdf7;border:1px solid #dcd5c6;padding:clamp(18px,4vw,46px);box-shadow:0 12px 40px #362c1510}
.sew small{color:#8f392d;font-weight:700;letter-spacing:.06em}
.sew header span{font-size:23px;vertical-align:middle;margin-right:6px}
.sew h1,.sew h2{font:normal clamp(31px,6vw,57px)/1.15 Georgia,serif;margin:6px 0 12px;letter-spacing:-.03em}
.sew h2{font-size:clamp(25px,4vw,34px)}
.sew .tabletop{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7%;margin:24px 0;border-block:1px dashed #b5ac99;padding:24px 0}
.sew label{display:block;font-weight:650;margin-bottom:14px}
.sew select,.sew button{font:inherit;color:inherit;cursor:pointer;border-radius:6px;max-width:100%;min-height:44px}
.sew select{display:block;width:100%;padding:8px 12px;background:white;border:1px solid #768580;font-weight:400;margin-top:5px}
.sew button{background:none;border:none;text-decoration:underline;text-underline-offset:4px;padding:5px 0;font-size:15px}
.sew .pin,.sew .swap{padding:10px 14px;text-decoration:none;background:#204f47;color:white}
.sew .swap{color:#204f47;border:1px solid;background:#fffcf4;margin-top:4px;font-size:14px}
.sew button:hover{background:#89372a;color:white}
.sew :focus-visible{outline:3px solid #b63d11;outline-offset:3px}
.sew section{background:#f4ebdc;text-align:center;padding:20px 14px;align-content:center}
.sew .fabric{height:110px;margin:6px auto 24px;transform:rotate(-5deg);background-size:32px 24px;outline:1px dashed #fff8df;outline-offset:-7px;box-shadow:6px 6px #ceac85,10px 11px #71371a20}
.sew footer{display:flex;align-items:center;gap:12px 20px;flex-wrap:wrap;font-size:14px}
.sew footer div{flex:1 1 270px}
@media(max-width:650px){.sew .tabletop{grid-template-columns:100%;gap:16px;margin:14px 0;padding:16px 0}.sew .fabric{height:62px;margin-bottom:15px}.sew label{margin-bottom:8px}}
`
