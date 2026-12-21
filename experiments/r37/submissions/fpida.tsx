"use client"

import { useState } from "react"

const fields = [
  ["Θέμα μαθήματος", "Σπόροι", "Άνθη", "Φύλλα"],
  ["Τρόπος μάθησης", "Παρατήρηση", "Σκίτσο", "Πείραμα"],
  ["Διαθέσιμος χρόνος", "Μισή ώρα", "Μία ώρα", "Δύο ώρες"]
]

export function decide(x: number[]): string {
  return x[1] === 1 ? "Ατελιέ βοτανικής" : "Περίπατος στον κήπο"
}

const prompts = [
  "Πώς θα μπορούσε να ταξιδέψει αυτός ο σπόρος μακριά από το φυτό του;",
  "Τι θα παρατηρούσε πρώτα μια μέλισσα σε αυτό το άνθος;",
  "Πού μοιάζουν και πού διαφέρουν οι νευρώσεις δύο φύλλων;"
]

export default function Studio() {
  const [x,set] = useState([0,0,0])
  const answer = decide(x)
  const change = (i:number,j:number) => x.map((n,k) => i===k ? j : n)
  function alternative() {
    for (const [i,row] of fields.entries()) {
      for (const [j,name] of row.slice(1).entries()) {
        if (x[i]===j) continue
        const next = change(i,j)
        const result = decide(next)
        if (result !== answer) return (
          <button data-testid="alternative" onClick={()=>set(next)}>
            Δοκιμάστε «{name}» <span aria-hidden="true">↗</span>
            <strong>{result}</strong>
          </button>
        )
      }
    }
    return null
  }
  return <main className="garden">
    <style>{`
      .garden,.garden *{box-sizing:border-box}
      .garden{background:#f8f6ea;color:#193e32;padding:clamp(16px,5vw,74px);min-height:100svh;font:16px/1.45 Arial,sans-serif}
      .garden article{max-width:890px;margin:auto}
      .garden header{position:relative;padding:28px 0 32px;width:100%;isolation:isolate}
      .garden svg{position:absolute;height:100%;width:29%;right:0;bottom:0;z-index:-1}
      .garden small{display:block;font:bold 12px/1.5 Arial;letter-spacing:1.6px}
      .garden h1,.garden h2{font:normal clamp(37px,6vw,74px)/1.07 Georgia,serif;margin:12px 0 0;letter-spacing:-.03em}
      .garden h1{width:73%}
      .garden section{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid #acbaa8;padding-top:26px;gap:6%}
      .garden label{display:block;font-weight:bold;font-size:15px}
      .garden select,.garden button{cursor:pointer;color:inherit;font:inherit}
      .garden select{display:block;width:100%;border:1px solid #899e8f;background:#fffef8;border-radius:8px;padding:12px;margin:6px 0 19px;font-weight:normal;font-size:16px}
      .garden button{border:0;background:none;text-decoration:underline;text-underline-offset:4px;padding:8px 0}
      .garden :focus-visible{outline:3px solid #be4622;outline-offset:3px}
      .garden aside{display:flex;flex-direction:column;background:#174737;color:#fffdf1;padding:clamp(20px,3vw,34px);border-radius:20px}
      .garden aside :focus-visible{outline-color:#ffdc94}
      .garden aside small{color:#ffdc94}
      .garden h2{font-size:clamp(30px,3.8vw,46px)}
      .garden details{margin:22px 0;line-height:1.55}
      .garden summary{cursor:pointer;padding:7px 0}
      .garden aside button{margin-top:auto;background:#ffdc94;color:#203e31;text-align:left;border-radius:10px;padding:13px 17px;text-decoration:none;font-size:14px}
      .garden strong{display:block;font-size:17px}
      .garden span{float:right;font-size:21px}
      .garden button:hover,.garden summary:hover{text-decoration:underline}
      @media(max-width:700px){
        .garden section{grid-template-columns:100%;gap:16px;padding-top:18px}
        .garden header{padding:10px 0 22px}
        .garden select{margin-bottom:12px}
      }
    `}</style>
    <article>
      <header>
        <small>ΒΟΤΑΝΙΚΟΣ ΚΗΠΟΣ</small>
        <h1>Η τάξη ανθίζει</h1>
        <svg viewBox="0 0 220 160" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
          <path d="M92 160Q95 75 153 38M95 143Q75 81 36 66M104 102Q135 75 199 73" fill="none" stroke="#285b39" strokeWidth="3"/>
          <path fill="#749653" d="M96 143Q19 130 13 59Q85 65 96 143M99 118Q91 95 63 77Q93 77 99 118M105 105Q164 110 214 66Q145 55 105 105"/>
          <path fill="#285b39" d="M96 160Q165 156 185 115Q116 108 96 160M109 87Q56 28 93 9Q118 37 109 87"/>
          <g transform="translate(152 44)" fill="#df572f">
            {[0,60,120,180,240,300].map(a=><ellipse key={a} transform={"rotate("+a+")"} cy="-21" rx="14" ry="21"/>)}
            <circle r="15" fill="#ffce69"/><circle r="8" fill="#462918"/>
          </g>
        </svg>
      </header>
      <section>
        <div>
          {fields.map(([label,...options],i)=><label key={i}>
            {label}
            <select data-testid={"f"+i} value={x[i]!} onChange={e=>set(change(i,Number(e.target.value)))}>
              {options.map((name,j)=><option value={j} key={j}>{name}</option>)}
            </select>
          </label>)}
          <button data-testid="reset" onClick={()=>set([0,0,0])}>Επαναφορά επιλογών</button>
        </div>
        <aside>
          <small>ΠΡΟΤΕΙΝΟΜΕΝΗ ΞΕΝΑΓΗΣΗ</small>
          <h2 data-testid="answer" aria-live="polite">{answer}</h2>
          <details>
            <summary>Ερώτηση για την τάξη</summary>
            {prompts[x[0]!]}
          </details>
          {alternative()}
        </aside>
      </section>
    </article>
  </main>
}
