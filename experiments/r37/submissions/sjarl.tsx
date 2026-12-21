"use client"

import { useState } from "react"

const fields = [
  {label:"Μέγεθος παρέας", options:["Δυάδα","Τριάδα","Τετράδα"]},
  {label:"Υλικά", options:["Κάρτες","Ταμπλό","Μινιατούρες"]},
  {label:"Ύφος παιχνιδιού", options:["Ήσυχο","Με συζήτηση","Με κινήσεις"]}
]

export function decide(x: number[]): string {
  // Οι σημειώσεις δανεισμού δεν ορίζουν εξαιρέσεις για το τραπέζι.
  void x
  return "Κεντρικό τραπέζι"
}

function Table({seats, kit}: {seats:number, kit:number}) {
  return <svg viewBox="-110 -90 220 180" width="230" aria-hidden="true"
    style={{maxWidth:"100%",display:"block",margin:"auto"}}>
    <g stroke="#102d25" strokeWidth="2.5">
      {Array.from({length:seats},(_,i)=>
        <g key={i} transform={`rotate(${i*360/seats+90})`}>
          <rect x="-19" y="-84" width="38" height="31" rx="10" fill="#fc7852"/>
          <path d="M-14 -76Q0 -82 14 -76" fill="none" strokeLinecap="round"/>
        </g>)}
      <circle cy="4" r="61" fill="#bc7e34"/>
      <circle r="61" fill="#ffd675"/>
      <circle r="54" fill="none" stroke="#dfa548" strokeWidth="1.5"/>
      {kit===0 ? [-24,0,24].map((a,i)=>
        <g key={a} transform={`rotate(${a} 0 38)`}>
          <rect x="-15" y="-26" width="30" height="46" rx="4" fill="#fffdf3"/>
          <path d="M0 -14L8 -3 0 8 -8 -3Z" stroke="none" fill={i===1?"#143e35":"#de4724"}/>
        </g>) : kit===1 ?
        <g transform="rotate(12)">
          <rect x="-32" y="-32" width="64" height="64" rx="3" fill="#fffdf3"/>
          {Array.from({length:8},(_,i)=><rect key={i} x={i%2*32+(Math.floor(i/2)%2)*16-32}
            y={Math.floor(i/2)*16-32} width="16" height="16" stroke="none" fill="#245746"/>)}
        </g> :
        ["#fffdf3","#fc7852","#42816b"].map((color,i)=>
          <g key={color} transform={`translate(${(i-1)*23} ${i===1?-15:10})`} fill={color}>
            <path d="M-4 -5L-10 14H10L4 -5Z"/><circle cy="-9" r="8"/>
          </g>)}
    </g>
  </svg>
}

export default function Studio() {
  const [values,set] = useState([0,0,0])
  const [ready,mark] = useState(false)
  function change(next:number[]) {
    set(next)
    mark(false)
  }
  const seats = values[0]! + 2
  const answer = decide(values)
  function alternative() {
    for (const [i,field] of fields.entries()) {
      for (const [j,option] of field.options.entries()) {
        if (values[i]===j) continue
        const next = [...values]
        next[i] = j
        const result = decide(next)
        if (result!==answer) return <button data-testid="alternative" onClick={()=>change(next)}>
          Δοκίμασε {option} → {result}
        </button>
      }
    }
    return null
  }
  return <main className="gamecafe" lang="el">
    <style>{`
      .gamecafe{background:#faf5e8;color:#153f34;font:16px/1.4 Arial,sans-serif;padding:clamp(14px,4vw,46px);max-width:900px;margin:auto;border-radius:22px}
      .gamecafe *{box-sizing:border-box}
      .gamecafe header,.gamecafe .club,.gamecafe .check{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
      .gamecafe header{justify-content:space-between;margin-bottom:24px}
      .gamecafe .club{font-size:14px;font-weight:bold}
      .gamecafe button,.gamecafe select{font:inherit;background:#fffef8;color:inherit;cursor:pointer;border:1.5px solid #547269;border-radius:10px;min-height:44px;padding:8px 12px}
      .gamecafe button{font-size:14px;font-weight:bold;border-radius:24px}
      .gamecafe button:hover,.gamecafe select:hover{background:#ffe5a7}
      .gamecafe :focus-visible{outline:3px solid #175cc4;outline-offset:3px}
      .gamecafe article{display:grid;grid-template-columns:1fr 1fr;gap:clamp(20px,5vw,56px);align-items:center}
      .gamecafe h1{font: bold clamp(32px,5vw,52px)/1.1 Georgia,serif;letter-spacing:-.04em;margin:0 0 23px}
      .gamecafe label{display:block;font-size:15px;font-weight:bold;margin:16px 0 0}
      .gamecafe select{display:block;margin-top:6px;width:100%;font-size:17px;font-weight:400;height:48px}
      .gamecafe aside{background:#153f34;color:#fffbed;text-align:center;border-radius:22px;padding:22px 14px;box-shadow:0 5px #0e2e27}
      .gamecafe small{color:#ffda8b;font-size:12px;letter-spacing:.14em;font-weight:bold}
      .gamecafe h2{margin:5px 0 12px;font: bold clamp(23px,3vw,32px)/1.15 Georgia,serif}
      .gamecafe p{font-size:14px;max-width:32ch;margin:10px auto}
      .gamecafe .check{justify-content:center;min-height:46px;color:#153f34;background:#ffda8b;border-radius:12px;cursor:pointer;padding:7px}
      .gamecafe input{width:20px;height:20px;accent-color:#153f34;margin:0}
      @media(max-width:670px){.gamecafe article{grid-template-columns:100%}.gamecafe header{margin-bottom:16px}.gamecafe aside svg{width:160px}}
    `}</style>
    <header>
      <div className="club">
        <svg width="35" height="35" viewBox="-18 -18 36 36" aria-hidden="true">
          <rect x="-15" y="-15" width="30" height="30" rx="7" fill="#fc7852" transform="rotate(-10)"/>
          <path d="M-7 -5h.1M0 0h.1M7 5h.1" stroke="#153f34" strokeWidth="5" strokeLinecap="round"/>
        </svg>Καφέ επιτραπέζιων
      </div>
      <button data-testid="reset" onClick={()=>change([0,0,0])}>↺ Από την αρχή</button>
    </header>
    <article>
      <div>
        <h1>Πού παίζουμε;</h1>
        {fields.map((f,i)=><label key={f.label}>{f.label}
          <select data-testid={`f${i}`} value={values[i]!} onChange={e=>{
            const next = [...values]
            next[i] = Number(e.target.value)
            change(next)
          }}>
            {f.options.map((o,j)=><option key={o} value={j}>{o}</option>)}
          </select>
        </label>)}
        {alternative()}
      </div>
      <aside>
        <small>ΠΡΟΤΑΣΗ</small>
        <h2 data-testid="answer" aria-live="polite">{answer}</h2>
        <Table seats={seats} kit={values[1]!}/>
        <p>Ισχύει η προεπιλογή. Δεν έχει δοθεί ειδικός κανόνας για το τραπέζι.</p>
        <label className="check"><input type="checkbox" checked={ready} onChange={e=>mark(e.target.checked)}/>
          Έτοιμες οι {seats} θέσεις
        </label>
      </aside>
    </article>
  </main>
}
