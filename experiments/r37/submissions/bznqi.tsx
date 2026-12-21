"use client"

import { useState } from "react"

const fields = [
  ["Υλικό", "Βαμβάκι", "Μαλλί", "Λινό"],
  ["Μέγεθος", "Μικρό", "Μεσαίο", "Μεγάλο"],
  ["Σχέδιο", "Ριγέ", "Μονόχρωμο", "Εμπριμέ"]
] as const

export function decide(x: number[]): string {
  const [fiber, size, pattern] = x
  if (fiber !== 1 && pattern !== 2) return "Πάνινες τσάντες"
  if (fiber !== 0 && size !== 0) return "Μαξιλαροθήκες"
  return "Ελεύθερη χρήση"
}

function alternative(x: number[], answer: string) {
  for (const [i, [label, ...options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (answer !== result) return { label, option, next, result }
    }
  }
}

const shades = ["#a63d30", "#376494", "#8d5a10"]
const prints = [
  "repeating-linear-gradient(90deg,#ffefd8 0 7px,transparent 7px 16px,#ffefd8 16px 18px,transparent 18px 24px)",
  "none",
  "radial-gradient(circle,#ffe1ae 20%,transparent 21%) 0 0/24px 24px,radial-gradient(circle,#fff8eb 11%,transparent 12%) 12px 12px/24px 24px"
]

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const [shade, setShade] = useState(0)
  const answer = decide(x)
  const alt = alternative(x, answer)
  return (
    <main className="sew">
      <style>{`
        .sew,.sew *{box-sizing:border-box}
        .sew{background:#f7f1e5;color:#173c36;padding:clamp(14px,5vw,64px);font:16px/1.45 system-ui,sans-serif;min-height:100svh}
        .sew article{max-width:760px;margin:auto}
        .sew header{display:flex;align-items:center;gap:14px;font-weight:700;color:#943e2d;font-size:13px;letter-spacing:.08em}
        .sew header:before{content:"";width:34px;height:34px;background:conic-gradient(from 45deg,#b04a35 25%,#efb672 0 50%,#24534a 0 75%,#efb672 0) 0 0/50% 50%}
        .sew h1{font:normal clamp(30px,6vw,58px)/1.15 Georgia,serif;letter-spacing:-.03em;margin:16px 0 8px}
        .sew p{margin:0 0 24px;color:#475d54}
        .sew .panel{display:grid;grid-template-columns:1fr 1.1fr;background:#fffdf8;border-radius:20px;box-shadow:0 6px 26px #50351b10,0 0 0 1px #e1d8c6}
        .sew section{padding:clamp(18px,4vw,36px);min-width:0}
        .sew label{display:block;font-weight:650;font-size:14px;margin-bottom:16px}
        .sew button,.sew select{color:inherit;cursor:pointer;font:inherit;border:none}
        .sew select{display:block;width:100%;margin-top:5px;border:1px solid #9faea2;background:white;border-radius:9px;padding:11px;font-size:16px;font-weight:450}
        .sew button{background:none;text-decoration:underline;text-underline-offset:4px;padding:8px 0;font-size:14px}
        .sew button:hover{opacity:.83}
        .sew :focus-visible{outline:3px solid #dd8029;outline-offset:3px}
        .sew .idea{background:#18473e;border-radius:18px;color:#fff9ec;text-align:center;outline:1px dashed #aec3a6;outline-offset:-9px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:9px}
        .sew h2{margin:0;font:normal clamp(24px,4vw,35px)/1.15 Georgia,serif;overflow-wrap:anywhere}
        .sew .sample{width:100%;margin-top:11px}
        .sew .sample span{display:block;height:86px;margin:0 auto 15px;box-shadow:0 4px 8px #081c1b66;transform:rotate(-4deg);outline:1px dashed #452e22aa;outline-offset:-6px}
        .sew .sample span:before{content:"";display:block;height:100%;background:repeating-linear-gradient(#280f091a 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,#ffffff22 0 1px,transparent 1px 3px)}
        .sew .swap{display:block;width:100%;background:#f2e3ca;border-radius:12px;padding:15px;margin-top:18px;text-decoration:none;font-size:16px;overflow-wrap:anywhere}
        .sew .swap:hover{background:#ead2ab;opacity:1}
        @media(max-width:620px){
          .sew .panel{grid-template-columns:100%}
          .sew label{margin-bottom:10px}
          .sew .sample span{height:45px;max-width:210px}
          .sew .idea{gap:4px;padding:22px 15px}
        }
      `}</style>
      <article>
        <header>ΕΡΓΑΣΤΗΡΙ ΡΑΠΤΙΚΗΣ</header>
        <h1>Δεύτερη βελονιά</h1>
        <p>Διάλεξε τα χαρακτηριστικά του υφάσματος που δωρίστηκε.</p>
        <div className="panel">
          <section aria-label="Ύφασμα">
            {fields.map(([label, ...options], i) => (
              <label key={label}>{label}
                <select data-testid={"f" + i} value={x[i]} onChange={e => {
                  const next = [...x]
                  next[i] = Number(e.target.value)
                  setX(next)
                }}>
                  {options.map((name, j) => <option key={name} value={j}>{name}</option>)}
                </select>
              </label>
            ))}
            <button type="button" data-testid="reset" onClick={() => {
              setX([0, 0, 0])
              setShade(0)
            }}>↺ Επαναφορά επιλογών</button>
          </section>
          <section className="idea" aria-label="Πρόταση">
            <small>Προτεινόμενη χρήση</small>
            <h2 data-testid="answer" aria-live="polite">{answer}</h2>
            <button type="button" className="sample" onClick={() => setShade((shade + 1) % shades.length)}>
              <span style={{
                background: prints[x[2] ?? 0],
                backgroundColor: shades[shade],
                width: 58 + 18 * (x[1] ?? 0) + "%"
              }} />
              Αλλαγή χρώματος δείγματος
            </button>
          </section>
        </div>
        {alt && <button type="button" data-testid="alternative" className="swap" onClick={() => setX(alt.next)}>
          Δοκίμασε {alt.label.toLowerCase()} «{alt.option}» → <strong>{alt.result}</strong>
        </button>}
      </article>
    </main>
  )
}
