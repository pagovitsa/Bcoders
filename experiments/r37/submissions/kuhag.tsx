"use client"

import { useState } from 'react'

const fields = [
  {label:"Είδος πρόβας", options:["Ανάγνωση","Κίνηση","Τραγούδι"]},
  {label:"Σκηνικά", options:["Κανένα","Φορητά","Ογκώδη"]},
  {label:"Σύνθεση", options:["Δύο ηθοποιοί","Μικρή ομάδα","Όλος ο θίασος"]}
]

// Neither storage nor warm-up instructions affect room selection.
export function decide(_x: number[]): string {
  return "Πράσινη αίθουσα"
}

function replace(x:number[], i:number, j:number) {
  return x.map((v,k) => k === i ? j : v)
}

function alternative(x:number[], room:string) {
  for (const [i,f] of fields.entries()) {
    for (const [j,option] of f.options.entries()) {
      if (x[i] === j) continue
      const next = replace(x,i,j)
      const answer = decide(next)
      if (answer !== room) return {next,option,answer}
    }
  }
}

const initial = [0,0,0]

export default function Studio() {
  const [x,set] = useState(initial)
  const room = decide(x)
  const alt = alternative(x,room)
  return <main className="troupe" lang="el">
    <style>{`
    .troupe,.troupe *{box-sizing:border-box}
    .troupe{background:#f8f2e6;color:#401c2c;min-height:100svh;padding:clamp(16px,5vw,72px);font:16px/1.45 Arial,sans-serif;color-scheme:light}
    .troupe article{max-width:870px;margin:auto}
    .troupe header,.troupe label{display:flex;align-items:center;gap:12px}
    .troupe header{border-bottom:1px solid #c9afa1;padding-bottom:12px;color:#76253c;letter-spacing:2px;font:bold 12px Arial}
    .troupe h1{font:normal clamp(31px,5.6vw,62px)/1.1 Georgia,serif;margin:.55em 0}
    .troupe section{display:grid;grid-template-columns:1fr 1fr;gap:clamp(20px,5vw,60px);align-items:start}
    .troupe label{font-weight:bold;margin:0 0 7px}
    .troupe small{font:bold 12px monospace;color:#892844}
    .troupe select,.troupe button,.troupe summary{font:inherit;color:inherit;cursor:pointer;border-radius:8px}
    .troupe select{width:100%;margin-bottom:20px;padding:12px;border:1px solid #aa9289;background:#fffcf6}
    .troupe button{background:none;border:none;padding:9px 2px;color:#81223e;text-decoration:underline;text-underline-offset:4px}
    .troupe aside{text-align:center;background:#531930;color:#fff4dc;border-radius:18px;padding:24px 18px;box-shadow:0 6px 0 #361321}
    .troupe svg{display:block;width:180px;max-width:100%;margin:0 auto 18px}
    .troupe strong{display:block;font:normal clamp(24px,3vw,34px)/1.2 Georgia,serif;margin-top:8px}
    .troupe details{border-top:1px dashed #dba097;margin-top:22px;padding-top:20px}
    .troupe summary{background:#ffd096;color:#451326;padding:11px;font-weight:bold}
    .troupe p{margin:16px 0 0;user-select:all}
    .troupe :is(select,button,summary):hover{box-shadow:0 0 0 2px #c66751}
    .troupe :focus-visible{outline:3px solid #126057;outline-offset:4px}
    .troupe summary:focus-visible{outline-color:white}
    @media(max-width:670px){
      .troupe section{grid-template-columns:100%}
      .troupe select{margin-bottom:13px}
      .troupe svg{width:108px;margin-bottom:10px}
      .troupe aside{padding:16px}
    }
    `}</style>
    <article>
      <header><span aria-hidden="true">✦</span> ΠΡΟΓΡΑΜΜΑ ΘΙΑΣΟΥ</header>
      <h1>Πού κάνουμε πρόβα;</h1>
      <section>
        <div>
          {fields.map((f,i) => <div key={f.label}>
            <label htmlFor={"f"+i}><small aria-hidden="true">0{i+1}</small>{f.label}</label>
            <select id={"f"+i} data-testid={"f"+i} value={x[i]}
              onChange={e => set(replace(x,i,Number(e.target.value)))}>
              {f.options.map((o,j) => <option key={o} value={j}>{o}</option>)}
            </select>
          </div>)}
          <button type="button" data-testid="reset" onClick={()=>set(initial)}>Επαναφορά επιλογών</button>
          {alt && <button type="button" data-testid="alternative" onClick={()=>set(alt.next)}>
            Δοκίμασε {alt.option} για {alt.answer}
          </button>}
        </div>
        <aside>
          <svg aria-hidden="true" viewBox="0 0 200 126" fill="#ffce88">
            <path d="M5 119V8Q100-4 195 8V119Z" fill="#30142b"/>
            <path d="M100 18 42 110H158Z" fill="#ffcf88" opacity=".16"/>
            <ellipse cx="100" cy="110" rx="58" ry="7"/>
            <path d="M100 37Q100 66 77 66Q100 66 100 95Q100 66 123 66Q100 66 100 37"/>
            {[0,1].map(n=><g key={n} transform={n?"translate(200) scale(-1 1)":""}>
              <path d="M5 116V8L99 3Q84 54 28 71Q44 87 37 116Z" fill="#bc4254"/>
              <path d="M14 116Q16 90 23 71Q55 50 68 8M27 116Q31 93 23 71Q37 44 38 8" stroke="#81203c" fill="none" strokeWidth="6"/>
              <path d="M6 9Q56 74 101 5L101 2Z" fill="#e3615f"/>
              <path d="M5 71H31M3 121H101" stroke="#ffce88" strokeWidth="4"/>
            </g>)}
          </svg>
          Χώρος πρόβας
          <strong aria-live="polite" data-testid="answer">{room}</strong>
          <details>
            <summary>Δελτίο πρόβας</summary>
            <p>{room} · {fields[0]?.options[x[0]!] } · {fields[2]?.options[x[2]!]} · Σκηνικά — {fields[1]?.options[x[1]!]}</p>
          </details>
        </aside>
      </section>
    </article>
  </main>
}
