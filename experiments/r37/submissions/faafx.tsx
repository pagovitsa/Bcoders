"use client"

import { useState } from "react"

const fields = [
  ["Μορφή λόγου", "Μονόλογος", "Διάλογος", "Επικάλυψη φωνών"],
  ["Απομαγνητοφώνηση", "Ελεγμένη", "Αυτόματη", "Απούσα"],
  ["Γλώσσα έκδοσης", "Πρωτότυπη", "Άλλη γλώσσα", "Δίγλωσση έκδοση"]
] as const

export function decide(x: number[]): string {
  if (x[1] === 2) return "Απομαγνητοφώνηση"
  return x[2] ? "Γλωσσική επιμέλεια" : "Έλεγχος ροής"
}

const start = [0, 0, 0]

export default function Studio() {
  const [clip, setClip] = useState(start)
  const answer = decide(clip)
  const change = (i: number, n: number) => clip.map((v,k) => i === k ? n : v)

  function alternative() {
    for (const [i, field] of fields.entries()) {
      for (let n = 0; n < 3; n++) {
        if (clip[i] === n) continue
        const next = change(i,n)
        const result = decide(next)
        if (result !== answer) return (
          <button data-testid="alternative" onClick={() => setClip(next)}>
            Δοκίμασε «{field[n+1]}»
            <strong>→ {result}</strong>
          </button>
        )
      }
    }
    return null
  }

  return <main className="mix">
    <style>{`
      body{margin:0;background:#191925}
      .mix,.mix *{box-sizing:border-box}
      .mix{max-width:976px;margin:auto;padding:clamp(16px,5vw,60px) clamp(14px,4vw,36px);
        font:16px/1.45 system-ui,sans-serif;color:#f7f6ff;overflow-wrap:anywhere}
      .mix header,.mix small,.mix label{display:flex;align-items:center;gap:12px}
      .mix header{justify-content:space-between;border-bottom:1px solid #474659;padding-bottom:18px}
      .mix small{letter-spacing:.13em;font-weight:750;font-size:12px;color:#c1b6ff}
      .mix button,.mix select,.mix summary{font:inherit;cursor:pointer}
      .mix button{background:none;color:inherit;border:1px solid #69677c;padding:10px 15px;border-radius:26px;
        font-size:14px;font-weight:600;overflow-wrap:anywhere}
      .mix header button:hover,.mix select:hover{border-color:#d7ceff}
      .mix h1{font-size:clamp(30px,6vw,58px);letter-spacing:-.045em;line-height:1.15;margin:36px 0 10px}
      .mix p{margin:0 0 30px;color:#c7c6db}
      .mix article{display:grid;grid-template-columns:1fr 1.12fr;gap:clamp(24px,6vw,72px);align-items:center}
      .mix label{margin-bottom:8px;font-size:15px;font-weight:600}
      .mix label span{font:13px monospace;color:#b9abff}
      .mix select{display:block;width:100%;border:1px solid #5b5970;border-radius:12px;
        color:#fff;background:#2c2b3e;padding:14px 12px;color-scheme:dark}
      .mix select+label{margin-top:24px}
      .mix section{background:#ffbc83;color:#291c29;padding:clamp(18px,3vw,34px);border-radius:24px;min-width:0}
      .mix section small{color:inherit}
      .mix figure{margin:22px 0;display:flex;gap:1%;align-items:center;height:64px}
      .mix i{flex:1;background:currentColor;border-radius:6px}
      .mix h2{margin:6px 0 10px;font-size:clamp(22px,3vw,33px);line-height:1.2;letter-spacing:-.04em}
      .mix details{font-size:15px}
      .mix summary{font-weight:600;padding:8px 0}
      .mix section button{margin-top:18px;border-radius:13px;padding:14px 16px;
        text-align:left;width:100%;color:#fff;background:#291c29;border:0;font-weight:400}
      .mix section button:hover{background:#47324a}
      .mix strong{display:block;font-size:16px;margin-top:3px;color:#ffca9e}
      .mix :focus-visible{outline:3px solid #c1b6ff;outline-offset:4px}
      .mix section :focus-visible{outline-color:#291c29}
      @media(max-width:740px){
        .mix{max-width:520px}
        .mix article{grid-template-columns:minmax(0,1fr)}
        .mix header button{padding:10px}
        .mix small{letter-spacing:.06em;gap:6px}
        .mix h1{margin-top:24px}
        .mix p{margin-bottom:20px}
        .mix select+label{margin-top:14px}
        .mix figure{height:36px;margin:14px 0}
      }
    `}</style>
    <header>
      <small>
        <svg width="26" height="28" aria-hidden="true">
          <path d="M3 11v6M8 6v16M13 2v24M18 8v12M23 12v4" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
        </svg>
        PODCAST / ΜΟΝΤΑΖ
      </small>
      <button data-testid="reset" onClick={() => setClip(start)}>↺ Επαναφορά</button>
    </header>
    <h1>Φωνές στον αέρα</h1>
    <p>Περιέγραψε το απόσπασμα για να δεις από πού να αρχίσεις.</p>
    <article>
      <div>
        {fields.map(([name,...options],i) =>
          <div key={name} style={{marginTop:i ? 20 : 0}}>
            <label htmlFor={"clip"+i}><span aria-hidden="true">0{i+1}</span>{name}</label>
            <select id={"clip"+i} data-testid={"f"+i} value={clip[i]}
              onChange={e => setClip(change(i,Number(e.target.value)))}>
              {options.map((option,n) => <option value={n} key={option}>{option}</option>)}
            </select>
          </div>
        )}
      </div>
      <section>
        <figure aria-hidden="true">
          {Array.from("123247963421258642124698574321112354789652134221", (v,i) =>
            <i key={i} style={{height:Number(v)*11+"%",opacity:i<19?1:.38}}/>)}
        </figure>
        <small>ΕΠΟΜΕΝΗ ΕΡΓΑΣΙΑ</small>
        <h2 data-testid="answer" aria-live="polite">{answer}</h2>
        <details>
          <summary>Πώς ξεκινάω;</summary>
          {clip[1] === 2 ? "Άκουσε το κλιπ σε μικρά τμήματα. Σημείωσε ποιος μιλά και πότε."
            : clip[2] ? "Σύγκρινε ονόματα και όρους με το πρωτότυπο πριν προσαρμόσεις το ύφος."
            : "Άκουσε το κλιπ χωρίς διακοπή και σημείωσε τις απότομες κοπές."}
        </details>
        {alternative()}
      </section>
    </article>
  </main>
}
