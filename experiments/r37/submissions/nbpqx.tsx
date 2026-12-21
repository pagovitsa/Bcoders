"use client"

import { useId, useState } from 'react'

const fields: [string, string[]][] = [
  ['Υλικό', ['Βαμβάκι', 'Μαλλί', 'Λινό']],
  ['Μέγεθος', ['Μικρό', 'Μεσαίο', 'Μεγάλο']],
  ['Σχέδιο', ['Ριγέ', 'Μονόχρωμο', 'Εμπριμέ']]
]

// Οι σημειώσεις αφορούν μόνο το παζάρι.
export function decide(_x: number[]): string {
  return 'Ελεύθερη χρήση'
}

export default function Studio() {
  const id = useId()
  const [x, set] = useState([0, 0, 0])
  const [color, dye] = useState(0)
  const answer = decide(x)
  const change = (i: number, j: number) => x.map((n,k) => i === k ? j : n)
  const alt = fields.flatMap(([label, options],i) =>
    options.flatMap((name,j) => {
      if (j === x[i]) return []
      const next = change(i,j)
      const result = decide(next)
      return result === answer ? [] : [{label, name, next, result}]
    })
  )[0]
  const weave = x[0] === 1 ? 5 : x[0] === 2 ? 3 : 2
  const thread = (a: number) =>
    `repeating-linear-gradient(${a}deg,#fff2 0 1px,transparent 1px ${weave}px)`
  const motif = x[2] === 0
    ? 'repeating-linear-gradient(90deg,#ffedcf 0 7px,transparent 7px 18px)'
    : x[2] === 1 ? 'none' : 'radial-gradient(circle,#692e38 2px,#ffdb97 3px 6px,transparent 7px)'

  return <main className="sew">
    <style>{`
      .sew,.sew *{box-sizing:border-box}
      .sew{max-width:820px;margin:4vw auto;padding:clamp(16px,5vw,44px);
        background:#fcf8ef;color:#243f3d;border:1px solid #e8dfd1;
        border-radius:24px;font:16px/1.45 system-ui,sans-serif}
      .sew header,.sew footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .sew header b{color:#93402f;font-size:14px;letter-spacing:.04em}
      .sew button,.sew select{cursor:pointer;font:inherit;color:inherit;
        background:#fffefa;border:1px solid #867e70;border-radius:10px;padding:10px 14px;min-height:44px}
      .sew button{font-size:14px;font-weight:600}
      .sew button:hover,.sew select:hover{background:#ffefd8}
      .sew :focus-visible{outline:3px solid #1e6494;outline-offset:3px}
      .sew h1{font:normal clamp(30px,6vw,54px)/1.12 Georgia,serif;margin:22px 0 8px;letter-spacing:-.03em}
      .sew p{margin:0;color:#505e55}
      .sew section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));
        margin:26px 0;gap:24px}
      .sew label{display:block;font-size:14px;font-weight:650;margin-bottom:5px}
      .sew select{display:block;width:100%}
      .sew select+label{margin-top:16px}
      .sew figure{margin:0;display:grid;justify-items:center;align-content:center;
        background:radial-gradient(#cec5b6 1px,transparent 1px) 0 0/14px 14px,#f3ecdf;
        border-radius:16px;padding:14px}
      .sew .cloth{width:100%;height:174px;display:grid;place-items:center}
      .sew .cloth span{display:block;transform:rotate(-7deg);border-radius:4px;
        outline:2px dashed #472c26ad;outline-offset:-8px;box-shadow:2px 6px 9px #55332038}
      .sew footer{border-radius:15px;background:#224945;color:#fff9e9;
        outline:1px dashed #e6d3ac;outline-offset:-7px;padding:24px}
      .sew footer b{display:block;font:normal clamp(23px,4vw,36px)/1.3 Georgia,serif;margin-top:3px}
      .sew footer small{color:#ffdaaa;font-size:14px}
      .sew footer button{color:#243f3d}
    `}</style>
    <header>
      <b>Εργαστήρι ραπτικής</b>
      <button type="button" data-testid="reset" onClick={() => {set([0,0,0]); dye(0)}}>Επαναφορά</button>
    </header>
    <h1>Δεύτερη βελονιά</h1>
    <p>Διάλεξε τα χαρακτηριστικά του υφάσματος που δωρίστηκε.</p>
    <section aria-label="Χαρακτηριστικά και δείγμα">
      <div>{fields.map(([label, options],i) =>
        <div key={label} style={{marginTop:i ? 16 : 0}}>
          <label htmlFor={id+i}>{label}</label>
          <select id={id+i} data-testid={'f'+i} value={x[i]}
            onChange={e => set(change(i,Number(e.target.value)))}>
            {options.map((name,j) => <option key={name} value={j}>{name}</option>)}
          </select>
        </div>
      )}</div>
      <figure aria-label="Ενδεικτικό δείγμα υφάσματος">
        <div className="cloth" aria-hidden="true">
          <span style={{
            width:['50%','68%','85%'][x[1] ?? 0],
            height:[92,120,143][x[1] ?? 0],
            backgroundColor:['#c25942','#34736c','#565088'][color],
            backgroundImage:[thread(0),thread(90),motif].join(','),
            backgroundSize:'auto,auto,24px 24px'
          }}/>
        </div>
        <button type="button" onClick={() => dye((color+1)%3)}>Άλλο χρώμα δείγματος</button>
      </figure>
    </section>
    <footer>
      <div>
        <small>Πρόταση αξιοποίησης</small>
        <b data-testid="answer" aria-live="polite">{answer}</b>
      </div>
      {alt && <button type="button" data-testid="alternative" onClick={() => set(alt.next)}>
        Δοκίμασε {alt.name} ({alt.label}) για {alt.result}
      </button>}
    </footer>
  </main>
}
