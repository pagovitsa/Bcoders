"use client"

import { useState } from "react"

const fields = [
  ["Διαθέσιμος χρόνος", ["Μισή ώρα", "Δέκα λεπτά", "Μία ώρα"]],
  ["Θέμα", ["Μυθολογία", "Καθημερινή ζωή", "Τεχνικές"]],
  ["Ύφος", ["Αφήγηση", "Διάλογος", "Ηχοτοπίο"]]
] as const

const routes = ["Πανόραμα συλλογής", "Στα ίχνη των θεών", "Ένα έκθεμα", "Φωνές της πόλης"] as const

function route([time, topic, style]: number[]) {
  if (time === 1) return 2
  if (style === 1 && (topic === 0 || topic === 1)) return 3
  return topic === 0 ? 1 : 0
}

export function decide(x: number[]): string {
  return routes[route(x)]
}

const reasons = [
  "Με αυτές τις επιλογές ο οδηγός προτείνει τη γενική περιήγηση.",
  "Η Μυθολογία σε οδηγεί στις ιστορίες των θεών.",
  "Στα δέκα λεπτά ο χρόνος έχει προτεραιότητα, όποιο θέμα ή ύφος κι αν επιλέξεις.",
  "Ο διάλογος στη μυθολογία ή την καθημερινή ζωή δίνει προτεραιότητα στις φωνές της πόλης."
]

export default function Studio() {
  const [x, set] = useState([0, 0, 0])
  const result = decide(x)
  const change = (i: number, n: number) => x.map((v, k) => k === i ? n : v)

  function alternative() {
    for (const [i, [name, options]] of fields.entries()) {
      for (const [n, label] of options.entries()) {
        if (x[i] === n) continue
        const next = change(i, n)
        const answer = decide(next)
        if (answer !== result) return (
          <button data-testid="alternative" onClick={() => set(next)}>
            {name} · {label}<br/>
            <strong>{answer} →</strong>
          </button>
        )
      }
    }
    return null
  }

  return <main className="mitos" lang="el">
    <style>{`
      body:has(.mitos){margin:0;background:#f8f3e8}
      .mitos,.mitos *{box-sizing:border-box}
      .mitos{width:min(92%,900px);margin:clamp(20px,7vh,90px) auto;color:#202b2a;font:16px/1.5 Arial,sans-serif}
      .mitos header{border-top:2px solid;padding:15px 0 24px}
      .mitos small{display:block;color:#903c22;letter-spacing:.14em;font:bold 12px/1.6 Arial,sans-serif}
      .mitos h1,.mitos h2{font:normal clamp(32px,6vw,62px)/1.1 Georgia,serif;letter-spacing:-.03em;margin:10px 0 0}
      .mitos section{display:grid;grid-template-columns:1fr 1.15fr;border:1px solid #ccc5b4;background:#fffcf4}
      .mitos form,.mitos article{min-width:0;padding:clamp(18px,4vw,36px)}
      .mitos label{display:block;font-weight:bold;font-size:15px;margin-bottom:20px}
      .mitos select,.mitos button,.mitos summary{font:inherit;cursor:pointer;min-height:44px}
      .mitos select{font:normal 16px Arial;color:inherit;display:block;width:100%;margin-top:5px;padding:13px;border:1px solid #908c7c;border-radius:4px;background:#fffcf4}
      .mitos button{color:#903c22;border:0;background:none;text-decoration:underline;text-underline-offset:4px;padding:0}
      .mitos article{background:#173632;color:#fff9e9;position:relative}
      .mitos article small,.mitos summary{color:#ffb589}
      .mitos svg{display:block;width:100%;height:130px;margin:0 auto 15px}
      .mitos h2{font-size:clamp(27px,4vw,39px)}
      .mitos summary{padding:10px 0}
      .mitos details{margin:5px 0 14px}
      .mitos article button{border:1px solid #89a39a;font-size:14px;border-radius:4px;padding:10px 14px;width:100%;color:#fff9e9;text-align:left;text-decoration:none}
      .mitos strong{display:block;font-size:18px;color:#ffb589}
      .mitos article button:hover{background:#264942}
      .mitos :focus-visible{outline:3px solid #1675cc;outline-offset:3px}
      .mitos article :focus-visible{outline-color:#ffb589}
      @media(max-width:680px){
        .mitos section{display:block}
        .mitos label{margin-bottom:10px}
        .mitos svg{height:88px}
      }
    `}</style>
    <header>
      <small>ΜΟΥΣΕΙΟ　/　ΗΧΗΤΙΚΟΣ ΟΔΗΓΟΣ</small>
      <h1>Ο μίτος της φωνής</h1>
    </header>
    <section>
      <form>
        {fields.map(([name, options], i) => <label key={name}>
          {name}
          <select data-testid={`f${i}`} value={x[i] ?? 0}
            onChange={e => set(change(i, Number(e.target.value)))}>
            {options.map((label, n) => <option key={label} value={n}>{label}</option>)}
          </select>
        </label>)}
        <button type="button" data-testid="reset" onClick={() => set([0,0,0])}>↺ Επαναφορά επιλογών</button>
      </form>
      <article>
        <svg viewBox="-150 -65 300 130" aria-hidden="true">
          <circle r="63" fill="#ef9662"/>
          <g stroke="#173632" fill="none" strokeWidth="5">
            <path d="M-15-37C-48-54-43-13-24-9M15-37C48-54 43-13 24-9"/>
            <path fill="#173632" d="M-18-45H18L13-41V-27C50-9 12 26 6 36L12 44H-12L-6 36C-12 26-50-9-13-27V-41Z"/>
          </g>
          <path stroke="#ef9662" strokeWidth="2" d="M-13-30H13M-24-15H24M-23 13H23"/>
          <path stroke="#ffe2b4" strokeWidth="3" strokeLinecap="round" fill="none"
            d="M-147 0H-118L-113-9L-108 12L-102-21L-96 21L-90-11L-85 0H-20L-15-4L-10 5L-5-9L1 9L7-6L12 0H84L89-11L95 20L101-20L107 10L112-7L117 0H147"/>
        </svg>
        <small>Η ΔΙΑΔΡΟΜΗ ΣΟΥ</small>
        <h2 data-testid="answer" aria-live="polite">{result}</h2>
        <details>
          <summary>Γιατί αυτή η διαδρομή;</summary>
          {reasons[route(x)]}
        </details>
        {alternative()}
      </article>
    </section>
  </main>
}
