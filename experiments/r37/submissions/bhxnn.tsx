"use client"
import {useState} from "react"

const fields = [
  ["Είδος πρόβας","Ανάγνωση","Κίνηση","Τραγούδι"],
  ["Σκηνικά","Κανένα","Φορητά","Ογκώδη"],
  ["Σύνθεση","Δύο ηθοποιοί","Μικρή ομάδα","Όλος ο θίασος"]
] as const

export function decide(_x: number[]): string {
  return "Πράσινη αίθουσα"
}

function change(x:number[], i:number, v:number) {
  return x.map((n,k)=>k===i?v:n)
}

function alternative(x:number[]) {
  for(const [i,f] of fields.entries()){
    for(const [v,label] of f.slice(1).entries()){
      if(x[i]===v) continue
      const next=change(x,i,v)
      const room=decide(next)
      if(room!==decide(x)) return {next,label,room}
    }
  }
}

function summary(x:number[]){
  return fields.map((f,i)=>f[(x[i]??0)+1]).join(" · ")
}

export default function Studio(){
  const [x,set]=useState([0,0,0])
  const [plan,save]=useState<number[][]>([])
  const alt=alternative(x)
  const saved=plan.some(p=>summary(p)===summary(x))
  return <main className="troupe" lang="el">
    <style>{`
      .troupe,.troupe *{box-sizing:border-box}
      .troupe{background:radial-gradient(ellipse at 70% 0,#732641,transparent 65%),#2c1122;
        color:#fff6e3;padding:clamp(14px,5vw,70px);min-height:100vh;font:16px/1.45 Arial,sans-serif}
      .troupe article{max-width:820px;margin:auto}
      .troupe header,.troupe footer,.troupe li{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .troupe h1,.troupe h2,.troupe strong{font:normal clamp(32px,5vw,56px)/1.1 Georgia,serif;margin:10px 0 24px}
      .troupe small{font:bold 12px Arial;letter-spacing:2px;color:#ffcf87}
      .troupe section{display:grid;grid-template-columns:1fr 1fr;border-radius:14px;overflow:hidden;
        background:#fff6e3;color:#31172a;box-shadow:0 12px 40px #17051255}
      .troupe section>div,.troupe aside{padding:clamp(18px,4vw,36px);min-width:0}
      .troupe label{display:block;font-weight:bold;font-size:15px;margin-bottom:16px}
      .troupe button,.troupe select{font:inherit;cursor:pointer;border-radius:7px;min-height:44px}
      .troupe select{display:block;width:100%;margin-top:5px;color:#31172a;background:#fffefa;
        font-weight:normal;font-size:16px;border:1px solid #977e78;padding:9px}
      .troupe aside{border-left:2px dashed #bda987;background:#f5e7cc;display:flex;
        flex-direction:column;justify-content:center;text-align:center;align-items:center;gap:12px}
      .troupe aside small{color:#75344a}
      .troupe strong{font-size:clamp(28px,4vw,42px);color:#125244;margin:0}
      .troupe button{border:1px solid currentColor;padding:9px 14px;background:transparent;color:inherit}
      .troupe button:hover,.troupe select:hover{box-shadow:inset 0 0 0 1px currentColor}
      .troupe :focus-visible{outline:3px solid #0578cc;outline-offset:3px}
      .troupe .add{margin-top:10px;background:#75213d;color:white;border:0;font-weight:bold}
      .troupe button:disabled{background:#315c51;cursor:default}
      .troupe .reset{border:0;padding:5px;color:#75213d;text-decoration:underline}
      .troupe h2{font-size:26px;margin:26px 0 14px}
      .troupe ol{padding:0;margin:0}
      .troupe li{border-top:1px solid #ffffff50;padding:12px 0}
      .troupe li button:first-child{text-align:left;border:0;padding-left:4px}
      @media(max-width:640px){
        .troupe section{grid-template-columns:100%}
        .troupe aside{border:0;border-top:2px dashed #bda987}
        .troupe svg{display:none}
      }
    `}</style>
    <article>
      <header>
        <div><small>ΘΕΑΤΡΟ　/　ΠΡΟΒΕΣ</small><h1>Πού κάνουμε πρόβα;</h1></div>
        <svg aria-hidden="true" width="124" height="100" viewBox="0 0 124 100" fill="none" stroke="#ffcf87" strokeWidth="2">
          <path d="M5 88V12Q62 -4 119 12V88ZM5 12Q62 44 119 12M5 53Q37 51 46 23M119 53Q87 51 78 23M5 53Q26 59 29 88M119 53Q98 59 95 88M0 94H124"/>
          <path fill="#ffcf87" d="M62 40Q64 55 78 56Q64 58 62 73Q60 58 46 56Q60 54 62 40Z"/>
        </svg>
      </header>
      <section>
        <div>
          {fields.map(([label,...options],i)=><label key={label}>{label}
            <select aria-label={label} data-testid={"f"+i} value={x[i]}
              onChange={e=>set(change(x,i,Number(e.target.value)))}>
              {options.map((o,v)=><option key={o} value={v}>{o}</option>)}
            </select>
          </label>)}
          <button type="button" className="reset" data-testid="reset" onClick={()=>set([0,0,0])}>Επαναφορά επιλογών</button>
        </div>
        <aside>
          <small>✦　ΑΙΘΟΥΣΑ ΠΡΟΒΑΣ　✦</small>
          <strong data-testid="answer" aria-live="polite">{decide(x)}</strong>
          <span>{summary(x)}</span>
          <button type="button" className="add" disabled={saved} onClick={()=>save([...plan,x])}>
            {saved?"✓ Στο πρόγραμμα":"+ Προσθήκη στο πρόγραμμα"}
          </button>
          {alt&&<button type="button" data-testid="alternative" onClick={()=>set(alt.next)}>
            Επιλογή «{alt.label}» → {alt.room}
          </button>}
        </aside>
      </section>
      <h2 aria-live="polite">Πρόγραμμα ({plan.length})</h2>
      {!plan.length&&"Πρόσθεσε πρόβες για να δεις τη σειρά τους μέχρι να κλείσεις τη σελίδα."}
      <ol>{plan.map((p,i)=><li key={summary(p)}>
        <button type="button" onClick={()=>set(p)}>{i+1}. {summary(p)}<br/>{decide(p)}</button>
        <button type="button" aria-label={"Αφαίρεση πρόβας "+(i+1)} onClick={()=>save(plan.filter(q=>q!==p))}>×</button>
      </li>)}</ol>
    </article>
  </main>
}
