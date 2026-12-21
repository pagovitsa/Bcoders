"use client"

import { useState } from "react"

const fields = [
  ["Διαθέσιμος χρόνος", ["Μισή ώρα", "Δέκα λεπτά", "Μία ώρα"]],
  ["Θέμα", ["Μυθολογία", "Καθημερινή ζωή", "Τεχνικές"]],
  ["Ύφος", ["Αφήγηση", "Διάλογος", "Ηχοτοπίο"]]
] as const

function route([, topic, style]: number[]) {
  if (style === 1 && (topic === 0 || topic === 1)) {
    return ["Φωνές της πόλης", "Ο διάλογος στη μυθολογία ή στην καθημερινή ζωή έχει προτεραιότητα απέναντι στο θέμα μόνο του."] as const
  }
  if (topic === 0) return ["Στα ίχνη των θεών", "Επέλεξες τη μυθολογία με αφήγηση ή ηχοτοπίο."] as const
  return ["Πανόραμα συλλογής", "Για αυτόν τον συνδυασμό θέματος και ύφους ισχύει η βασική περιήγηση."] as const
}

export function decide(x: number[]): string {
  return route(x)[0]
}

function Amphora() {
  return <svg aria-hidden="true" viewBox="0 0 300 128" width="100%" style={{maxWidth:320}}>
    <circle cx="150" cy="63" r="60" fill="#edaa78"/>
    <g fill="none" stroke="#f8d7a7" strokeWidth="3" strokeLinecap="round">
      {[8,18,40,25,62,34,14,30,9].map((h,i) =>
        <path key={i} d={`M${9+i*9} ${64-h/2}v${h} M${291-i*9} ${64-h/2}v${h}`}/>
      )}
    </g>
    <g stroke="#122f32" strokeWidth="6" fill="none">
      <path d="M136 36C105 6 104 59 126 62M164 36C195 6 196 59 174 62"/>
    </g>
    <path fill="#122f32" d="M129 18h42v6h-6v15c0 11 19 8 19 29 0 23-26 35-26 43l9 5v4h-34v-4l9-5c0-8-26-20-26-43 0-21 19-18 19-29V24h-6Z"/>
    <path stroke="#edaa78" strokeWidth="2" fill="none" d="M119 60h62m-64 19h66m-63-5 10-10 10 10 10-10 10 10 10-10 10 10M137 30h26"/>
  </svg>
}

export default function Studio() {
  const [x,setX] = useState([0,0,0])
  const change = (i:number,j:number) => x.map((v,k)=>k===i?j:v)
  const answer = decide(x)
  const alt = fields.flatMap(([label,options],i) =>
    options.map((option,j)=>({label,option,y:change(i,j)}))
  ).find(({y})=>decide(y)!==answer)

  return <main className="mitos" lang="el">
    <style>{`
      .mitos,.mitos *{box-sizing:border-box}
      .mitos{background:#f6f1e7;color:#163637;font:16px/1.5 system-ui,sans-serif;min-height:100svh;padding:clamp(12px,4vw,60px);display:grid;align-content:center;overflow-wrap:anywhere}
      .mitos article{width:min(100%,880px);margin:auto;min-width:0}
      .mitos small{font:bold 12px/1.6 system-ui;letter-spacing:.13em;color:#913b21}
      .mitos h1,.mitos h2{font:normal clamp(32px,5vw,56px)/1.12 Georgia,serif;margin:8px 0 24px;letter-spacing:-.03em}
      .mitos section{display:grid;grid-template-columns:1fr 1.15fr;gap:clamp(20px,5vw,64px);border-top:1px solid #c9c4b8;padding-top:24px;align-items:center}
      .mitos section>*{min-width:0}
      .mitos select,.mitos button,.mitos summary{font:inherit;cursor:pointer;min-height:44px}
      .mitos select{display:block;width:100%;margin:7px 0 17px;border-radius:8px;background:#fffdf9;color:#163637;border:1px solid #77847c;padding:12px}
      .mitos label{font-size:15px;font-weight:650}
      .mitos label span{font:italic 17px Georgia;color:#913b21;margin-right:10px}
      .mitos button{border:0;background:none;color:inherit;text-decoration:underline;text-underline-offset:4px;padding:4px}
      .mitos aside{background:#163637;border-radius:18px;text-align:center;padding:clamp(16px,3vw,32px);color:#fffaf0}
      .mitos aside small{display:block;color:#ffca99;margin:12px 0}
      .mitos h2{font-size:clamp(27px,3vw,36px);margin-bottom:10px}
      .mitos summary{padding:10px;font-size:15px}
      .mitos details{margin-bottom:16px}
      .mitos aside button{width:100%;padding:12px;background:#ffe3bf;border-radius:9px;color:#163637;text-decoration:none}
      .mitos button:hover,.mitos summary:hover{text-decoration:underline;text-decoration-thickness:2px}
      .mitos :focus-visible{outline:3px solid #aa4220;outline-offset:3px}
      .mitos aside :focus-visible{outline-color:#ffca99}
      @media(max-width:670px){.mitos section{grid-template-columns:100%;gap:12px;padding-top:16px}.mitos svg{max-height:88px}.mitos select{margin:4px 0 10px}}
    `}</style>
    <article>
      <small>ΜΟΥΣΕΙΟ　/　ΗΧΗΤΙΚΟΣ ΟΔΗΓΟΣ</small>
      <h1>Ο μίτος της φωνής</h1>
      <section aria-label="Επιλογή διαδρομής">
        <div>
          {fields.map(([label,options],i)=>
            <label key={label}>
              <span aria-hidden="true">0{i+1}</span>{label}
              <select aria-label={label} data-testid={"f"+i} value={x[i] ?? 0}
                onChange={e=>setX(change(i,Number(e.target.value)))}>
                {options.map((option,j)=><option key={option} value={j}>{option}</option>)}
              </select>
            </label>
          )}
          <button type="button" data-testid="reset" onClick={()=>setX([0,0,0])}>↺ Αρχικές επιλογές</button>
        </div>
        <aside>
          <Amphora/>
          <small>Η ΔΙΑΔΡΟΜΗ ΣΟΥ</small>
          <h2 data-testid="answer" aria-live="polite">{answer}</h2>
          <details>
            <summary>Γιατί αυτή η διαδρομή;</summary>
            {route(x)[1]} Ο χρόνος δεν αλλάζει την πρόταση.
          </details>
          {alt && <button type="button" data-testid="alternative" onClick={()=>setX(alt.y)}>
            Δοκίμασε «{alt.option}»<br/><strong>→ {decide(alt.y)}</strong>
          </button>}
        </aside>
      </section>
    </article>
  </main>
}
