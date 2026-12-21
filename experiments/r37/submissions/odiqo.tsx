"use client"

import { useId, useState } from "react"

const fields = [
  ["Υλικό", ["Βαμβάκι", "Μαλλί", "Λινό"]],
  ["Μέγεθος", ["Μικρό", "Μεσαίο", "Μεγάλο"]],
  ["Σχέδιο", ["Ριγέ", "Μονόχρωμο", "Εμπριμέ"]]
] as const

export function decide([fiber, size]: number[]): string {
  return (fiber === 1 || fiber === 2) && (size === 1 || size === 2)
    ? "Μαξιλαροθήκες" : "Ελεύθερη χρήση"
}

export default function Studio() {
  const id = useId()
  const [x, set] = useState([0, 0, 0])
  const [zoom, enlarge] = useState(false)
  const result = decide(x)
  const change = (i: number, v: number) => x.map((n,j) => i === j ? v : n)

  function alternative() {
    for (const [i,[label, options]] of fields.entries()) {
      for (const [v, name] of options.entries()) {
        if (x[i] === v) continue
        const next = change(i,v)
        const answer = decide(next)
        if (answer !== result) return (
          <button className="try" data-testid="alternative" onClick={() => set(next)}>
            Άλλαξε το {label} σε «{name}» για «{answer}» →
          </button>
        )
      }
    }
    return null
  }

  return <main className="sew" lang="el">
    <style>{`
      .sew,.sew *{box-sizing:border-box}
      .sew{margin:4vh auto;max-width:820px;background:#faf6ec;color:#203e37;
        border:1px solid #d6cebb;border-radius:20px;padding:clamp(16px,4vw,40px);
        font:16px/1.45 Arial,sans-serif;overflow-wrap:anywhere;color-scheme:light}
      .sew small{display:flex;align-items:center;gap:12px;color:#913e29;
        font-weight:bold;letter-spacing:1.5px;font-size:12px}
      .sew small:before{content:"";width:28px;height:28px;flex:none;
        background:conic-gradient(from 45deg,#a8412e 25%,#efb975 0 50%,#346258 0 75%,#efb975 0) 0 0/50% 50%}
      .sew h1{font: bold clamp(28px,5vw,44px)/1.1 Georgia,serif;letter-spacing:-.03em;
        margin:12px 0 24px;color:inherit}
      .sew section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));
        gap:24px;border-top:2px dashed #c9c1ab;padding-top:24px}
      .sew label{display:block;font-size:15px;font-weight:bold;margin:0 0 6px}
      .sew button,.sew select{font:inherit;color:inherit;cursor:pointer;min-height:44px}
      .sew select{width:100%;margin-bottom:14px;padding:10px 12px;border:1px solid #878a78;
        background:#fffefa;border-radius:8px}
      .sew button{background:none;border:none;padding:6px 0;text-decoration:underline;
        text-underline-offset:4px;font-weight:bold;font-size:15px}
      .sew :is(button,select):hover{color:#8f301f}
      .sew :focus-visible{outline:3px solid #1559c0;outline-offset:3px}
      .sew article{background:#e8ebdf;text-align:center;padding:18px;border-radius:12px;
        display:flex;flex-direction:column;justify-content:center;align-items:center}
      .sew .cloth{width:100%;height:124px;border-radius:6px;padding:6px;
        background-color:#326460;box-shadow:0 3px 4px #203e3726;
        --print:linear-gradient(90deg,#ffefd166 25%,transparent 25% 40%,#fff5dc88 40% 45%,transparent 45%);
        background-image:var(--print),linear-gradient(#fff2 50%,#1111 50%),linear-gradient(90deg,#fff2 50%,#1111 50%);
        background-size:28px 28px,3px 3px,3px 3px}
      .sew [data-fiber="1"]{background-color:#923e30}
      .sew [data-fiber="2"]{background-color:#455a7a}
      .sew [data-print="1"]{--print:none}
      .sew [data-print="2"]{--print:radial-gradient(circle,#f1b772 10%,#fff2d6 11% 22%,transparent 23%)}
      .sew .cloth[aria-pressed=true]{background-size:60px 60px,7px 7px,7px 7px;height:180px}
      .sew .cloth span{display:flex;align-items:end;justify-content:end;height:100%;
        border:1px dashed #fffc;padding:7px}
      .sew .cloth b{background:#fffaf0;color:#203e37;padding:6px 10px;border-radius:6px;font-size:13px}
      .sew p{margin:20px 0 4px;font-size:14px}
      .sew strong{font:bold 26px/1.2 Georgia,serif}
      .sew .try{background:#203e37;color:white;padding:10px 14px;border-radius:8px;
        margin-top:16px;text-decoration:none}
      .sew .try:hover{background:#793522;color:white}
    `}</style>
    <small>ΕΡΓΑΣΤΗΡΙ ΡΑΠΤΙΚΗΣ</small>
    <h1>Δεύτερη βελονιά</h1>
    <section>
      <div>
        {fields.map(([label,options],i) => <div key={label}>
          <label htmlFor={id+i}>{label}</label>
          <select id={id+i} data-testid={"f"+i} value={x[i]}
            onChange={e => set(change(i,Number(e.target.value)))}>
            {options.map((name,v) => <option key={name} value={v}>{name}</option>)}
          </select>
        </div>)}
        <button data-testid="reset" onClick={() => {set([0,0,0]); enlarge(false)}}>
          Επαναφορά επιλογών
        </button>
      </div>
      <article>
        <button className="cloth" data-fiber={x[0]} data-print={x[2]}
          aria-pressed={zoom} onClick={() => enlarge(!zoom)}>
          <span><b>Μεγέθυνση δείγματος</b></span>
        </button>
        <p>Πρόταση για τη δωρεά</p>
        <strong data-testid="answer" aria-live="polite">{result}</strong>
        {alternative()}
      </article>
    </section>
  </main>
}
