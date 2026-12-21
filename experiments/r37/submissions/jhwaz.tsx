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

function replace(x: number[], i: number, value: number) {
  return x.map((n, k) => k === i ? value : n)
}

function alternative(x: number[]) {
  for (const [i, field] of fields.entries()) {
    for (const [j, option] of field.slice(1).entries()) {
      if (j === x[i]) continue
      const next = replace(x, i, j)
      const answer = decide(next)
      if (answer !== decide(x)) return { next, answer, option, label: field[0] }
    }
  }
}

export default function Studio() {
  const [x, set] = useState([0, 0, 0])
  const [color, tint] = useState(0)
  const alt = alternative(x)
  return <main className="sew">
    <style>{`
    .sew,.sew *{box-sizing:border-box}
    .sew{background:#f6f1e7;color:#173f39;min-height:100svh;padding:clamp(18px,7vh,80px) 4%;font:16px/1.45 Arial,sans-serif}
    .sew article{max-width:780px;margin:auto}
    .sew header,.sew footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .sew small{font:bold 12px Arial;letter-spacing:1.6px}
    .sew header small{color:#993c27}
    .sew h1{font: bold clamp(29px,5vw,47px)/1.2 Georgia,serif;letter-spacing:-.04em;margin:4px 0}
    .sew button,.sew select{cursor:pointer;font:inherit;color:inherit;background:transparent;border:0}
    .sew button{font-weight:bold;font-size:14px;padding:10px 0;text-decoration:underline;text-underline-offset:4px}
    .sew button:hover{color:#992e17}
    .sew :focus-visible{outline:3px solid #185bb0;outline-offset:3px}
    .sew section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:26px;margin:22px 0;background:#fffefa;padding:clamp(16px,4vw,36px);border:1px solid #ded5c7;border-radius:20px;box-shadow:0 10px 26px #49310c0c}
    .sew label{display:block;font-weight:bold;font-size:15px;margin-bottom:16px}
    .sew label:last-child{margin:0}
    .sew select{display:block;width:100%;font-size:17px;font-weight:400;background:#fff;border:1px solid #97a69f;border-radius:9px;padding:13px;margin-top:6px}
    .sew select:hover{border-color:#173f39}
    .sew aside{display:grid;grid-template-rows:1fr auto;text-align:center;border-radius:13px;background:repeating-linear-gradient(#84684512 0 1px,transparent 1px 14px),repeating-linear-gradient(90deg,#84684512 0 1px,transparent 1px 14px),#f6efe3}
    .sew aside button{display:grid;justify-items:center;align-content:center;gap:17px;padding:24px 0 15px}
    .sew i{display:block;height:95px;transform:rotate(-6deg);box-shadow:1px 4px 6px #4e291934;outline:1.5px dashed white;outline-offset:-7px;background-size:22px 22px}
    .sew i:after{content:"";display:block;height:100%;background:repeating-linear-gradient(90deg,#fff2 0 1px,transparent 1px 3px),repeating-linear-gradient(#0001 0 1px,transparent 1px 3px)}
    .sew aside div{padding:21px 8px;background:#174940;color:white;outline:1px dashed #a3c4b8;outline-offset:-7px;border-radius:11px}
    .sew strong{display:block;font:bold clamp(21px,3vw,27px) Georgia,serif;margin-top:5px}
    .sew footer{border-top:2px dashed #cabdab;padding-top:16px}
    .sew footer button{text-decoration:none;padding:12px 15px;background:#f2ded1;border-radius:10px;color:#82331d}
    .sew footer button:hover{background:#ebcbb9}
    `}</style>
    <article>
      <header>
        <div><small>ΔΩΡΕΕΣ ΥΦΑΣΜΑΤΩΝ</small><h1>Δεύτερη βελονιά</h1></div>
        <button data-testid="reset" onClick={() => {set([0,0,0]); tint(0)}}>↺ Επαναφορά</button>
      </header>
      <section>
        <div>
          {fields.map(([name, ...options], i) => <label key={name}>
            {name}
            <select data-testid={`f${i}`} value={x[i]}
              onChange={e => set(replace(x, i, Number(e.target.value)))}>
              {options.map((option, j) => <option key={option} value={j}>{option}</option>)}
            </select>
          </label>)}
        </div>
        <aside>
          <button onClick={() => tint((color+1)%3)}>
            <i aria-hidden="true" style={{
              width:["48%","63%","79%"][x[1] ?? 0],
              backgroundColor:["#bf5033","#19656a","#60476c"][color],
              backgroundImage:[
                "linear-gradient(90deg,#ffeec7 30%,transparent 30% 82%,#ffeec7 82% 90%,transparent 90%)",
                "none",
                "radial-gradient(#ffeec7 24%,transparent 26%),radial-gradient(at top left,#ffbc78 13%,transparent 14%)"
              ][x[2] ?? 0]
            }}/>
            Άλλο χρώμα δείγματος
          </button>
          <div>
            <small>ΠΡΟΤΑΣΗ ΡΑΠΤΙΚΗΣ</small>
            <strong data-testid="answer" aria-live="polite">{decide(x)}</strong>
          </div>
        </aside>
      </section>
      {alt && <footer>
        <b>Δοκίμασε άλλη επιλογή</b>
        <button data-testid="alternative" onClick={() => set(alt.next)}>
          {alt.label} · {alt.option} → {alt.answer}
        </button>
      </footer>}
    </article>
  </main>
}
