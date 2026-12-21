"use client"

import {useState} from "react"

const fields = [
  ["Μορφή λόγου","Μονόλογος","Διάλογος","Επικάλυψη φωνών"],
  ["Απομαγνητοφώνηση","Ελεγμένη","Αυτόματη","Απούσα"],
  ["Γλώσσα έκδοσης","Πρωτότυπη","Άλλη γλώσσα","Δίγλωσση έκδοση"]
] as const

export function decide([voice,text,lang]: number[]): string {
  if (voice===2 && (text===1 || text===2)) return "Διαχωρισμός φωνών"
  if (text===2) return "Απομαγνητοφώνηση"
  return lang ? "Γλωσσική επιμέλεια" : "Έλεγχος ροής"
}

const tips: Record<string,string> = {
  "Διαχωρισμός φωνών":"Σημείωσε πού μιλούν ταυτόχρονα και άκου κάθε κανάλι χωριστά, αν υπάρχει.",
  "Απομαγνητοφώνηση":"Βάλε χρόνο στην αρχή κάθε φράσης και σημείωσε τις αβέβαιες λέξεις.",
  "Γλωσσική επιμέλεια":"Σύγκρινε ονόματα, αριθμούς και ιδιωματισμούς με το πρωτότυπο.",
  "Έλεγχος ροής":"Άκου μερικά δευτερόλεπτα πριν και μετά από κάθε κοπή. Πρόσεξε τις ανάσες."
}

function alternative(x:number[], current:string) {
  for (const [i,[field,...options]] of fields.entries()) {
    for (const [j,option] of options.entries()) {
      if (j===x[i]) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (result!==current) return {field,option,next,result}
    }
  }
}

export default function Studio() {
  const [x,setX] = useState([0,0,0])
  const result = decide(x)
  const alt = alternative(x,result)
  return <main className="cast" lang="el">
    <style>{`
      body{margin:0}
      .cast,.cast *{box-sizing:border-box}
      .cast{min-height:100svh;background:#f4f3ec;color:#162e30;font:16px/1.45 system-ui,sans-serif;padding:clamp(12px,4vw,48px);display:grid;align-content:center;overflow-wrap:anywhere}
      .cast article{width:min(100%,850px);min-width:0;margin:auto}
      .cast header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .cast small{font-weight:750;letter-spacing:1.6px;font-size:12px}
      .cast i{display:inline-block;background:#ee6646;margin-right:10px;width:11px;height:11px;border-radius:50%}
      .cast h1{font-size:clamp(29px,5vw,48px);letter-spacing:-.045em;line-height:1.12;margin:12px 0 28px}
      .cast section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));background:white;border-radius:24px;padding:10px;box-shadow:0 12px 40px #19353510}
      .cast form,.cast aside{padding:clamp(18px,3vw,34px);display:grid;gap:18px;align-content:center}
      .cast label{font-size:15px;font-weight:650;min-width:0}
      .cast select,.cast button,.cast summary{font:inherit;cursor:pointer;color:inherit}
      .cast select{display:block;width:100%;margin-top:7px;border-radius:10px;border:1px solid #778c89;background:white;padding:11px;font-size:16px;font-weight:450}
      .cast button{border:1px solid #70817f;border-radius:10px;background:transparent;padding:8px 14px;font-size:14px;font-weight:600}
      .cast button:hover,.cast select:hover{background:#e2eee8}
      .cast aside{background:#123335;color:white;border-radius:17px;align-content:start}
      .cast svg{width:100%;display:block}
      .cast aside small,.cast summary{color:#caff90}
      .cast h2{margin:5px 0 0;font-size:clamp(21px,3vw,30px);letter-spacing:-.03em;line-height:1.2}
      .cast summary{font-size:15px}
      .cast p{margin:8px 0 0}
      .cast aside button{border:1px solid #89aba6;text-align:left;padding:12px 15px}
      .cast aside button:hover{background:#285354}
      .cast span{display:block;color:#c5dcd9;font-weight:450;margin-bottom:4px}
      .cast :focus-visible{outline:3px solid #e95f34;outline-offset:3px}
      @media(max-width:710px){.cast section{grid-template-columns:minmax(0,1fr)}.cast form{padding:10px 8px 22px;gap:12px}.cast h1{margin-bottom:18px}.cast svg{max-height:52px}}
    `}</style>
    <article>
      <header>
        <small><i/>ΜΟΝΤΑΖ PODCAST</small>
        <button data-testid="reset" onClick={()=>setX([0,0,0])}>Επαναφορά</button>
      </header>
      <h1>Φωνές στον αέρα</h1>
      <section>
        <form aria-label="Απόσπασμα">
          {fields.map(([name,...options],i)=>
            <label key={name}>{name}
              <select data-testid={"f"+i} value={x[i]} onChange={e=>{
                const next = [...x]
                next[i] = Number(e.target.value)
                setX(next)
              }}>
                {options.map((option,j)=><option value={j} key={option}>{option}</option>)}
              </select>
            </label>
          )}
        </form>
        <aside>
          <svg aria-hidden="true" viewBox="0 0 320 66">
            {Array.from("1232547864386421321357432121468985643521213245658489753212134321",(n,i)=>{
              const h=Number(n)*3
              return <rect key={i} x={i*5+1} y={33-h} width="3" height={h*2} rx="1.5" fill={i<36?"#caff90":"#628d87"}/>
            })}
            <path fill="#ff865b" d="M173 0h12l-5 8v58h-2V8z"/>
          </svg>
          <div>
            <small>ΕΠΟΜΕΝΗ ΕΡΓΑΣΙΑ</small>
            <h2 data-testid="answer" aria-live="polite">{result}</h2>
          </div>
          <details>
            <summary>Συμβουλή μοντάζ</summary>
            <p>{tips[result]}</p>
          </details>
          {alt && <button data-testid="alternative" onClick={()=>setX(alt.next)}>
            <span>Άλλαξε πεδίο · {alt.field}</span>
            {alt.option} → {alt.result}
          </button>}
        </aside>
      </section>
    </article>
  </main>
}
