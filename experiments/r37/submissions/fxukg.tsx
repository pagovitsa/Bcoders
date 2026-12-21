"use client"

import { useState } from "react"

const fields = [
  { label: "Τιράζ", options: ["Μικρό", "Μεσαίο", "Μεγάλο"] },
  { label: "Εργασία", options: ["Δίπλωμα", "Κοπή", "Διάτρηση"] },
  { label: "Υλικό", options: ["Χαρτόνι", "Χαρτί γραφής", "Ιλουστρασιόν"] }
]

export function decide(x: number[]): string {
  return x[0] === 0 ? "Πάγκος χειρός" : "Αυτόματη γραμμή"
}

function alternative(x: number[]) {
  for (const [i, field] of fields.entries()) {
    for (const [j, option] of field.options.entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const answer = decide(next)
      if (answer !== decide(x)) return { next, option, answer, field: field.label }
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const alt = alternative(x)
  return (
    <main className="press" lang="el">
      <style>{`
        .press,.press *{box-sizing:border-box}
        .press{background:#eeede7;color:#192431;min-height:100svh;padding:clamp(14px,5vw,68px);font:16px/1.5 system-ui,sans-serif}
        .press section{max-width:860px;margin:auto}
        .press header,.press footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
        .press header{border-top:3px solid;padding-top:14px}
        .press small{font:bold 13px/1.4 monospace;letter-spacing:1.6px}
        .press i{width:16px;height:16px;border-radius:50%;background:#192431;box-shadow:-20px 0 #faca21,-40px 0 #df3069,-60px 0 #00b3dc;margin-left:60px}
        .press h1{font:bold clamp(32px,5.6vw,58px)/1.08 Georgia,serif;letter-spacing:-.04em;margin:28px 0}
        .press article{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));box-shadow:0 6px 16px #1328490d}
        .press form,.press aside{padding:clamp(18px,4vw,36px);background:#fffefa;min-width:0}
        .press label{display:block;font-weight:650;margin-bottom:20px}
        .press label span{color:#57616d;font:14px monospace;margin-right:10px}
        .press select,.press button{font:inherit;cursor:pointer;min-height:44px;color:inherit}
        .press select{display:block;width:100%;margin-top:7px;background:white;padding:10px;border:1px solid #79818b;border-radius:5px;font-weight:400}
        .press button{border:0;background:none;text-decoration:underline;text-underline-offset:4px;padding:0}
        .press aside{background:#173882;color:white;display:flex;flex-direction:column;align-items:start}
        .press strong{font:bold clamp(26px,3.8vw,36px)/1.15 Georgia,serif;margin:10px 0 16px}
        .press svg{margin:0 0 22px}
        .press details{width:100%;border-top:1px dashed #adc0ee;padding:8px 0 16px}
        .press summary{cursor:pointer;line-height:2.6;font-weight:600}
        .press aside button{margin-top:auto;background:#ffe371;color:#182440;font-weight:600;text-align:left;width:100%;padding:13px 15px;border-radius:5px;text-decoration:none}
        .press aside button span{display:block;font-size:14px;font-weight:400}
        .press :is(button,select,summary):hover{box-shadow:0 0 0 2px currentColor}
        .press :focus-visible{outline:3px solid #ac2440;outline-offset:4px}
        .press aside :focus-visible{outline-color:white}
      `}</style>
      <section>
        <header><small>ΤΥΠΟΓΡΑΦΕΙΟ / ΦΙΝΙΡΙΣΜΑ</small><i aria-hidden="true" /></header>
        <h1>Μετά το πιεστήριο</h1>
        <article>
          <form onSubmit={e => e.preventDefault()}>
            {fields.map(({ label, options }, i) => (
              <label key={label}>
                <span aria-hidden="true">0{i+1}</span>{label}
                <select data-testid={`f${i}`} value={x[i]}
                  onChange={e => {
                    const next = [...x]
                    next[i] = Number(e.currentTarget.value)
                    setX(next)
                  }}>
                  {options.map((option, j) => <option key={option} value={j}>{option}</option>)}
                </select>
              </label>
            ))}
            <footer>
              <button type="button" data-testid="reset" onClick={() => setX([0,0,0])}>Επαναφορά επιλογών</button>
            </footer>
          </form>
          <aside>
            <svg width="106" height="70" viewBox="0 0 106 70" aria-hidden="true">
              <path d="M4 42l49 21 49-21M4 34l49 21 49-21" fill="none" stroke="white" strokeWidth="2"/>
              <path d="M4 25L53 4l49 21-49 21Z" fill="#ffe371"/>
              <path d="M28 14l50 22" stroke="#173882" strokeWidth="3" strokeDasharray={["4 2","none","2 4"][x[1] ?? 0]}/>
            </svg>
            <small>ΣΤΑΘΜΟΣ ΦΙΝΙΡΙΣΜΑΤΟΣ</small>
            <strong data-testid="answer" aria-live="polite">{decide(x)}</strong>
            <details>
              <summary>Γιατί αυτός ο σταθμός;</summary>
              {x[0] === 0
                ? "Το μικρό τιράζ περνά από τον πάγκο χειρός για κάθε εργασία και υλικό."
                : "Για αυτό το τιράζ ισχύει η προεπιλογή του τυπογραφείου."}
            </details>
            {alt && <button type="button" data-testid="alternative" onClick={() => setX(alt.next)}>
              <span>Δοκιμή αλλαγής · {alt.field}</span>
              {alt.option} → {alt.answer}
            </button>}
          </aside>
        </article>
      </section>
    </main>
  )
}
