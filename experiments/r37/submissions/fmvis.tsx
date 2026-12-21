"use client"
import {useState} from "react"

const fields = [
  ["Διαθέσιμος χρόνος","Μισή ώρα","Δέκα λεπτά","Μία ώρα"],
  ["Θέμα","Μυθολογία","Καθημερινή ζωή","Τεχνικές"],
  ["Ύφος","Αφήγηση","Διάλογος","Ηχοτοπίο"]
] as const

export function decide(x: number[]): string {
  if (x[0] === 1) return "Ένα έκθεμα"
  if (x[1] === 0) return "Στα ίχνη των θεών"
  return "Πανόραμα συλλογής"
}

export default function Studio(){
  const [values,set] = useState([0,0,0])
  const answer = decide(values)
  const change = (i:number,j:number) => values.map((v,k)=>k===i?j:v)
  const alt = fields.flatMap((f,i)=>f.slice(1).map((label,j)=>{
    const next = change(i,j)
    return {next,label,route:decide(next)}
  })).find(a=>a.route!==answer)

  return <main className="mitos" lang="el">
    <style>{`
    .mitos,.mitos *{box-sizing:border-box}
    .mitos{background:#f8f3e7;color:#213932;font:16px/1.5 system-ui,sans-serif;
      padding:clamp(16px,5vw,68px);min-height:100svh;display:grid;align-content:center;
      grid-template-columns:minmax(0,940px);justify-content:center;overflow-wrap:anywhere}
    .mitos article{display:grid;grid-template-columns:1fr 1fr;gap:clamp(24px,6vw,86px)}
    .mitos section{min-width:0}
    .mitos small{font:bold 12px/1.5 system-ui;letter-spacing:2px;color:#8f4028}
    .mitos h1,.mitos h2{font:normal clamp(36px,4.7vw,60px)/1.08 Georgia,serif;
      letter-spacing:-.03em;margin:12px 0 30px}
    .mitos label{display:block;font-weight:600;margin:0 0 16px}
    .mitos select,.mitos button{font:inherit;color:inherit;cursor:pointer}
    .mitos select{display:block;font-weight:400;background:#fffdf6;border:1px solid #827d6d;
      margin-top:5px;width:100%;padding:11px;border-radius:6px}
    .mitos button{border:0;background:none;min-height:44px;text-decoration:underline;
      text-underline-offset:4px;padding:4px 0}
    .mitos summary{cursor:pointer;padding:12px 0;font-weight:600}
    .mitos details{margin-top:8px;border-top:1px solid #c7c1af}
    .mitos :focus-visible{outline:3px solid #a93c18;outline-offset:3px}
    .mitos .print{background:#143e37;color:#fff4db;text-align:center;align-self:start;
      padding:0 clamp(16px,3vw,34px) 28px;border-radius:50% 50% 8px 8px / 145px 145px 8px 8px}
    .mitos svg{display:block;width:100%;max-width:358px;margin:0 auto 12px}
    .mitos .print small{color:#f7b28d}
    .mitos h2{font-size:clamp(30px,3.3vw,43px);margin-bottom:24px}
    .mitos .print button{display:block;background:#f8eaca;color:#213932;
      padding:12px;width:100%;text-decoration:none;border-radius:5px;outline-color:#ffc39a}
    .mitos .print button:hover{background:#ffc39a}
    .mitos button:hover,.mitos summary:hover{text-decoration:underline}
    @media(max-width:720px){
      .mitos article{grid-template-columns:minmax(0,1fr)}
      .mitos .print{border-radius:8px}
      .mitos svg{max-width:195px;margin-bottom:0}
      .mitos h1{margin-bottom:20px}
    }
    `}</style>
    <article>
      <section>
        <small>ΜΟΥΣΕΙΟ　/　ΗΧΗΤΙΚΟΣ ΟΔΗΓΟΣ</small>
        <h1>Ο μίτος της φωνής</h1>
        {fields.map(([title,...options],i)=>
          <label key={title}>{title}
            <select data-testid={"f"+i} value={values[i]!}
              onChange={e=>set(change(i,Number(e.target.value)))}>
              {options.map((o,j)=><option key={o} value={j}>{o}</option>)}
            </select>
          </label>)}
        <button type="button" data-testid="reset" onClick={()=>set([0,0,0])}>Επαναφορά επιλογών</button>
        <details>
          <summary>Πώς επιλέγεται η διαδρομή;</summary>
          Στα δέκα λεπτά προέχει πάντα το «Ένα έκθεμα». Με περισσότερο χρόνο,
          η μυθολογία οδηγεί «Στα ίχνη των θεών» και τα άλλα θέματα στο
          «Πανόραμα συλλογής». Το ύφος δεν αλλάζει τη διαδρομή.
        </details>
      </section>
      <section className="print">
        <svg viewBox="0 0 340 248" aria-hidden="true">
          <circle cx="170" cy="130" r="103" fill="#ef956c"/>
          <circle cx="170" cy="130" r="112" fill="none" stroke="#ef956c"/>
          <g fill="#143e37">
            <path d="M142 68h56v8h-8v22c0 12 23 10 23 32 0 32-35 48-35 63l12 6v5h-40v-5l12-6c0-15-35-31-35-63 0-22 23-20 23-32V76h-8Z"/>
            <path d="M154 86c-43-23-44 13-21 39m53-39c43-23 44 13 21 39" fill="none" stroke="#143e37" strokeWidth="7"/>
          </g>
          <path d="M150 83h40m-41 16h42m-55 18h68m-66 37h64" stroke="#ef956c" strokeWidth="3"/>
          <g stroke="#fff1d2" strokeWidth="3" strokeLinecap="round">
            {Array.from({length:39},(_,i)=>{
              const h=[3,9,15,7,21,11,5][i%7]!
              return <path key={i} d={`M${18+8*i} ${136-h}v${2*h}`}/>
            })}
          </g>
        </svg>
        <small>Η ΔΙΑΔΡΟΜΗ ΣΟΥ</small>
        <h2 data-testid="answer" aria-live="polite">{answer}</h2>
        {alt && <button type="button" data-testid="alternative" onClick={()=>set(alt.next)}>
          Δοκίμασε «{alt.label}»<br/><strong>→ {alt.route}</strong>
        </button>}
      </section>
    </article>
  </main>
}
