"use client"

import { useState } from "react"

const fields = [
  ["Διαθέσιμος χρόνος", ["Μισή ώρα", "Δέκα λεπτά", "Μία ώρα"]],
  ["Θέμα", ["Μυθολογία", "Καθημερινή ζωή", "Τεχνικές"]],
  ["Ύφος", ["Αφήγηση", "Διάλογος", "Ηχοτοπίο"]]
] as const

const city = "Φωνές της πόλης"
const gods = "Στα ίχνη των θεών"

export function decide(x: number[]): string {
  const [, theme, style] = x
  if (style === 1 && (theme === 0 || theme === 1)) return city
  return theme === 0 ? gods : "Πανόραμα συλλογής"
}

function suggest(x: number[], answer: string) {
  for (const [i, [field, options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = x.slice()
      next[i] = j
      const route = decide(next)
      if (route !== answer) return { field, option, next, route }
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const answer = decide(x)
  const alt = suggest(x, answer)

  return <main className="mitos" lang="el">
    <style>{`
      .mitos{background:#f7f3e8;color:#183d39;font:16px/1.5 system-ui,sans-serif;min-height:100svh;padding:clamp(16px,5vw,68px);box-sizing:border-box}
      .mitos>div{max-width:890px;margin:auto}
      .mitos h1,.mitos h2{font:normal clamp(36px,6vw,68px)/1.08 Georgia,serif;margin:12px 0 16px;letter-spacing:-.03em}
      .mitos small{font-weight:700;letter-spacing:.11em;color:#96412b}
      .mitos article{display:grid;grid-template-columns:1fr 1.15fr;gap:clamp(22px,6vw,76px);margin-top:32px;border-top:1px solid #b7b7a7;padding-top:30px}
      .mitos section{min-width:0}
      .mitos label{display:block;font-weight:650;margin-bottom:19px}
      .mitos select,.mitos button{font:inherit;color:inherit;cursor:pointer}
      .mitos select{width:100%;display:block;padding:13px 10px;margin-top:6px;border:1px solid #77847c;border-radius:6px;background:#fffdf6;font-weight:400}
      .mitos button{background:none;border:0;text-decoration:underline;text-underline-offset:4px;padding:9px 0;color:#93402a}
      .mitos aside{background:#153e39;color:#fff9e9;padding:clamp(18px,3vw,34px);border-radius:8px;text-align:center;min-width:0}
      .mitos h2{font-size:clamp(30px,4vw,43px)}
      .mitos aside small,.mitos summary{color:#ffbf94}
      .mitos summary{cursor:pointer;padding:7px}
      .mitos aside button{display:block;width:100%;margin-top:20px;padding:12px;background:#fbc398;color:#193936;border-radius:5px;text-decoration:none}
      .mitos button:hover,.mitos summary:hover{text-decoration:underline}
      .mitos :focus-visible{outline:3px solid #b3411b;outline-offset:3px}
      .mitos aside :focus-visible{outline-color:white}
      .mitos svg{display:block;width:100%;height:104px;margin-bottom:16px}
      @media(max-width:670px){.mitos article{grid-template-columns:100%;margin-top:18px;padding-top:18px}.mitos label{margin-bottom:10px}.mitos svg{height:74px}}
    `}</style>
    <div>
      <small>ΜΟΥΣΕΙΟ　/　ΗΧΗΤΙΚΟΣ ΟΔΗΓΟΣ</small>
      <h1>Ο μίτος της φωνής</h1>
      Βρείτε τη διαδρομή που σας ταιριάζει στη συλλογή.
      <article>
        <section aria-label="Προτιμήσεις">
          {fields.map(([name, options], i) =>
            <label key={name}>{name}
              <select data-testid={`f${i}`} value={x[i]}
                onChange={e => {
                  const next = x.slice()
                  next[i] = Number(e.target.value)
                  setX(next)
                }}>
                {options.map((option, j) => <option value={j} key={option}>{option}</option>)}
              </select>
            </label>
          )}
          <button type="button" data-testid="reset" onClick={() => setX([0,0,0])}>Επαναφορά επιλογών</button>
        </section>
        <aside>
          <svg aria-hidden="true" viewBox="0 0 320 110" fill="none" stroke="#ffbf94" strokeWidth="3" strokeLinecap="round">
            {[1,-1].map(s => <g key={s} transform={`translate(160 0) scale(${s} 1)`}>
              <path d="M0 6H21L15 12V28C48 45 32 77 12 96L17 103H0M16 19C45 -6 49 37 32 46M0 40H28M0 67H30M0 59H8V48H20V59H31"/>
              {[7,17,28,12,23,37,19,10,4].map((h,i) =>
                <path key={i} d={`M${53+12*i} ${55-h}v${2*h}`} opacity={1-i*.07}/>
              )}
            </g>)}
          </svg>
          <small>Η ΠΡΟΤΑΣΗ ΜΑΣ</small>
          <h2 data-testid="answer" aria-live="polite">{answer}</h2>
          <details>
            <summary>Γιατί αυτή η διαδρομή;</summary>
            {answer === city
              ? "Ο Διάλογος με Μυθολογία ή Καθημερινή ζωή έχει προτεραιότητα, ακόμη και έναντι της θεματικής διαδρομής για τους θεούς."
              : answer === gods
              ? "Η Μυθολογία οδηγεί στους θεούς, εκτός αν επιλέξετε Διάλογο."
              : "Για αυτόν τον συνδυασμό θέματος και ύφους προτείνεται η γενική περιήγηση."}
          </details>
          {alt && <button type="button" data-testid="alternative" onClick={() => setX(alt.next)}>
            Αλλαγή στο πεδίο «{alt.field}» σε «{alt.option}»<br/>
            <strong>→ {alt.route}</strong>
          </button>}
        </aside>
      </article>
    </div>
  </main>
}
