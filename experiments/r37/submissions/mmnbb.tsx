"use client"

import { useState } from 'react'

const fields = [
  {label:'Μέγεθος παρέας', options:['Δυάδα','Τριάδα','Τετράδα']},
  {label:'Υλικά', options:['Κάρτες','Ταμπλό','Μινιατούρες']},
  {label:'Ύφος παιχνιδιού', options:['Ήσυχο','Με συζήτηση','Με κινήσεις']}
]

// Οι σημειώσεις αφορούν μόνο τον δανεισμό παιχνιδιών.
export function decide(_x:number[]):string {
  return 'Κεντρικό τραπέζι'
}

function change(x:number[], i:number, j:number) {
  return x.map((v,k)=>k===i ? j : v)
}

function alternative(x:number[]) {
  for (const [i,field] of fields.entries()) {
    for (const [j,option] of field.options.entries()) {
      if (j===x[i]) continue
      const next=change(x,i,j)
      const answer=decide(next)
      if (answer!==decide(x)) return {next,option,answer}
    }
  }
}

export default function Studio() {
  const [x,setX]=useState([0,0,0])
  const [turn,setTurn]=useState(0)
  const count=2+(x[0]??0)
  const alt=alternative(x)
  function choose(next:number[]) {
    if (next[0]!==x[0]) setTurn(0)
    setX(next)
  }
  return <main className="gameCafe">
    <style>{`
      .gameCafe,.gameCafe *{box-sizing:border-box}
      .gameCafe{background:#f7f0dd;color:#143f36;font:16px/1.4 system-ui,sans-serif;min-height:100svh;display:grid;place-items:center;padding:clamp(10px,4vw,48px)}
      .gameCafe article{width:min(100%,820px);min-width:0;background:#fffdf6;border:2px solid;border-radius:26px;box-shadow:0 6px #143f36;display:grid;grid-template-columns:1fr 1fr;padding:10px}
      .gameCafe section{padding:clamp(16px,3vw,34px);min-width:0}
      .gameCafe small{font-weight:800;letter-spacing:.13em;font-size:12px}
      .gameCafe h1{font-size:clamp(26px,4vw,39px);line-height:1.15;letter-spacing:-.045em;margin:8px 0 24px}
      .gameCafe label{display:block;font-weight:650;font-size:15px;margin-bottom:16px}
      .gameCafe select,.gameCafe button{font:inherit;color:inherit;cursor:pointer;min-height:44px;border-radius:11px}
      .gameCafe select{display:block;width:100%;margin-top:5px;background:white;padding:8px 12px;border:1.5px solid #79918a;font-size:16px;font-weight:500}
      .gameCafe select:hover{border-color:#143f36}
      .gameCafe button{border:0;font-weight:700;padding:8px 14px;background:#ffe1b9}
      .gameCafe button:hover{background:#ffc271}
      .gameCafe :focus-visible{outline:3px solid #ae3714;outline-offset:3px}
      .gameCafe .felt{border-radius:17px;color:#fffdf6;background:#135444;text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center}
      .gameCafe .felt small{color:#ffe29e}
      .gameCafe h2{font-size:clamp(22px,3vw,29px);margin:5px 0;letter-spacing:-.025em}
      .gameCafe .table{width:min(78%,186px);height:124px;margin:42px auto 28px;border:3px solid #f0bf74;outline:1px dashed #ffffff7d;outline-offset:-10px;border-radius:36px;background:#206953;position:relative;display:grid;place-items:center;color:#fff1cf;font-size:52px;box-shadow:0 5px #0e3c31}
      .gameCafe b{position:absolute;width:37px;height:37px;border:2px solid #173b32;border-radius:50%;font:bold 17px/33px system-ui;background:#fffdf6;color:#143f36;box-shadow:0 3px #122e25}
      .gameCafe b:first-of-type{top:-21px}
      .gameCafe b:nth-of-type(2){bottom:-21px}
      .gameCafe b:nth-of-type(3){left:-21px}
      .gameCafe b:nth-of-type(4){right:-21px}
      .gameCafe b.active{background:#ffbf59;outline:2px solid #ffbf59;outline-offset:2px}
      .gameCafe p{margin:10px 0;font-weight:600}
      .gameCafe .felt button{background:#ffca73;color:#16382e;box-shadow:0 3px #0a332a}
      .gameCafe .felt button:hover{background:#ffdda2}
      .gameCafe .felt button:focus-visible{outline-color:white}
      @media(max-width:680px){
        .gameCafe article{grid-template-columns:100%;max-width:430px}
        .gameCafe section{padding:16px}
        .gameCafe h1{margin-bottom:14px}
        .gameCafe label{margin-bottom:10px}
        .gameCafe .table{height:94px;margin:28px auto 22px}
      }
    `}</style>
    <article>
      <section>
        <small>⚄ ΚΑΦΕ ΕΠΙΤΡΑΠΕΖΙΩΝ</small>
        <h1>Πού παίζουμε;</h1>
        {fields.map((f,i)=><label key={f.label}>{f.label}
          <select data-testid={'f'+i} value={x[i]??0}
            onChange={e=>choose(change(x,i,Number(e.target.value)))}>
            {f.options.map((o,j)=><option value={j} key={o}>{o}</option>)}
          </select>
        </label>)}
        <button type="button" data-testid="reset" onClick={()=>{setX([0,0,0]);setTurn(0)}}>↺ Νέα παρέα</button>
      </section>
      <section className="felt">
        <small>ΠΡΟΤΑΣΗ ΓΙΑ {count} ΠΑΙΚΤΕΣ</small>
        <h2 data-testid="answer" aria-live="polite">{decide(x)}</h2>
        {alt && <button type="button" data-testid="alternative" onClick={()=>choose(alt.next)}>Με επιλογή «{alt.option}» → {alt.answer}</button>}
        <div className="table" aria-hidden="true">
          {['♠','▦','♞'][x[1]??0]}
          {Array.from({length:count},(_,i)=><b key={i} className={turn===i?'active':''}>{i+1}</b>)}
        </div>
        <p aria-live="polite">Σειρά του παίκτη {turn+1}</p>
        <button type="button" onClick={()=>setTurn(t=>(t+1)%count)}>Επόμενος παίκτης →</button>
      </section>
    </article>
  </main>
}
