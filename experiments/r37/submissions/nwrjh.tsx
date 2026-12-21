"use client"

import { useState } from "react"

const fields = [
  ["Μορφή λόγου", "Μονόλογος", "Διάλογος", "Επικάλυψη φωνών"],
  ["Απομαγνητοφώνηση", "Ελεγμένη", "Αυτόματη", "Απούσα"],
  ["Γλώσσα έκδοσης", "Πρωτότυπη", "Άλλη γλώσσα", "Δίγλωσση έκδοση"]
] as const

export function decide(x: number[]): string {
  const [speech, transcript, language] = x
  if (speech === 2 && (transcript === 1 || transcript === 2)) return "Διαχωρισμός φωνών"
  if (language === 1 || language === 2) return "Γλωσσική επιμέλεια"
  return "Έλεγχος ροής"
}

function alternative(x: number[], answer: string) {
  for (const [i, field] of fields.entries()) {
    for (let j = 0; j < 3; j++) {
      if (j === x[i]) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (result !== answer) return { next, option: field[j + 1], result }
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const answer = decide(x)
  const alt = alternative(x, answer)
  return <main className="mix">
    <style>{`
      .mix,.mix *{box-sizing:border-box}
      .mix{margin:auto;min-height:100svh;background:#f6f3eb;color:#232033;padding:clamp(16px,5vw,68px);font:16px/1.45 'Segoe UI',sans-serif;overflow-wrap:anywhere}
      .mix article{max-width:920px;margin:auto}
      .mix header,.mix .row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .mix small{font-size:12px;font-weight:750;letter-spacing:1.6px}
      .mix header small{color:#523696}
      .mix button,.mix select,.mix summary{font:inherit;cursor:pointer}
      .mix button{background:none;color:inherit;border:1px solid #8a8397;border-radius:12px;padding:10px 14px;min-height:44px}
      .mix header button:hover{background:#e8e1ff}
      .mix :focus-visible{outline:3px solid #067e91;outline-offset:3px}
      .mix h1{font-size:clamp(32px,5.6vw,62px);letter-spacing:-.04em;line-height:1.1;margin:24px 0 32px}
      .mix .row{align-items:stretch;gap:24px}
      .mix form,.mix section{flex:1 1 300px;min-width:0}
      .mix form{display:grid;align-content:center;gap:18px}
      .mix label{font-weight:650;min-width:0}
      .mix label span{color:#6547a6;font: bold 13px monospace;margin-right:10px}
      .mix select{display:block;width:100%;margin-top:7px;background:white;color:#232033;border-radius:10px;border:1px solid #827d8d;font-weight:400;padding:0 12px;height:50px}
      .mix section{background:#28213d;color:#fffaf0;border-radius:22px;padding:clamp(18px,3vw,32px)}
      .mix section small{color:#cbbaff}
      .mix h2{margin:8px 0 20px;font-size:clamp(23px,3vw,32px);line-height:1.2;letter-spacing:-.025em}
      .mix .track{display:flex;gap:1%;align-items:center;height:64px;margin-bottom:22px}
      .mix i{flex:1;background:#bc9eff;border-radius:8px}
      .mix section button{width:100%;background:#c9f693;color:#28213d;text-align:left;border:0}
      .mix section button:hover{background:#deffb8}
      .mix section button:focus-visible{outline-color:#fff}
      .mix strong{display:block}
      .mix details{margin-top:28px;border-top:1px solid #c5bfce}
      .mix summary{padding:14px 0;color:#523696;font-weight:650}
      .mix p{margin:0;max-width:58ch}
    `}</style>
    <article>
      <header>
        <small>◉ ΜΟΝΤΑΖ PODCAST</small>
        <button type="button" data-testid="reset" onClick={() => setX([0, 0, 0])}>
          <span aria-hidden="true">↺ </span>Επαναφορά
        </button>
      </header>
      <h1>Φωνές στον αέρα</h1>
      <div className="row">
        <form onSubmit={e => e.preventDefault()}>
          {fields.map(([label, ...options], i) =>
            <label key={label}>
              <span aria-hidden="true">0{i + 1}</span>{label}
              <select aria-label={label} data-testid={"f" + i} value={x[i]}
                onChange={e => {
                  const next = [...x]
                  next[i] = Number(e.currentTarget.value)
                  setX(next)
                }}>
                {options.map((option, j) => <option key={option} value={j}>{option}</option>)}
              </select>
            </label>
          )}
        </form>
        <section>
          <div className="track" aria-hidden="true">
            {Array.from({ length: 48 }, (_, j) =>
              <i key={j} style={{
                height: 5 + Math.round(54 * Math.abs(Math.sin(j * .31) * Math.cos(j * 2.3))),
                background: x[0] === 2 || (x[0] === 1 && j > 23) ? "#c9f693" : undefined
              }}/>
            )}
          </div>
          <small>ΕΠΟΜΕΝΗ ΕΡΓΑΣΙΑ</small>
          <h2 data-testid="answer" aria-live="polite">{answer}</h2>
          {alt && <button type="button" data-testid="alternative" onClick={() => setX(alt.next)}>
            Δοκίμασε «{alt.option}»
            <strong>→ {alt.result}</strong>
          </button>}
        </section>
      </div>
      <details>
        <summary>Τι να προσέξω στην ακρόαση;</summary>
        <p>{[
          "Ακούγονται φυσικές οι ανάσες και οι παύσεις ανάμεσα στις φράσεις;",
          "Είναι σαφές πότε τελειώνει η μία φωνή και ξεκινά η άλλη;",
          "Στα σημεία όπου οι φωνές συμπίπτουν, διακρίνονται οι λέξεις και των δύο;"
        ][x[0] ?? 0]}</p>
      </details>
    </article>
  </main>
}
