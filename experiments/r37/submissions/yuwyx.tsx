"use client"

import { useState } from 'react'

const fields = [
  ['Είδος','Ποίηση','Κόμικς','Πεζογραφία'],
  ['Κοινό','Ενήλικες','Έφηβοι','Παιδιά'],
  ['Σήμανση','Καμία','Πρόταση','Νέα έκδοση']
] as const
const initial = [0,0,0]

export function decide(_x: number[]): string {
  return 'Ράφι συλλογής'
}

function alternative(x:number[]) {
  const current = decide(x)
  for (const [i,field] of fields.entries()) {
    for (const [j,option] of field.slice(1).entries()) {
      if (j === x[i]) continue
      const next = x.map((n,k) => i === k ? j : n)
      const answer = decide(next)
      if (answer !== current) return {next,option,answer}
    }
  }
}

export default function Studio() {
  const [book,setBook] = useState(initial)
  const [count,setCount] = useState(0)
  const alt = alternative(book)
  return <section className="shelf" lang="el" aria-label="Ταξινόμηση βιβλίων">
    <style>{`
      .shelf,.shelf *{box-sizing:border-box}
      .shelf{max-width:820px;margin:4vh auto;padding:clamp(14px,4vw,36px);color:#193d37;background:#faf6ec;border:1px solid #dcd5c4;border-radius:16px;font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere;box-shadow:0 12px 40px #30342712}
      .shelf header,.shelf footer,.shelf .line{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .shelf header{padding-bottom:20px;border-bottom:3px double #b8b49f}
      .shelf h1,.shelf output{font:bold clamp(28px,5vw,41px)/1.15 Georgia,serif;letter-spacing:-.03em;margin:4px 0}
      .shelf small{font-size:14px;font-weight:650;letter-spacing:.04em}
      .shelf header small{color:#92412b}
      .shelf .grid{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin:24px 0}
      .shelf label{display:block;font-weight:650}
      .shelf select,.shelf button{font:inherit;color:inherit;max-width:100%;border-radius:8px;min-height:44px;cursor:pointer}
      .shelf select{display:block;width:100%;font-weight:400;background:#fffdf7;border:1px solid #939586;margin:5px 0 14px;padding:8px 12px}
      .shelf button{font-size:15px;font-weight:600;background:transparent;border:0;text-decoration:underline;text-underline-offset:4px;padding:6px 2px}
      .shelf button:hover{background:#193d3710}
      .shelf :focus-visible{outline:3px solid #ad4524;outline-offset:3px}
      .shelf .ticket{background:#143f39;color:#fffbed;padding:24px;border-radius:10px;display:flex;flex-direction:column;justify-content:space-between;gap:22px;align-items:flex-start}
      .shelf .ticket small{color:#ffdc9b}
      .shelf output{display:block;font-size:clamp(27px,4vw,35px);margin-top:8px}
      .shelf .ticket button{background:#ffdc9b;color:#213b33;width:100%;text-decoration:none;padding:10px}
      .shelf .ticket button:hover{background:#ffebc5}
      .shelf .ticket button:focus-visible{outline-color:white}
      .shelf footer{border-top:1px solid #cfc8b6;padding-top:14px;min-height:60px}
      .shelf footer b{font: bold 24px Georgia,serif;color:#92412b;margin-left:6px}
      @media(max-width:620px){.shelf .grid{grid-template-columns:1fr;gap:12px;margin:16px 0}.shelf header svg{display:none}.shelf .ticket{padding:18px;gap:16px}.shelf select{margin-bottom:8px}}
    `}</style>
    <header>
      <div><small>Βιβλιοθήκη / Ταξινόμηση</small>
        <h1>Το επόμενο ράφι</h1></div>
      <svg width="106" height="72" viewBox="0 0 106 72" aria-hidden="true">
        <rect x="7" y="15" width="17" height="49" rx="2" fill="#b65033"/>
        <rect x="26" y="4" width="20" height="60" rx="2" fill="#193d37"/>
        <rect x="48" y="20" width="12" height="44" rx="2" fill="#dfad58"/>
        <g transform="rotate(-21 81 64)">
          <rect x="81" y="10" width="17" height="54" rx="2" fill="#3c7062"/>
          <path stroke="#faf6ec" strokeWidth="2" d="M84 17H95M84 50H95"/>
        </g>
        <path stroke="#faf6ec" strokeWidth="2" d="M10 24H21M10 28H21M30 13H42M30 54H42M30 58H42"/>
        <path stroke="#193d37" strokeWidth="3" d="M1 66H105"/>
      </svg>
    </header>
    <div className="grid">
      <div>
        {fields.map(([label,...options],i) =>
          <label key={label}>{label}
            <select data-testid={'f'+i} value={String(book[i])} onChange={e=>{
              const v = Number(e.currentTarget.value)
              setBook(book.map((n,k)=>i===k?v:n))
            }}>
              {options.map((o,j)=><option key={o} value={j}>{o}</option>)}
            </select>
          </label>
        )}
        <button type="button" data-testid="reset" onClick={()=>setBook(initial)}>Επαναφορά επιλογών</button>
      </div>
      <div className="ticket">
        <div><small>Θέση βιβλίου</small>
          <output aria-live="polite" data-testid="answer">{decide(book)}</output>
        </div>
        {alt && <button type="button" data-testid="alternative" onClick={()=>setBook(alt.next)}>
          Με {alt.option} → {alt.answer}
        </button>}
        <button type="button" onClick={()=>setCount(n=>n+1)}>Το τοποθέτησα (+1)</button>
      </div>
    </div>
    <footer>
      <span aria-live="polite" aria-atomic="true">Βιβλία στη βάρδια <b>{count}</b></span>
      {count>0 && <button type="button" onClick={()=>setCount(n=>Math.max(0,n-1))}>Αναίρεση τελευταίου</button>}
    </footer>
  </section>
}
