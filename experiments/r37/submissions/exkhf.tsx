"use client"

import { useState } from "react"

const fields = [
  ["Μέγεθος παρέας", ["Δυάδα", "Τριάδα", "Τετράδα"]],
  ["Υλικά", ["Κάρτες", "Ταμπλό", "Μινιατούρες"]],
  ["Ύφος παιχνιδιού", ["Ήσυχο", "Με συζήτηση", "Με κινήσεις"]]
] as const

// Οι διαθέσιμες σημειώσεις αφορούν μόνο τον δανεισμό παιχνιδιών.
export function decide(_x: number[]): string {
  return "Κεντρικό τραπέζι"
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const [first, setFirst] = useState(0)
  const count = 2 + (x[0] ?? 0)
  function choose(next: number[]) {
    setX(next)
    setFirst(0)
  }
  return <main className="cafe">
    <style>{`
      .cafe,.cafe *{box-sizing:border-box}
      .cafe{background:#faf4e5;color:#193e37;min-height:100svh;padding:clamp(16px,5vw,76px);font:16px/1.5 system-ui,sans-serif}
      .cafe article{max-width:900px;margin:auto}
      .cafe header,.cafe label{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .cafe header{flex-wrap:wrap;border-bottom:1px solid #193e3755;padding-bottom:16px}
      .cafe h1{font:bold clamp(36px,6vw,68px)/1.1 Georgia,serif;letter-spacing:-.04em;margin:.55em 0}
      .cafe button,.cafe select{color:inherit;font:inherit;cursor:pointer;background:transparent;border:1px solid;border-radius:12px;min-height:46px;padding:9px 14px}
      .cafe button{font-weight:bold;border-radius:40px;font-size:15px}
      .cafe button:hover{background:#ffdf91;color:#193e37}
      .cafe :focus-visible{outline:3px solid #a43519;outline-offset:4px}
      .cafe section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:clamp(20px,5vw,64px);align-items:center}
      .cafe label{flex-wrap:wrap;gap:8px;font-weight:650}
      .cafe label+label{margin-top:22px}
      .cafe label span{font-size:13px;border-radius:50%;background:#ffda8b;width:26px;line-height:26px;text-align:center}
      .cafe select{width:100%;min-width:0;background:#fffdf6;font-weight:500;min-height:54px;border-color:#81968c}
      .cafe aside{text-align:center;background:#174b41;color:#fff8df;border-radius:26px;padding:26px 12px;box-shadow:0 6px #0f352e}
      .cafe aside button{color:#193e37;background:#ffda8b;border:0}
      .cafe aside button:hover{background:white}
      .cafe aside button:focus-visible{outline-color:white}
      .cafe h2{font:bold clamp(23px,3vw,34px)/1.2 Georgia,serif;margin:4px 0}
      .cafe svg{display:block;width:100%;max-width:290px;margin:auto}
      .cafe p{margin:0 0 12px}
    `}</style>
    <article>
      <header>
        <strong><span aria-hidden="true">♣　</span>Καφέ επιτραπέζιων</strong>
        <button data-testid="reset" onClick={()=>choose([0,0,0])}>Επαναφορά</button>
      </header>
      <h1>Πού παίζουμε;</h1>
      <section>
        <div>
          {fields.map(([label,options],i)=><label key={label}>
            <span aria-hidden="true">0{i+1}</span>{label}
            <select aria-label={label} data-testid={`f${i}`} value={x[i]}
              onChange={e=>choose(x.map((v,j)=>i===j ? Number(e.target.value) : v))}>
              {options.map((name,j)=><option key={name} value={j}>{name}</option>)}
            </select>
          </label>)}
        </div>
        <aside>
          <strong>Η πρότασή μας</strong>
          <h2 data-testid="answer" aria-live="polite">{decide(x)}</h2>
          <svg viewBox="0 0 300 202" aria-hidden="true">
            <rect x="43" y="46" width="214" height="120" rx="50" fill="#102f29"/>
            <rect x="43" y="40" width="214" height="120" rx="50" fill="#307565" stroke="#dc985a" strokeWidth="9"/>
            <rect x="54" y="51" width="192" height="98" rx="39" fill="none" stroke="#bce0c4" strokeDasharray="3 5"/>
            {x[1]===0 ? <>
              <rect x="110" y="73" width="41" height="59" rx="5" fill="#ffda8b" transform="rotate(-16 130 102)"/>
              <rect x="146" y="68" width="41" height="59" rx="5" fill="#fff8df" transform="rotate(13 166 98)"/>
              <path d="M167 83l9 15-12 13-9-15z" fill="#c64532"/>
            </> : x[1]===1 ? Array.from({length:16},(_,i)=>
              <rect key={i} x={114+i%4*18} y={64+Math.floor(i/4)*18} width="18" height="18"
                fill={(i+Math.floor(i/4))%2 ? "#834336":"#ffda8b"}/>)
              : ["#fa875d","#ffda8b","#fff8df"].map((fill,i)=>
                <g key={fill} fill={fill} transform={`translate(${112+i*38} ${i===1?90:108})`}>
                  <circle cy="-12" r="11"/><path d="M-5-5h10l10 23h-30z"/>
                </g>)}
            {[[36,100],[264,100],[150,36],[150,164]].slice(0,count).map(([cx,cy],i)=>
              <g key={i}>
                <circle cx={cx} cy={cy} r="20" fill={first===i+1 ? "#ffda8b":"#fff8df"} stroke="#193e37" strokeWidth="3"/>
                <text x={cx} y={cy} dy="6" textAnchor="middle" fill="#193e37" fontWeight="bold">{i+1}</text>
              </g>)}
          </svg>
          <p aria-live="polite">{first ? `Ξεκινά ο παίκτης ${first}` : "Ποιος ξεκινά την παρτίδα;"}</p>
          <button onClick={()=>setFirst(1+Math.floor(Math.random()*count))}>Κλήρωση πρώτου παίκτη</button>
        </aside>
      </section>
    </article>
  </main>
}
