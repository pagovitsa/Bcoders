"use client"

import { useState } from "react"

const fields = [
  ["Είδος πρόβας", ["Ανάγνωση", "Κίνηση", "Τραγούδι"]],
  ["Σκηνικά", ["Κανένα", "Φορητά", "Ογκώδη"]],
  ["Σύνθεση", ["Δύο ηθοποιοί", "Μικρή ομάδα", "Όλος ο θίασος"]]
] as const

// The call sheet and storage instructions do not affect room selection.
export function decide(_x: number[]): string {
  return "Πράσινη αίθουσα"
}

function alternative(x: number[]) {
  const current = decide(x)
  for (const [i, [, options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (j === x[i]) continue
      const next = [...x]
      next[i] = j
      const answer = decide(next)
      if (answer !== current) return { next, option, answer }
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const [start, setStart] = useState("")
  const [warm, setWarm] = useState("")
  const alt = alternative(x)
  return <main className="rep" lang="el">
    <style>{`
      .rep,.rep *{box-sizing:border-box}
      .rep{min-height:100vh;background:#f4eee5;color:#36232c;font:16px/1.45 system-ui,sans-serif;padding:clamp(10px,5vw,70px)}
      .rep article{margin:auto;max-width:860px;background:#fffcf6;border-radius:20px;box-shadow:0 12px 40px #44232217}
      .rep header{position:relative;background:#490e29;color:#fff4d8;border-radius:20px 20px 0 0;padding:34px 5%;overflow:hidden}
      .rep svg{position:absolute;height:100%;right:0;top:0}
      .rep small{font-weight:700;letter-spacing:.13em;color:#ffca81}
      .rep h1,.rep strong{font: bold clamp(29px,4.7vw,46px)/1.1 Georgia,serif;margin:10px 0 0}
      .rep section{display:grid;grid-template-columns:1fr 1.05fr;gap:6%;padding:5%}
      .rep label{display:block;font-weight:600;font-size:15px;margin-bottom:16px}
      .rep select,.rep input{display:block;width:100%;min-width:0;background:white;color:#36232c;border:1px solid #93827b;border-radius:8px;font:400 16px system-ui;padding:10px;margin-top:5px}
      .rep button{cursor:pointer;background:transparent;font:600 15px system-ui;color:#761636;min-height:44px;text-decoration:underline;text-underline-offset:4px;padding:4px;border:0}
      .rep button:hover{background:#ffeadf}
      .rep :focus-visible{outline:3px solid #185ead;outline-offset:3px}
      .rep aside{min-width:0;background:#e3efe4;border:1px solid #b5caba;color:#194234;padding:24px;border-radius:12px}
      .rep h2{font-size:15px;letter-spacing:.05em;margin:0 0 10px}
      .rep strong{display:block;font-size:clamp(26px,3.8vw,38px)}
      .rep p{font-size:15px;margin:12px 0}
      .rep hr{border:0;border-top:2px dashed #97b4a1;margin:22px 0}
      .rep aside label:last-child{margin-bottom:0}
      @media(max-width:720px){
        .rep section{grid-template-columns:minmax(0,1fr);gap:14px}
        .rep header{padding:22px 5%}
        .rep svg{height:44px;right:4%;top:8px}
        .rep h1{margin-top:17px}
        .rep aside{padding:18px}
        .rep label{margin-bottom:10px}
      }
    `}</style>
    <article>
      <header>
        <small>ΠΡΟΓΡΑΜΜΑ ΘΙΑΣΟΥ</small>
        <h1>Πού κάνουμε πρόβα;</h1>
        <svg aria-hidden="true" viewBox="0 0 220 140">
          <path fill="#ffc375" opacity=".18" d="M101 0 52 123H172L119 0Z"/>
          <ellipse cx="112" cy="122" rx="60" ry="9" fill="#ffc375" opacity=".6"/>
          <path fill="#ffd58d" d="m111 39 5 21 21 5-21 5-5 21-5-21-21-5 21-5Z"/>
          {[0,1].map(n=><g key={n} transform={n ? "translate(220 0) scale(-1 1)" : ""}>
            <path fill="#a52443" d="M0 0H107Q90 57 29 86L48 140H0Z"/>
            <path fill="#741531" d="M0 0H59Q52 55 18 86L23 140H0Z"/>
            <path stroke="#ffcb80" strokeWidth="3" fill="none" d="M0 91 31 85M0 96 33 90"/>
          </g>)}
        </svg>
      </header>
      <section>
        <div>
          {fields.map(([name, options], i) => <label key={name}>{name}
            <select data-testid={"f"+i} value={x[i] ?? 0} onChange={e=>{
              const next = [...x]
              next[i] = Number(e.target.value)
              setX(next)
            }}>
              {options.map((option,j)=><option key={option} value={j}>{option}</option>)}
            </select>
          </label>)}
          <button type="button" data-testid="reset" onClick={()=>{
            setX([0,0,0])
            setStart("")
            setWarm("")
          }}>↺ Επαναφορά</button>
        </div>
        <aside>
          <h2>Δελτίο πρόβας</h2>
          <strong aria-live="polite" data-testid="answer">{decide(x)}</strong>
          <p>{fields.map(([, options], i)=>options[x[i] ?? 0]).join(" · ")}</p>
          {alt && <button type="button" data-testid="alternative" onClick={()=>setX(alt.next)}>
            Επιλογή «{alt.option}» για {alt.answer}
          </button>}
          <hr/>
          <label>Ώρα έναρξης<input type="time" value={start} onChange={e=>setStart(e.target.value)}/></label>
          {x[0] === 2 && <label>Ώρα προθέρμανσης<input type="time" value={warm} onChange={e=>setWarm(e.target.value)}/></label>}
          {x[1] === 1 && <p>Μετά την πρόβα, γράψε στο βιβλίο αποθήκης τον κωδικό ραφιού κάθε φορητού σκηνικού.</p>}
        </aside>
      </section>
    </article>
  </main>
}
