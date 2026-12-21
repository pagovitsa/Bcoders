"use client"

import { useId, useState } from "react"

const fields = [
  ["Είδος", ["Ποίηση", "Κόμικς", "Πεζογραφία"]],
  ["Κοινό", ["Ενήλικες", "Έφηβοι", "Παιδιά"]],
  ["Σήμανση", ["Καμία", "Πρόταση", "Νέα έκδοση"]]
] as const
const start = [0, 0, 0]

export function decide(_x: number[]): string {
  return "Ράφι συλλογής"
}

function change(x: number[], field: number, value: number) {
  return x.map((n, i) => i === field ? value : n)
}

function alternative(x: number[], answer: string) {
  for (const [i, [label, options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = change(x, i, j)
      const result = decide(next)
      if (result !== answer) return { next, label, option, result }
    }
  }
}

export default function Studio() {
  const id = useId()
  const [book, setBook] = useState(start)
  const [count, setCount] = useState(0)
  const answer = decide(book)
  const alt = alternative(book, answer)
  return <main className="stacks" lang="el">
    <style>{`
      body{margin:0}
      .stacks,.stacks *{box-sizing:border-box}
      .stacks{min-height:100svh;background:#f6f1e5;color:#193e37;font:16px/1.5 system-ui,sans-serif;padding:clamp(24px,8vh,92px) 5vw;overflow-wrap:anywhere}
      .stacks article{max-width:870px;margin:auto}
      .stacks header,.stacks footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 16px}
      .stacks header{border-top:4px double;padding-top:12px}
      .stacks small{font:bold 12px/1.5 system-ui;letter-spacing:.13em}
      .stacks h1,.stacks h2{font:normal clamp(34px,6.6vw,72px)/1.15 Georgia,serif;letter-spacing:-.03em;margin:20px 0 28px}
      .stacks section{display:grid;grid-template-columns:1fr 1.12fr;background:#fffdf6;border:1px solid #c8c4b5;border-radius:8px;box-shadow:0 6px 0 #e7e0ce}
      .stacks section>div{padding:clamp(18px,4vw,40px);min-width:0}
      .stacks label{display:block;font-weight:650;font-size:15px;margin-bottom:6px}
      .stacks select,.stacks button{font:inherit;min-height:46px;color:inherit;cursor:pointer;border-radius:5px}
      .stacks select{padding:0 12px;border:1px solid #88988c;width:100%;margin-bottom:20px;background:#fff}
      .stacks button{background:none;border:0;text-decoration:underline;text-underline-offset:4px;padding:4px 0;font-weight:600}
      .stacks button:hover{text-decoration-thickness:3px}
      .stacks :focus-visible{outline:3px solid #c75729;outline-offset:3px}
      .stacks .ticket{background:#163f38;color:#fff9e6;border-radius:6px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
      .ticket h2{font-size:clamp(30px,4vw,43px);margin:7px 0 26px}
      .ticket small{color:#efd69d}
      .ticket button{background:#f8cc79;color:#183931;padding:10px 18px;text-decoration:none;width:100%}
      .ticket button:hover{background:#ffdf9f}
      .ticket :focus-visible{outline-color:white}
      .stacks footer{margin-top:22px;border-bottom:1px solid #bfbbaa;padding-bottom:10px}
      .stacks footer strong{font: bold 22px Georgia; margin-left:6px}
      .stacks svg{width:162px;max-width:100%;height:auto;margin-bottom:24px}
      @media(max-width:640px){
        .stacks section{grid-template-columns:100%}
        .stacks svg{width:105px;margin-bottom:12px}
        .stacks h1{margin:14px 0 18px}
        .stacks select{margin-bottom:12px}
      }
    `}</style>
    <article>
      <header><small>ΒΙΒΛΙΟΘΗΚΗ</small><span>Ταξινόμηση βιβλίων</span></header>
      <h1>Το επόμενο ράφι</h1>
      <section>
        <div>
          {fields.map(([label, options], i) => <div key={label}>
            <label htmlFor={id+i}>{label}</label>
            <select id={id+i} data-testid={"f"+i} value={book[i]}
              onChange={e => setBook(change(book, i, Number(e.target.value)))}>
              {options.map((o, j) => <option value={j} key={o}>{o}</option>)}
            </select>
          </div>)}
          <button type="button" data-testid="reset" onClick={() => setBook(start)}>Επαναφορά επιλογών</button>
        </div>
        <div className="ticket">
          <svg viewBox="0 0 180 110" aria-hidden="true">
            <path fill="#ee976f" d="M22 21h29v78H22z"/>
            <path fill="#eac674" d="M55 6h21v93H55z"/>
            <path fill="#97c4ac" d="M80 34h27v65H80z"/>
            <path fill="#fff1cd" d="M109 19l21-7 28 80-21 7z"/>
            <path fill="none" stroke="#163f38" strokeWidth="3" d="M28 34h17M28 40h17M65 19v55M86 84h15M86 89h15M118 30l11-4M137 83l11-4"/>
            <circle cx="36" cy="82" r="6" fill="#163f38"/>
            <path stroke="#fff1cd" strokeWidth="4" d="M6 103h168"/>
          </svg>
          <small>ΘΕΣΗ ΒΙΒΛΙΟΥ</small>
          <h2 data-testid="answer" aria-live="polite">{answer}</h2>
          <button type="button" onClick={() => setCount(n => n+1)}>Τοποθέτησα το βιβλίο</button>
        </div>
      </section>
      {alt && <button type="button" data-testid="alternative" onClick={() => setBook(alt.next)}>
        {alt.label} · {alt.option} → {alt.result}
      </button>}
      <footer>
        <span role="status">Βιβλία που τοποθετήθηκαν <strong>{count}</strong></span>
        {count > 0 && <button type="button" onClick={() => setCount(n => Math.max(0,n-1))}>Αναίρεση τελευταίου</button>}
      </footer>
    </article>
  </main>
}
