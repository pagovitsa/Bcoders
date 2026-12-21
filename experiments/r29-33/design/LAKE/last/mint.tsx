"use client"

import { useState } from "react"

const names = ["Φτέρη", "Πόθος", "Μονστέρα"]
const greens = ["#215943","#3e7b4f","#6e9a47"]

function Fronds() {
  return <>{[-55,46,-7,68,-76,22,-30].map((angle,i)=>
    <g key={angle} fill={greens[i%3]} transform={"translate(140 189) rotate("+angle+") scale("+(i<3?1:.76)+")"}>
      <path d="M0 0Q-16-103 6-166Q-11-97 5 0Z"/>
      {[0,1,2,3,4,5,6].map(k=>
        <path key={k} transform={"translate("+(-5+k*k*.18)+" "+(-24-k*18)+") scale("+(1-k*.069)+")"}
          d="M0 0Q-22-1-35-32Q-8-30 0-5Q3-29 34-36Q23-6 0 0Z"/>)}
      <path d="M0-139Q-11-152 9-180Q16-164 0-139"/>
    </g>)}</>
}

function Pothos() {
  return <>
    <path d="M55 176Q49 102 131 114M140 183Q78 78 151 42M142 184Q175 86 205 124Q247 170 216 218"
      stroke={greens[0]} strokeWidth="5" fill="none"/>
    {[[127,61,-43],[131,66,-112],[125,95,52],[118,122,-52],[196,123,-57],
      [97,128,26],[63,152,16],[161,140,-15],[217,177,-8],[206,210,29]].map(([x,y,a],i)=>
      <g key={i} transform={"translate("+x+" "+y+") rotate("+a+")"}>
        <path d="M0 0C24-30 60 7 0 58C-63 7-25-30 0 0" fill={greens[i%3]}/>
        <path d="M0 0Q9 17 0 49Q0 21-10 15L1 22Z" fill="#c6d88c"/>
      </g>)}
  </>
}

function Monstera() {
  return <>
    <path d="M129 195Q130 125 73 97M138 190Q162 101 138 43M145 190Q201 129 209 115"
      fill="none" stroke={greens[0]} strokeWidth="6"/>
    {[[135,47,-46,1],[87,78,43,.86],[190,104,-33,.87]].map(([x,y,a,s],i)=>
      <g key={i} transform={"translate("+x+" "+y+") rotate("+a+") scale("+s+")"}>
        <path fill={greens[(i+2)%3]} fillRule="evenodd" d="M0 0C39-49 61-16 58 26L26 21Q28 27 57 37L43 65L18 45Q14 52 38 72L0 104L-34 74Q-12 57-16 53L-42 65L-54 42Q-11 25-23 23L-59 31Q-68-58 0 0ZM24 3A5 9 0 1 1 23.9 3M-34-4a6 10 0 1 1-.1 0"/>
        <path d="M0 0Q8 49 0 97Q3 45-3 6Z" fill="#c6d88c"/>
      </g>)}
  </>
}

function Pot({ id, done, next }: { id:number, done:boolean, next:boolean }) {
  const vessel = ["#dd7948","var(--sun)","#f4b77a"][id]
  return <svg className="pot" viewBox="0 0 280 280" aria-hidden="true">
    {next && <circle cx="140" cy="139" r="128" fill="#ffebae"/>}
    <ellipse cx="145" cy="266" rx="89" ry="9" fill="#b9c9a6"/>
    <path d="M82 187H198L182 258Q140 275 98 258Z" fill={vessel}/>
    <path d="M91 203H187L182 213H94Z" fill="#a24e222e"/>
    <rect x="76" y="180" width="128" height="25" rx="9" fill={vessel}/>
    <ellipse cx="140" cy="184" rx="59" ry="8" fill="#6c3a21"/>
    <g className="leaves">{id===0?<Fronds/>:id===1?<Pothos/>:<Monstera/>}</g>
    <g stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" fill="none">
      {done?<path d="M115 228q6-10 12 0m26 0q6-10 12 0M132 235q8 17 16 0Z"/>:
        <path d="M121 224v4m38-4v4m-25 5q6 7 12 0"/>}
      <path stroke="#b04628" d="M111 236h5m48 0h5"/>
    </g>
    {done && <g fill="var(--sun)">
      <path d="M225 16q0 23 19 23-19 0-19 23 0-23-19-23 19 0 19-23M43 40q0 17 15 17-15 0-15 17 0-17-15-17 15 0 15-17"/>
    </g>}
  </svg>
}

