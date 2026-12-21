"use client"

import { useId, useState } from "react"

const fields = [
  ["Μορφή λόγου", "Μονόλογος", "Διάλογος", "Επικάλυψη φωνών"],
  ["Απομαγνητοφώνηση", "Ελεγμένη", "Αυτόματη", "Απούσα"],
  ["Γλώσσα έκδοσης", "Πρωτότυπη", "Άλλη γλώσσα", "Δίγλωσση έκδοση"]
] as const

const flow = "Έλεγχος ροής"
const edit = "Γλωσσική επιμέλεια"
const text = "Απομαγνητοφώνηση"

export function decide(x: number[]): string {
  if (x[1] === 2) return text
  return x[2] === 1 || x[2] === 2 ? edit : flow
}

const tasks: Record<string, string[]> = {
  [flow]: ["Άκου τις ενώσεις των πλάνων.", "Έλεγξε παύσεις και αναπνοές."],
  [edit]: ["Σύγκρινε το νόημα με το πρωτότυπο.", "Έλεγξε ονόματα και ορολογία."],
  [text]: ["Σημείωσε ποιος μιλάει.", "Κατάγραψε τα λόγια με χρονικές ενδείξεις."]
}

function alternative(x: number[]) {
  const current = decide(x)
  for (const [i, field] of fields.entries()) {
    for (const [j, option] of field.slice(1).entries()) {
      if (j === x[i]) continue
      const next = x.with(i, j)
      const answer = decide(next)
      if (answer !== current) return { next, option, answer, label: field[0] }
    }
  }
}

const initial = [0, 0, 0]

export default function Studio() {
  const [values, set] = useState(initial)
  const id = useId()
  const answer = decide(values)
  const alt = alternative(values)
  return <main className="radioEdit" lang="el">
    <style>{`
.radioEdit,.radioEdit *{box-sizing:border-box}
.radioEdit{background:#f7f4ed;color:#202239;padding:clamp(16px,5vw,68px);font:16px/1.45 system-ui,sans-serif;min-height:100svh;overflow-wrap:anywhere}
.radioEdit article{max-width:880px;margin:auto}
.radioEdit small{display:block;font:bold 13px/1.5 monospace;letter-spacing:1.6px}
.radioEdit header small{color:#973529}
.radioEdit header small:before{content:"";display:inline-block;background:#e9523d;width:10px;height:10px;border-radius:50%;margin-right:9px}
.radioEdit h1{font-size:clamp(32px,5vw,56px);line-height:1.12;letter-spacing:-.045em;margin:8px 0 28px}
.radioEdit section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:22px}
.radioEdit aside,.radioEdit footer{padding:clamp(16px,3vw,30px);border-radius:20px}
.radioEdit aside{background:white;border:1px solid #dcd9d1}
.radioEdit label{font-weight:600;display:block}
.radioEdit select,.radioEdit button,.radioEdit summary,.radioEdit input{cursor:pointer;font:inherit;color:inherit}
.radioEdit select{display:block;width:100%;margin:7px 0 19px;padding:11px 8px;background:#faf9f6;border:1px solid #86858c;border-radius:9px}
.radioEdit button{border:0;background:none;min-height:44px;padding:0;text-decoration:underline;text-underline-offset:4px}
.radioEdit :focus-visible{outline:3px solid #1687ca;outline-offset:3px}
.radioEdit footer{background:#22243d;color:white;display:flex;flex-direction:column;align-items:stretch}
.radioEdit footer small{color:#ffac93}
.radioEdit h2{margin:8px 0 16px;font-size:clamp(22px,3vw,30px);line-height:1.22;letter-spacing:-.03em}
.radioEdit figure{display:flex;align-items:center;height:76px;margin:0 0 26px;gap:3px}
.radioEdit i{flex:1;background:#ff916e;border-radius:6px}
.radioEdit i:nth-child(n+28){background:#777996}
.radioEdit summary{padding:10px 0}
.radioEdit details{margin-bottom:20px}
.radioEdit details label{font-size:15px;font-weight:400;padding:6px 0;cursor:pointer}
.radioEdit input{width:18px;height:18px;vertical-align:middle;accent-color:#ff997d;margin:0 8px 0 0}
.radioEdit .option{margin-top:auto;background:#ffe4d5;color:#282236;border-radius:12px;padding:14px;text-decoration:none;text-align:left;width:100%}
.radioEdit .option:hover{background:#ffbb9c}
.radioEdit b{display:block;margin-top:3px}
    `}</style>
    <article>
      <header>
        <small>ΜΟΝΤΑΖ PODCAST</small>
        <h1>Φωνές στον αέρα</h1>
      </header>
      <section>
        <aside>
          {fields.map(([label, ...options], i) => <div key={label}>
            <label htmlFor={id+i}>{label}</label>
            <select id={id+i} data-testid={"f"+i} value={String(values[i])}
              onChange={e => set(values.with(i, Number(e.target.value)))}>
              {options.map((name,j) => <option key={name} value={j}>{name}</option>)}
            </select>
          </div>)}
          <button type="button" data-testid="reset" onClick={() => set([...initial])}>↺ Επαναφορά επιλογών</button>
        </aside>
        <footer>
          <figure aria-hidden="true">
            {[8,15,28,12,34,58,43,21,32,14,9,23,36,67,48,31,53,24,17,29,12,8,15,38,61,73,55,33,51,28,15,11,29,49,26,38,19,10,17,7].map((height,i) =>
              <i key={i} style={{height}} />)}
          </figure>
          <small>ΕΠΟΜΕΝΗ ΕΡΓΑΣΙΑ</small>
          <h2 data-testid="answer" aria-live="polite">{answer}</h2>
          <details key={values.join("")}>
            <summary>Λίστα ελέγχου αποσπάσματος</summary>
            {tasks[answer]?.map(task => <label key={task}><input type="checkbox"/>{task}</label>)}
          </details>
          {alt && <button className="option" type="button" data-testid="alternative" onClick={() => set(alt.next)}>
            Άλλαξε το πεδίο «{alt.label}»
            <b>{alt.option} → {alt.answer}</b>
          </button>}
        </footer>
      </section>
    </article>
  </main>
}
