"use client"

import { useState } from "react"

const fields = [
  ["Είδος πρόβας", ["Ανάγνωση", "Κίνηση", "Τραγούδι"]],
  ["Σκηνικά", ["Κανένα", "Φορητά", "Ογκώδη"]],
  ["Σύνθεση", ["Δύο ηθοποιοί", "Μικρή ομάδα", "Όλος ο θίασος"]]
] as const

export function decide(_x: number[]): string {
  return "Πράσινη αίθουσα"
}

function alternative(x: number[]) {
  const room = decide(x)
  for (const [i, [label, options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = x.slice()
      next[i] = j
      const result = decide(next)
      if (room !== result) return { label, option, next, result }
    }
  }
}

function Stage() {
  return <svg viewBox="0 0 300 160" aria-hidden="true">
    <path fill="#206052" d="M66 138V89a84 84 0 0 1 168 0v49Z"/>
    <path fill="#347464" d="M88 138V90a62 62 0 0 1 124 0v48Z"/>
    <path fill="#ffe1a3" opacity=".22" d="M153 14 67 132h166L160 14Z"/>
    <ellipse cx="150" cy="135" rx="131" ry="15" fill="#0b302b"/>
    <ellipse cx="150" cy="131" rx="83" ry="8" fill="#f3cf86"/>
    <g fill="#e9b377">
      <path d="M13 8h85Q73 79 31 89Q47 107 49 137H13ZM287 8h-85q25 71 67 81-16 18-18 48h36Z"/>
      <path d="m150 50 5 21 17 5-17 5-5 21-5-21-17-5 17-5Z" fill="#fff5c9"/>
    </g>
    <path fill="none" stroke="#975335" strokeWidth="2" d="M41 8Q39 60 23 89Q32 109 33 137M69 8Q53 67 23 89M259 8q2 52 18 81-9 20-10 48M231 8q16 59 46 81M13 89h18m238 0h18"/>
    <path stroke="#f4d296" strokeWidth="5" d="M7 7h286"/>
  </svg>
}

const initial = [0, 0, 0]

export default function Studio() {
  const [x, setX] = useState(initial)
  const [saved, save] = useState<number[] | null>(null)
  const alt = alternative(x)
  const same = saved?.every((v, i) => v === x[i])
  return <main className="troupe" lang="el">
    <style>{`
      .troupe,.troupe *{box-sizing:border-box}
      .troupe{background:#f4efe4;color:#163f35;min-height:100svh;padding:clamp(12px,4vw,48px);display:grid;place-items:center;font:16px/1.45 Arial,sans-serif;overflow-wrap:anywhere}
      .troupe article{width:min(100%,850px);min-width:0}
      .troupe header{display:flex;align-items:center;gap:12px;color:#903e28;font:bold 13px Arial;letter-spacing:2px}
      .troupe header:after{content:"";flex:1;height:1px;background:#cdbfa8}
      .troupe h1{font:normal clamp(31px,6vw,58px)/1.1 Georgia,serif;margin:16px 0 26px;letter-spacing:-.03em}
      .troupe section{display:grid;grid-template-columns:1fr 1fr;border-radius:16px;overflow:hidden;background:#fffcf5;box-shadow:0 12px 35px #49372615,0 0 0 1px #ded6c6}
      .troupe section>div{min-width:0;padding:clamp(20px,4vw,38px)}
      .troupe label{display:block;font-weight:bold;font-size:15px;margin-bottom:18px}
      .troupe select,.troupe button{font:inherit;color:inherit;cursor:pointer;border-radius:7px;min-height:44px}
      .troupe select{width:100%;margin-top:5px;padding:10px 12px;border:1px solid #aaae9e;background:#fff;font:normal 16px Arial}
      .troupe button{background:transparent;border:1px solid currentColor;padding:8px 13px;font-size:14px;font-weight:bold}
      .troupe .keep{background:#913d29;color:white;border-color:#913d29}
      .troupe button:hover{text-decoration:underline;text-underline-offset:3px}
      .troupe :focus-visible{outline:3px solid #c9561d;outline-offset:3px}
      .troupe .room{background:#123f37;color:#fff6dd;text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:14px}
      .troupe svg{width:min(100%,285px);margin-bottom:8px}
      .troupe small{font-weight:bold;letter-spacing:2px;color:#fad29b}
      .troupe strong{font:normal clamp(28px,4vw,38px)/1.15 Georgia,serif}
      .troupe footer,.troupe .actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
      .troupe footer{margin-top:18px;font-size:15px}
      .troupe footer span{flex:1 1 250px}
      @media(max-width:670px){
        .troupe section{grid-template-columns:minmax(0,1fr)}
        .troupe svg{width:140px;margin:0}
        .troupe .room{gap:7px}
        .troupe h1{margin:12px 0 18px}
        .troupe label{margin-bottom:12px}
      }
    `}</style>
    <article>
      <header>✦ ΒΙΒΛΙΟ ΘΙΑΣΟΥ</header>
      <h1>Πού κάνουμε πρόβα;</h1>
      <section>
        <div>
          {fields.map(([name, options], i) =>
            <label key={name}>{name}
              <select data-testid={"f"+i} value={x[i]} onChange={e => {
                const next = x.slice()
                next[i] = Number(e.target.value)
                setX(next)
              }}>
                {options.map((v, j) => <option key={v} value={j}>{v}</option>)}
              </select>
            </label>
          )}
          <div className="actions">
            <button type="button" className="keep" onClick={() => save(x)}>
              {same ? "Κρατήθηκε ✓" : saved ? "Αντικατάσταση" : "Κράτησε την πρόβα"}
            </button>
            <button type="button" data-testid="reset" onClick={() => setX(initial)}>Επαναφορά</button>
          </div>
        </div>
        <div className="room">
          <Stage/>
          <small>ΧΩΡΟΣ ΠΡΟΒΑΣ</small>
          <strong aria-live="polite" data-testid="answer">{decide(x)}</strong>
          {alt && <button type="button" data-testid="alternative" onClick={() => setX(alt.next)}>
            Άλλαξε {alt.label} σε {alt.option} για {alt.result}
          </button>}
        </div>
      </section>
      {saved && <footer>
        <span><b>Πρόβα στη μνήμη</b><br/>
          {fields.map(([, opts], i) => opts[saved[i]!]).join(" · ")}
        </span>
        <button type="button" onClick={() => setX(saved)}>Φόρτωση</button>
        <button type="button" onClick={() => save(null)}>Αφαίρεση</button>
      </footer>}
    </article>
  </main>
}