function Sprout() {
  return <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M23 31Q10 35 4 14Q23 14 23 31M26 25Q24 6 45 4Q45 21 26 25" fill="var(--leaf)"/>
    <path d="M24 39Q22 25 33 16M24 35Q22 28 16 25" fill="none" stroke="currentColor" strokeWidth="3"/>
    <path d="M5 43Q24 28 43 43Z" fill="var(--clay)"/>
  </svg>
}

export default function Studio() {
  const [history, setHistory] = useState<number[]>([])
  const [undone, setUndone] = useState<number | null>(null)
  const [today, setToday] = useState(false)
  const last = history[history.length-1]
  const pending = [0,1].filter(i=>!history.includes(i))
  function focusPlant(i?:number) {
    requestAnimationFrame(()=>{
      const target = document.getElementById(i===undefined ? "rewind" : "plantAction"+i)
      const activeFilter = document.querySelector<HTMLButtonElement>(".mint .filters [aria-pressed=true]")
      const next = target ?? activeFilter
      next?.focus()
    })
  }
  function water(i:number) {
    setUndone(null)
    setHistory([...history,i])
    focusPlant(pending.find(n=>n!==i))
  }
  function undo() {
    setUndone(last)
    setHistory(history.slice(0,-1))
    focusPlant(last)
  }

  return <main className="mint" lang="el">
    <style>{styles}</style>
    <div className="desk">
      <header><Sprout/>Ρίζωμα</header>
      <div className="schedule">
        <div>
          <h1>Ώρα για πότισμα</h1>
          <div role="status" data-testid="next">
            {pending.length ? <>Σειρά έχει {pending[0]===0?"η":"ο"} <b>{names[pending[0]]}</b>.</> :
              history.includes(2)?"Όλα ποτισμένα, τα λέμε αύριο!":"Η Μονστέρα έχει σειρά αύριο."}
          </div>
        </div>
        <div className="filters" role="group" aria-label="Προβολή φυτών">
          <button data-testid="all" aria-pressed={!today} onClick={()=>setToday(false)}>Όλα</button>
          <button data-testid="today" aria-pressed={today} onClick={()=>setToday(true)}>Για σήμερα <b data-testid="pending">{pending.length}</b></button>
        </div>
      </div>
      <div className="shelf">
        {names.map((name,i)=>{
          if (today && !pending.includes(i)) return null
          const done = history.includes(i)
          const next = i===pending[0]
          return <article key={i} data-testid={"plant"+i} className={done?"wet":next?"next":i===2?"tomorrow":""}>
            <Pot id={i} done={done} next={next}/>
            <div className="tag">
              <h2>{name}</h2>
              <p>{done?"Ποτίστηκε":i===2?"Αύριο":"Σήμερα"}</p>
              {done ? <div className="finished">
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m4 12 6 6 10-13" fill="none" stroke="currentColor" strokeWidth="3"/>
                </svg>Έτοιμο</div> :
                <button id={"plantAction"+i} data-testid={"water"+i} aria-label={"Πότισα · "+name}
                  onClick={()=>water(i)}>
                  <svg width="20" height="22" viewBox="0 0 20 24" aria-hidden="true">
                    <path fill="currentColor" fillRule="evenodd" d="M10 1C9 5 2 11 2 15a8 8 0 0 0 16 0Q18 11 10 1M5 14Q6 21 11 20Q7 17 7 14Z"/>
                  </svg>Πότισα
                </button>}
            </div>
          </article>
        })}
        {today && !pending.length && <div className="empty" data-testid="empty">
          <Sprout/><h2>Τέλος το πότισμα για σήμερα!</h2>
        </div>}
      </div>
      <div className="recent">
        <span role="status">{undone!==null ? "Αναιρέθηκε το πότισμα · "+names[undone] :
          history.length>0 && <>Ποτίστηκε {last===1?"ο":"η"} {names[last]}.</>}</span>
        {history.length>0 && <button id="rewind" data-testid="undo" aria-label={"Αναίρεση · "+names[last]}
          onClick={undo}>Αναίρεση{undone!==null && " · "+names[last]}</button>}
      </div>
    </div>
  </main>
}

