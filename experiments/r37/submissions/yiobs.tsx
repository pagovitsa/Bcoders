"use client"
import {useState} from "react"

const fields = [
  ["Μορφή λόγου", ["Μονόλογος", "Διάλογος", "Επικάλυψη φωνών"]],
  ["Απομαγνητοφώνηση", ["Ελεγμένη", "Αυτόματη", "Απούσα"]],
  ["Γλώσσα έκδοσης", ["Πρωτότυπη", "Άλλη γλώσσα", "Δίγλωσση έκδοση"]]
] as const

const jobs = [
  ["Έλεγχος ροής", "Άκουσε τις παύσεις πριν και μετά από κάθε κοπή."],
  ["Γλωσσική επιμέλεια", "Σύγκρινε ονόματα και όρους με το πρωτότυπο."],
  ["Διαχωρισμός φωνών", "Σημείωσε πού αρχίζει και τελειώνει κάθε ταυτόχρονη φράση."],
  ["Απομαγνητοφώνηση", "Πέρασε κάθε αλλαγή ομιλητή σε νέα γραμμή."]
] as const

function job([voice,text,lang]: number[]) {
  if (voice === 2 && (text === 1 || text === 2)) return jobs[2]
  if (text === 2) return jobs[3]
  if (lang === 1 || lang === 2) return jobs[1]
  return jobs[0]
}

export function decide(x: number[]): string {
  return job(x)[0]
}

function alternative(x: number[]) {
  for (const [i, [label, options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (result !== decide(x)) return {label,option,next,result}
    }
  }
}

export default function Studio() {
  const [x,set] = useState([0,0,0])
  const alt = alternative(x)
  return <main className="radioCut" lang="el">
    <style>{`
      .radioCut{background:#f4f1e8;color:#142f30;font:16px/1.5 system-ui,sans-serif;padding:clamp(12px,4vw,48px);min-height:100vh;overflow-wrap:anywhere}
      .radioCut *,.radioCut{box-sizing:border-box}
      .radioCut article{max-width:920px;margin:3vh auto}
      .radioCut header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .radioCut small{font:bold 13px/1.5 monospace;letter-spacing:1px}
      .radioCut header small:before{content:"";display:inline-block;background:#ee532e;width:11px;height:11px;border-radius:50%;margin-right:9px}
      .radioCut h1{font-size:clamp(30px,5vw,54px);line-height:1.13;letter-spacing:-.04em;margin:20px 0 30px}
      .radioCut section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));border-radius:24px;background:#fffdf9;box-shadow:0 12px 40px #13302e10}
      .radioCut section>div,.radioCut aside{padding:clamp(16px,3vw,34px);min-width:0}
      .radioCut button,.radioCut select{color:inherit;font:inherit;cursor:pointer;background:transparent;border:1px solid #819390;border-radius:10px;padding:10px 12px;min-height:46px}
      .radioCut button:hover,.radioCut select:hover{border-color:currentColor;box-shadow:0 0 0 1px}
      .radioCut :focus-visible{outline:3px solid #e85524;outline-offset:3px}
      .radioCut label{display:block;font-weight:650}
      .radioCut label span{font:14px monospace;color:#506965;margin-right:10px}
      .radioCut select{display:block;margin:8px 0 24px;width:100%;background:#fff;font-weight:400}
      .radioCut select:last-child{margin-bottom:0}
      .radioCut aside{border-radius:23px;background:#123737;color:#fff;display:flex;flex-direction:column;align-items:flex-start}
      .radioCut aside small{color:#a1edcb}
      .radioCut strong{font-size:clamp(21px,3vw,32px);line-height:1.2;margin:10px 0 16px}
      .radioCut summary{cursor:pointer;text-decoration:underline;text-underline-offset:4px;padding:9px 0}
      .radioCut details{margin-bottom:20px}
      .radioCut aside button{margin-top:auto;text-align:left;background:#c6f4d8;color:#163737;width:100%;padding:14px 18px;font-size:15px}
      .radioCut b{display:block;font-size:17px}
      .radioCut svg{width:100%;height:auto;margin:0 0 24px}
    `}</style>
    <article>
      <header>
        <small>ΜΟΝΤΑΖ PODCAST</small>
        <button data-testid="reset" onClick={()=>set([0,0,0])}>↺ Επαναφορά</button>
      </header>
      <h1>Φωνές στον αέρα</h1>
      <section>
        <div>
          {fields.map(([name,options],i)=>
            <div key={name} style={{marginTop:i?22:0}}>
              <label htmlFor={"clip"+i}><span aria-hidden="true">0{i+1}</span>{name}</label>
              <select id={"clip"+i} data-testid={"f"+i} value={x[i]}
                onChange={e=>set(x.map((v,k)=>k===i?Number(e.target.value):v))}>
                {options.map((option,j)=><option key={option} value={j}>{option}</option>)}
              </select>
            </div>)}
        </div>
        <aside>
          <svg aria-hidden="true" viewBox="0 0 320 60">
            {Array.from({length:64},(_,i)=>{
              const h=2+Math.abs(Math.sin(i*.22)*Math.cos(i*.79))*24
              return <rect key={i} x={i*5} y={30-h} width="3" height={2*h} rx="1.5" fill={i<25?"#ff976f":"#75caaa"}/>
            })}
            <path fill="#fff" d="M119 0h10l-4 6v54h-2V6z"/>
          </svg>
          <small>ΕΠΟΜΕΝΗ ΕΡΓΑΣΙΑ</small>
          <strong aria-live="polite" data-testid="answer">{decide(x)}</strong>
          <details>
            <summary>Πώς ξεκινάω;</summary>
            {job(x)[1]}
          </details>
          {alt && <button data-testid="alternative" onClick={()=>set(alt.next)}>
            Δοκίμασε άλλη επιλογή · {alt.label}
            <b>{alt.option} → {alt.result}</b>
          </button>}
        </aside>
      </section>
    </article>
  </main>
}
