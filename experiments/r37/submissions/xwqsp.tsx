"use client"
import {useState} from 'react'

const fields = [
  ["Διαθέσιμος χρόνος",["Μισή ώρα","Δέκα λεπτά","Μία ώρα"]],
  ["Θέμα",["Μυθολογία","Καθημερινή ζωή","Τεχνικές"]],
  ["Ύφος",["Αφήγηση","Διάλογος","Ηχοτοπίο"]]
] as const

export function decide(x: number[]): string {
  const [,topic,style] = x
  if (style === 1 && (topic === 0 || topic === 1)) return "Φωνές της πόλης"
  if (topic === 0) return "Στα ίχνη των θεών"
  return "Πανόραμα συλλογής"
}

function alternative(x:number[], set:(next:number[])=>void) {
  for (const [i,[label,items]] of fields.entries()) {
    for (const [j,item] of items.entries()) {
      if (j === x[i]) continue
      const next = [...x]
      next[i] = j
      const route = decide(next)
      if (route !== decide(x)) return (
        <button data-testid="alternative" onClick={()=>set(next)}>
          <span>Αλλαγή πεδίου «{label}»</span>
          {item} → {route}
        </button>
      )
    }
  }
  return null
}

export default function Studio(){
  const [x,set] = useState([0,0,0])
  const route = decide(x)
  return <main className="mitos" lang="el">
    <style>{`
    .mitos,.mitos *{box-sizing:border-box}
    .mitos{background:#f7f3e9;color:#133b39;padding:clamp(16px,5vw,68px);font:16px/1.5 system-ui,sans-serif;min-height:100svh;display:grid;place-items:center;overflow-wrap:anywhere}
    .mitos article{width:min(920px,100%);min-width:0}
    .mitos header{color:#943b23;font-size:12px;letter-spacing:.16em;font-weight:750;display:flex;gap:12px;align-items:center}
    .mitos header:before{content:"";width:32px;height:7px;border-block:2px solid}
    .mitos h1,.mitos h2{font:normal clamp(32px,5vw,60px)/1.14 Georgia,serif;margin:12px 0 32px;letter-spacing:-.03em}
    .mitos .tour{display:grid;grid-template-columns:1fr 1.15fr;align-items:center;gap:clamp(25px,6vw,80px);border-top:1px solid #b8bbae;padding-top:30px}
    .mitos .tour>*{min-width:0}
    .mitos label{display:block;font-weight:600;margin-bottom:20px}
    .mitos select,.mitos button{font:inherit;cursor:pointer;color:inherit}
    .mitos select{width:100%;margin-top:7px;padding:12px;font-weight:400;border-radius:6px;border:1px solid #75857d;background:#fffdf6;color-scheme:light}
    .mitos button{border:0;background:none;text-decoration:underline;text-underline-offset:4px;padding:8px 0;min-height:44px}
    .mitos section{background:#103b39;color:#fffaf0;border-radius:14px;padding:clamp(18px,3vw,34px);text-align:center}
    .mitos svg{display:block;width:100%;height:124px;margin-bottom:16px;color:#ffb484}
    .mitos h2{font-size:clamp(27px,3.2vw,38px);margin:7px 0 16px}
    .mitos small{color:#ffcca7;font-size:14px}
    .mitos summary{cursor:pointer;padding:7px;font-size:15px}
    .mitos p{font-size:15px;margin:6px 0}
    .mitos section button{background:#ffbf91;color:#123632;text-decoration:none;padding:12px 8px;border-radius:7px;font-weight:650;width:100%;margin-top:20px}
    .mitos section button:hover{background:#ffd8b9}
    .mitos span{display:block;font-size:13px;font-weight:400;margin-bottom:3px}
    .mitos :focus-visible{outline:3px solid #ad4525;outline-offset:3px}
    .mitos section :focus-visible{outline-color:#fff}
    @media(max-width:700px){
      .mitos .tour{grid-template-columns:100%;gap:16px;padding-top:18px}
      .mitos h1{margin-bottom:18px}
      .mitos label{margin-bottom:10px}
      .mitos svg{height:82px}
    }
    `}</style>
    <article>
      <header>ΜΟΥΣΕΙΟ · ΗΧΗΤΙΚΟΣ ΟΔΗΓΟΣ</header>
      <h1>Ο μίτος της φωνής</h1>
      <div className="tour">
        <div>
          {fields.map(([label,items],i)=><label key={label}>
            {label}
            <select data-testid={'f'+i} value={x[i]} onChange={e=>{
              const next = [...x]
              next[i] = Number(e.target.value)
              set(next)
            }}>
              {items.map((item,j)=><option value={j} key={item}>{item}</option>)}
            </select>
          </label>)}
          <button data-testid="reset" onClick={()=>set([0,0,0])}>↺ Αρχικές επιλογές</button>
        </div>
        <section>
          <svg viewBox="-160 -66 320 132" aria-hidden="true" fill="currentColor">
            {[1,-1].map(side=><g key={side} transform={`scale(${side} 1)`} fill="none" stroke="currentColor" strokeLinecap="round">
              <path d="M12 -41 C45 -64 49 -20 26 -6" strokeWidth="5"/>
              {[10,22,32,14,24,17,7,13,6,2].map((h,i)=>
                <path key={i} d={`M${57+i*10} -${h}v${2*h}`} strokeWidth="2"/>)}
            </g>)}
            <path d="M-21 -57H21V-51H15V-30C52 -16 26 29 9 44L17 53V57H-17V53L-9 44C-26 29 -52 -16 -15 -30V-51H-21Z"/>
            <path d="M-14 -39H14M-32 -11H32M-29 12H29M-31 6l10 -11 10 11 11 -11 11 11 10 -11 10 11" stroke="#103b39" strokeWidth="4" fill="none"/>
          </svg>
          <small>Η διαδρομή σου</small>
          <h2 data-testid="answer" aria-live="polite">{route}</h2>
          <details>
            <summary>Γιατί αυτή η διαδρομή;</summary>
            <p>{route === "Φωνές της πόλης"
              ? "Ο διάλογος με θέμα τη μυθολογία ή την καθημερινή ζωή έχει προτεραιότητα απέναντι στο θέμα μόνο του."
              : x[1] === 0 ? "Η μυθολογία οδηγεί στα ίχνη των θεών, εκτός αν επιλέξεις διάλογο."
              : "Για αυτό το θέμα και ύφος ισχύει η βασική περιήγηση της συλλογής."}</p>
          </details>
          {alternative(x,set)}
        </section>
      </div>
    </article>
  </main>
}
