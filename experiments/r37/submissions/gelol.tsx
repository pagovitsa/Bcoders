"use client"

import { useState } from "react"

const fields = [
  ["Τιράζ", "Μικρό", "Μεσαίο", "Μεγάλο"],
  ["Εργασία", "Δίπλωμα", "Κοπή", "Διάτρηση"],
  ["Υλικό", "Χαρτόνι", "Χαρτί γραφής", "Ιλουστρασιόν"]
] as const

export function decide(x: number[]): string {
  return x[0] === 0 ? "Πάγκος χειρός" : "Αυτόματη γραμμή"
}

function alternative(x: number[]) {
  for (const [i, [label, ...options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = x.slice()
      next[i] = j
      const answer = decide(next)
      if (answer !== decide(x)) return { next, label, option, answer }
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const [checked, setChecked] = useState(false)
  const alt = alternative(x)
  function change(next: number[]) {
    setX(next)
    setChecked(false)
  }
  return <main className="press" lang="el">
    <style>{`
      .press,.press *{box-sizing:border-box}
      .press{min-height:100svh;padding:clamp(20px,7vw,100px) 5%;color:#191c23;background:#edece6;font:16px/1.45 Arial,sans-serif}
      .press article{max-width:900px;margin:auto}
      .press header,.press section,.press footer{display:flex;align-items:center;justify-content:space-between;gap:14px}
      .press header{border-bottom:2px solid;padding-bottom:14px}
      .press small{font:bold 13px/1.45 monospace;letter-spacing:.1em}
      .press i{width:18px;height:18px;flex:none;border-radius:50%;background:#151824;box-shadow:-14px 0 #fcd420,-28px 0 #ef377c,-42px 0 #03b3d5;margin-left:42px}
      .press h1{font:700 clamp(38px,7vw,78px)/1.07 Georgia,serif;letter-spacing:-.05em;margin:.48em 0}
      .press form{background:#fffef9;padding:clamp(16px,4vw,36px);border:1px solid;box-shadow:4px 4px #191c23}
      .press .inputs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-bottom:26px}
      .press .inputs label{font-weight:bold;display:block}
      .press .inputs label:before{content:"";display:inline-block;width:10px;height:10px;background:#03b3d5;margin-right:8px}
      .press .inputs div:nth-child(2) label:before{background:#ef377c}
      .press .inputs div:last-child label:before{background:#fcd420}
      .press button,.press select{font:inherit;color:inherit;cursor:pointer;min-height:46px}
      .press select{width:100%;margin-top:8px;background:white;border:1px solid #676869;padding:10px;border-radius:3px}
      .press button{border:0;background:none;text-decoration:underline;text-underline-offset:4px;padding:8px 0}
      .press button:hover{color:#972554}
      .press :focus-visible{outline:3px solid #0064cd;outline-offset:3px}
      .press section{color:white;background:#191c23;padding:clamp(16px,3vw,30px)}
      .press strong{display:block;color:#ffdf40;font:bold clamp(26px,4.6vw,48px)/1.18 Georgia,serif;margin-top:8px;letter-spacing:-.025em}
      .press svg{width:20%;max-width:128px}
      .press .try{display:block;text-align:left;margin:10px 0 16px}
      .press footer{flex-wrap:wrap;border-top:1px dashed #7e7d77;padding-top:12px}
      .press footer label{display:flex;align-items:center;gap:10px;cursor:pointer;min-height:44px}
      .press input{flex:none;width:20px;height:20px;accent-color:#191c23;margin:0}
      @media(max-width:740px){.press .inputs{grid-template-columns:100%;gap:14px}}
      @media(max-width:500px){.press svg{display:none}.press footer{gap:4px}.press small{letter-spacing:.04em}}
    `}</style>
    <article>
      <header><small>ΤΥΠΟΓΡΑΦΕΙΟ / ΦΙΝΙΡΙΣΜΑ</small><i aria-hidden="true"/></header>
      <h1>Μετά το πιεστήριο</h1>
      <form onSubmit={e => e.preventDefault()}>
        <div className="inputs">
          {fields.map(([label, ...options], i) => <div key={label}>
            <label htmlFor={"press"+i}>{label}</label>
            <select id={"press"+i} data-testid={"f"+i} value={x[i]}
              onChange={e => {
                const next = x.slice()
                next[i] = Number(e.target.value)
                change(next)
              }}>
              {options.map((option,j) => <option value={j} key={option}>{option}</option>)}
            </select>
          </div>)}
        </div>
        <section>
          <div>
            <small>ΣΤΑΘΜΟΣ ΦΙΝΙΡΙΣΜΑΤΟΣ</small>
            <strong data-testid="answer" aria-live="polite">{decide(x)}</strong>
          </div>
          <svg aria-hidden="true" viewBox="0 0 120 86" stroke="#191c23" strokeWidth="2">
            <path fill="#03b3d5" d="M3 53L64 22 117 51 56 84Z"/>
            <path fill="#ef377c" d="M3 43L64 12 117 41 56 74Z"/>
            <path fill="#ffdf40" d="M3 33L64 2 117 31 56 64Z"/>
            <path strokeDasharray={x[1]===2?"2 4":"5 3"} d="M34 17L87 48"/>
          </svg>
        </section>
        {alt && <button className="try" type="button" data-testid="alternative" onClick={() => change(alt.next)}>
          Αλλαγή σε «{alt.option}» ({alt.label}) → {alt.answer}
        </button>}
        <footer>
          <label><input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)}/>
            Έλεγξα το πρώτο φύλλο αυτής της παρτίδας
          </label>
          <button type="button" data-testid="reset" onClick={() => change([0, 0, 0])}>Επαναφορά</button>
        </footer>
      </form>
    </article>
  </main>
}
