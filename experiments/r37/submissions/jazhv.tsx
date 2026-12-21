"use client"
import {useState} from "react"

const fields = [
  ["Μέγεθος παρέας", ["Δυάδα","Τριάδα","Τετράδα"]],
  ["Υλικά", ["Κάρτες","Ταμπλό","Μινιατούρες"]],
  ["Ύφος παιχνιδιού", ["Ήσυχο","Με συζήτηση","Με κινήσεις"]]
] as const

export function decide(_x:number[]):string {
  return "Κεντρικό τραπέζι"
}

function alternative(x:number[], answer:string) {
  for (const [i,[field,options]] of fields.entries()) {
    for (const [j,label] of options.entries()) {
      if (x[i]===j) continue
      const next=x.slice()
      next[i]=j
      const result=decide(next)
      if (result!==answer) return {field,label,next,result}
    }
  }
}

export default function Studio(){
  const [x,set]=useState([0,0,0])
  const answer=decide(x)
  const alt=alternative(x,answer)
  const seats=(x[0]??0)+2
  return <main className="pioni">
    <style>{`
      .pioni,.pioni *{box-sizing:border-box}
      .pioni{background:#f8f2e5;color:#163f38;font:16px/1.5 system-ui,sans-serif;max-width:870px;margin:4vh auto;padding:clamp(16px,4vw,42px);border:1px solid #ded5bf;border-radius:22px;overflow-wrap:anywhere}
      .pioni header,.pioni label span,.pioni footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
      .pioni header{font-size:14px;font-weight:750;color:#973d21}
      .pioni header i{display:block;width:28px;height:28px;border-radius:7px;transform:rotate(-12deg);background:radial-gradient(circle,#fff 2px,transparent 3px) center/50% 50% #ad4221}
      .pioni h1{font:700 clamp(30px,5vw,46px)/1.15 Georgia,serif;letter-spacing:-.03em;margin:14px 0 24px}
      .pioni .board{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(20px,4vw,42px)}
      .pioni label{font-weight:650;display:block}
      .pioni label+label{margin-top:16px}
      .pioni label span:before{content:"";width:9px;height:9px;background:#b84825;transform:rotate(45deg)}
      .pioni select,.pioni button,.pioni summary{font:inherit;cursor:pointer;min-height:44px}
      .pioni select{background:#fffdf6;color:#173c36;width:100%;border:1px solid #888c7d;padding:10px;border-radius:9px;margin-top:6px;font-weight:450}
      .pioni select:hover{border-color:#163f38}
      .pioni section{background:#134a41;color:#fff9e9;text-align:center;border-radius:16px;padding:20px;display:grid;align-content:center;justify-items:center;gap:6px}
      .pioni section strong{font:700 clamp(23px,3vw,30px)/1.2 Georgia,serif}
      .pioni section small{color:#ffe0a2;font-size:15px}
      .pioni details{width:100%;margin-top:12px;border-top:1px dashed #85a69a}
      .pioni summary{padding:10px 0;font-weight:600}
      .pioni summary:hover{text-decoration:underline}
      .pioni footer{margin-top:20px}
      .pioni button{max-width:100%;border-radius:24px;padding:9px 18px;font-weight:650;background:#163f38;color:white;border:1px solid #163f38}
      .pioni button+button{background:transparent;color:#163f38;border-radius:12px}
      .pioni button:hover{background:#9e3b1b;color:white;border-color:#9e3b1b}
      .pioni :focus-visible{outline:3px solid #973d21;outline-offset:3px}
      .pioni summary:focus-visible{outline-color:#ffe0a2}
      @media(max-width:640px){.pioni .board{grid-template-columns:100%}.pioni{margin:0 auto}.pioni h1{margin-bottom:18px}}
    `}</style>
    <header><i aria-hidden="true"/>Καφέ επιτραπέζιων παιχνιδιών</header>
    <h1>Πού παίζουμε;</h1>
    <div className="board">
      <div>
        {fields.map(([name,options],i)=><label key={name}>
          <span>{name}</span>
          <select aria-label={name} data-testid={"f"+i} value={x[i]}
            onChange={event=>{
              const next=x.slice()
              next[i]=Number(event.currentTarget.value)
              set(next)
            }}>
            {options.map((option,j)=><option key={option} value={j}>{option}</option>)}
          </select>
        </label>)}
      </div>
      <section aria-label="Πρόταση τραπεζιού">
        <svg width="114" height="96" viewBox="-60 -50 120 100" aria-hidden="true">
          {Array.from({length:seats},(_,i)=><rect key={i} x="-13" y="-48" width="26" height="12" rx="5" fill="#f59068" transform={"rotate("+360*i/seats+")"}/>)}
          <circle r="31" fill="#f4c572"/>
          <circle r="27" fill="none" stroke="#99601d"/>
          <g transform="rotate(-16)">
            <rect x="-15" y="-14" width="19" height="27" rx="3" fill="#a43722"/>
            <rect x="-5" y="-12" width="19" height="27" rx="3" fill="#fffbed" transform="rotate(32)"/>
            <path fill="#134a41" d="M3 -3l5 7-5 7-5-7z"/>
          </g>
        </svg>
        <small>Πρόταση για {seats} άτομα</small>
        <strong data-testid="answer" aria-live="polite">{answer}</strong>
        <details>
          <summary>Δελτίο προετοιμασίας</summary>
          {seats} καρέκλες · {fields[1][1][x[1]??0]} · {fields[2][1][x[2]??0]}
        </details>
      </section>
    </div>
    <footer>
      <button type="button" data-testid="reset" onClick={()=>set([0,0,0])}>Νέα παρέα</button>
      {alt && <button type="button" data-testid="alternative" onClick={()=>set(alt.next)}>
        {alt.field} · {alt.label} → {alt.result}
      </button>}
    </footer>
  </main>
}