const styles = `
.mint{
 --ink:#14301f;--mute:#435e48;--cream:#f3efe3;--leaf:#3e7b4f;--sun:#e8b23a;--clay:#a63d13;--mint:#e4ead5;
 color:var(--ink);background:var(--cream);font:500 17px/1.45 system-ui,sans-serif;
 padding:0 6vw 24px;min-height:100svh;box-sizing:border-box
}
.mint .desk{max-width:1080px;margin:auto}
.mint header,.mint h1,.mint h2{font:600 32px/1.15 ui-serif,Georgia,serif;letter-spacing:-.03em;margin:0}
.mint header{display:flex;gap:8px;align-items:center;padding:24px 0;border-bottom:1px solid #b6beaa}
.mint .schedule{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:40px 0 28px}
.mint h1{font-size:clamp(36px,4.2vw,56px);margin-bottom:8px}
.mint .schedule b{color:var(--clay)}
.mint .filters{display:flex;align-items:center;gap:4px;padding:4px;border:1px solid #aeb8a1;border-radius:32px}
.mint button,.mint .finished{display:flex;align-items:center;justify-content:center;gap:8px;font:700 16px/1.25 system-ui;min-height:48px;color:inherit;padding:0 24px;border:0;border-radius:28px;background:none}
.mint button{cursor:pointer}
.mint button:focus-visible{outline:3px solid var(--ink);outline-offset:4px}
.mint button[aria-pressed=true]{color:white;background:var(--ink)}
.mint .filters b{color:var(--ink);background:var(--sun);border-radius:100%;min-width:24px;line-height:24px}
.mint .shelf{display:flex;justify-content:center;background:var(--mint);border-radius:64px 8px;position:relative;padding:24px 0 36px}
.mint article{position:relative;flex:0 0 33.333%;text-align:center}
.mint .pot{display:block;width:100%;height:min(24vw,292px)}
.mint .shelf:before{content:"";position:absolute;inset:calc(min(24vw,292px) + 10px) 0 0;background:#fffdf5;border-radius:0 0 64px 8px;border-top:8px solid #b3c597}
.mint .tag{padding-top:24px}
.mint p{font-size:16px;margin:4px 0 16px;color:var(--mute)}
.mint .tag button{border:2px solid;color:var(--clay);margin:auto;min-width:160px;border-radius:24px 6px}
.mint .next h2{color:var(--clay)}
.mint .next button{background:var(--clay);color:white;border-color:var(--clay)}
.mint .tomorrow button{color:var(--mute);border:0;text-decoration:underline;text-underline-offset:4px}
.mint .finished{color:var(--ink)}
.mint .recent{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;font-size:16px;margin-top:16px;gap:8px}
.mint .recent button{color:var(--clay);text-decoration:underline;text-underline-offset:4px;padding:0 8px}
.mint button:hover,.mint .tag button:hover{color:white;background:var(--leaf);border-color:var(--leaf)}
.mint .empty{position:relative;padding:64px 16px;text-align:center}
.mint .empty svg{width:128px;height:128px}
@media(prefers-reduced-motion:no-preference){
 .mint button:active{transform:translateY(2px)}
 .mint .leaves{transform-origin:140px 184px;animation:openLeaf 280ms ease-out}
 .mint .wet .leaves{animation:stretchLeaf 280ms ease-out;transform:scale(1.05)}
 @keyframes openLeaf{from{transform:scale(.88)}}
 @keyframes stretchLeaf{from{transform:scale(.96) rotate(-5deg)}}
}
@media(max-width:740px){
 .mint{padding-inline:4vw}
 .mint header{font-size:26px;padding:12px 0}
 .mint header svg{width:36px;height:36px}
 .mint .schedule{margin:20px 0 16px;align-items:start;flex-direction:column}
 .mint .filters button{min-height:44px;padding:0 20px}
 .mint .shelf{display:block;padding:0;border-radius:32px 6px}
 .mint .shelf:before{display:none}
 .mint article{display:flex;align-items:center;text-align:left;padding:8px;gap:5%}
 .mint article+article{border-top:1px solid #b3c597}
 .mint .pot{width:45%;height:clamp(136px,36vw,176px)}
 .mint .tag{padding:0}
 .mint h2{font-size:26px}
 .mint p{margin:0 0 8px}
 .mint .tag button,.mint .finished{padding:0 14px;min-width:120px;min-height:44px;margin:0}
 .mint .tomorrow button{padding:0;justify-content:flex-start}
 .mint .finished{padding:0;justify-content:flex-start;color:var(--ink)}
 .mint .recent{margin-top:8px}
}`
