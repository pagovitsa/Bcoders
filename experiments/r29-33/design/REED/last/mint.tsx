"use client"

import { useLayoutEffect, useRef, useState } from "react"

const names = ["Φτέρη", "Πόθος", "Μονστέρα"]

function Fern() {
  return <g>
    {[-68, -46, -21, 0, 27, 49, 70].map((angle,i) =>
      <g key={angle} fill={["#168452","#176043","#5fa632"][i%3]}
        transform={"translate(150 180) rotate("+angle+") scale("+(1-Math.abs(angle)/260)+")"}>
        <path d="M-3 0 Q-8-56 0-135 Q-2-75 3 0Z"/>
        {Array.from({ length: 10 }, (_,n) =>
          <g key={n} transform={"translate(-3 "+(-26-10*n)+") scale("+(1.15-n*n*.008)+")"}>
            <path d="M0 0Q-25-3-19-20Q-5-17 0 0M0 1Q25-2 23-22Q7-18 0 1"/>
          </g>)}
        <path d="M0-120Q-10-137 2-152Q13-137 0-120"/>
      </g>)}
  </g>
}

function Pothos() {
  return <g>
    <path d="M150 177Q121 60 60 115T81 250M150 180Q117-35 217 98T224 211M147 180Q214 22 102 55" stroke="#255532" strokeWidth="5" fill="none"/>
    {[[64,102,40],[108,51,17],[199,69,-55],[250,137,-10],[133,97,-13],[76,143,54],[206,121,22],[242,181,-24],[41,194,16],[82,205,-18],[163,143,-30]].map(([x,y,a],i) =>
      <g key={x} transform={"translate("+x+" "+y+") rotate("+a+") scale("+(i>6 ? .73 : 1)+")"}>
        <path d="M0 0C-22-25-55 15 0 58C49 11 27-23 0 0" fill={["#668e29","#19794b","#14513d"][i%3]}/>
        <path fill="#d2df5a" d="M1 4Q13-5 18 2L8 16 17 10Q16 22 5 33L9 22 3 27Z"/>
        <path d="M0 0Q-6 28 0 50" fill="none" stroke="#bce266" strokeWidth="1.5"/>
      </g>)}
  </g>
}

function Monstera() {
  return <g>
    {[[97,93,-75,.88],[195,72,65,1],[142,48,8,.95],[106,131,-45,.85],[205,123,30,.96]].map(([x,y,a,s],i) =>
      <g key={x}>
        <path d={"M150 180 Q150 "+(y-12)+" "+x+" "+y} fill="none" stroke="#285032" strokeWidth="5"/>
        <g transform={"translate("+x+" "+y+") rotate("+a+") scale("+s+")"}>
          <path fill={["#267d47","#104432","#42984a","#115740","#27814e"][i]} fillRule="evenodd"
            d="M0 2C-15-23-50-14-51 15L-24 19Q-54 21-50 29L-47 41L-17 32Q-50 50-37 59L-30 65L-14 54L-23 70Q-10 80 0 85Q16 76 22 69L10 51L29 64Q41 55 42 46L18 37L46 39Q54 22 46 21L21 18L50 12C40-21 17-17 0 2M-10 10Q-28 1-27 9Q-25 16-10 10M14 30Q37 33 32 28Q24 24 14 30"/>
          <path d="M0 1Q-7 32 0 84" stroke="#accc5a" strokeWidth="2" fill="none"/>
        </g>
      </g>)}
  </g>
}

function Pot({ id, watered }: { id: number, watered: boolean }) {
  return <svg viewBox="0 0 300 288" aria-hidden="true" className="pot">
    <path d="M25 264V145a125 125 0 0 1 250 0v119" fill={["#fbdc99","#f6ccd1","#d7ddfe"][id]}/>
    <ellipse cx="151" cy="265" rx="111" ry="10" fill="#192d22" opacity=".14"/>
    {id === 0 ? <Fern/> : id === 1 ? <Pothos/> : <Monstera/>}
    <path d="M92 179H208L194 255Q192 266 180 266H120Q108 266 106 255Z" fill={["#f17f51","#ffad45","#eb827d"][id]}/>
    <path d="M92 177h116l-3 20H95Z" fill="#a5411c" opacity=".3"/>
    <rect x="83" y="168" rx="6" width="134" height="22" fill={["#ce492b","#da7331","#be4444"][id]}/>
    <g fill="none" stroke="#273626" strokeWidth="4" strokeLinecap="round">
      <path d={watered ? "M124 221q6-13 12 0m28 0q6-13 12 0M140 230q10 16 20 0" : "M124 218q6 10 12 0m28 0q6 10 12 0m-30 13h8"}/>
    </g>
    {watered && <path d="M47 64l6-18 6 18 15 5-15 5-6 17-6-17-16-5Zm184 114 4-14 5 14 13 5-13 4-5 15-4-15-13-4Z" fill="#fffdf3" stroke="#174536" strokeWidth="2"/>}
  </svg>
}

function Drop() {
  return <svg width="20" height="24" viewBox="0 0 20 24" fill="none" aria-hidden="true">
    <path d="M10 2Q2 12 2 15a8 8 0 0 0 16 0q0-4-8-13ZM6 15q0 3 3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
}

export default function Studio() {
  const [history, record] = useState<number[]>([])
  const [today, filter] = useState(false)
  const pending = [0,1].filter(i => !history.includes(i))
  const last = history.at(-1)
  const waterButtons = useRef<(HTMLButtonElement | null)[]>([])
  const undoButton = useRef<HTMLButtonElement>(null)
  const todayButton = useRef<HTMLButtonElement>(null)
  const previous = useRef(history)
  useLayoutEffect(() => {
    const before = previous.current
    if (history === before) return
    previous.current = history
    const restored = before.length > history.length ? before.at(-1) : undefined
    const target = restored ?? pending[0]
    const plant = target === undefined ? null : waterButtons.current[target]
    const action = plant ?? undoButton.current ?? todayButton.current
    action?.focus()
  })

  return <main className="mint" lang="el">
    <style>{styles}</style>
    <header>
      <svg width="46" height="46" viewBox="0 0 50 50" aria-hidden="true">
        <path fill="currentColor" d="M23 45V31Q2 33 2 11Q23 11 24 30Q24 5 48 4Q48 29 28 29V45Z"/>
        <path d="M13 44q13-8 25 0" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round"/>
      </svg>
      <h1>Ρίζωμα</h1>
      <div className="badge" aria-live="polite">
        <b data-testid="pending">{pending.length}</b> για πότισμα σήμερα
      </div>
    </header>
    <div className="bar">
      <h2 data-testid="next" aria-live="polite">
        {pending.length ? <>Σειρά έχει {pending[0] === 0 ? "η" : "ο"} <i>{names[pending[0]]}</i></>
          : history.includes(2) ? "Έτοιμα και για αύριο!" : <>Για αύριο η <i>Μονστέρα</i></>}
      </h2>
      <div className="filters" role="group" aria-label="Εμφάνιση φυτών">
        <button data-testid="all" aria-pressed={!today} onClick={() => filter(false)}>Όλα</button>
        <button ref={todayButton} data-testid="today" aria-pressed={today} onClick={() => filter(true)}>Για σήμερα</button>
      </div>
    </div>
    <section className="shelf" aria-label="Τα φυτά μου">
      {names.map((name,i) => {
        if (today && !pending.includes(i)) return null
        const watered = history.includes(i)
        return <article key={i} className={i === pending[0] ? "first" : i === 2 ? "later" : ""} data-testid={"plant"+i}>
          <Pot id={i} watered={watered}/>
          <div className="label">
            <h3>{name}</h3>
            <span className={watered ? "done" : ""}>{watered ? "✓ Ποτίστηκε" : i === 2 ? "Αύριο" : "Σήμερα"}</span>
          </div>
          {!watered && <button ref={node => { waterButtons.current[i] = node }} className="water" data-testid={"water"+i} aria-label={"Πότισμα · "+name}
            onClick={() => record([...history,i])}>
            <Drop/> Πότισμα
          </button>}
        </article>
      })}
      {today && !pending.length && <p data-testid="empty">Μπράβο! Όλα τα φυτά για σήμερα ποτίστηκαν.</p>}
    </section>
    <footer>
      {last !== undefined && <button ref={undoButton} data-testid="undo" onClick={() => record(history.slice(0,-1))}>
        <span aria-hidden="true">↶</span> Αναίρεση ποτίσματος · {names[last]}
      </button>}
    </footer>
  </main>
}

const styles = `
.mint {
  --ink:#133d31;--green:#246447;--lime:#d8ee8c;--paper:#fcfaee;
  color:var(--ink);background:var(--paper);min-height:100svh;
  font:17px/1.35 Arial,sans-serif;
  padding:0 max(6%, (100% - 1152px)/2) 32px;
}
.mint * {box-sizing:border-box}
.mint h1,.mint h2,.mint h3 {margin:0;letter-spacing:-.04em}
.mint header,.mint .badge,.mint .bar,.mint .filters,.mint button,.mint .label {display:flex;align-items:center}
.mint header {gap:8px;border-bottom:1px solid;padding:24px 0}
.mint h1 {font:bold 36px Georgia,serif;letter-spacing:-2px}
.mint .badge {margin-left:auto;gap:12px;font-weight:bold}
.mint .badge b {display:grid;place-items:center;background:var(--lime);font-size:21px;width:42px;height:42px;border-radius:60% 48% 60% 42%}
.mint .bar {justify-content:space-between;margin:56px 0 36px;gap:20px;flex-wrap:wrap}
.mint h2 {font:normal clamp(40px,4.2vw,64px)/1.2 Georgia,serif}
.mint h2 i {color:var(--green);box-shadow:inset 0 -.28em var(--lime)}
.mint button {font:inherit;font-weight:bold;cursor:pointer;background:none;border:0;border-radius:28px;min-height:48px;justify-content:center;gap:8px;color:inherit;padding:0 24px}
.mint button:focus-visible {outline:3px solid #99380b;outline-offset:3px}
.mint .filters {border:1px solid var(--ink);border-radius:36px;padding:4px}
.mint .filters button {min-height:42px;font-size:16px}
.mint [aria-pressed=true],.mint .water {background:var(--ink);color:var(--paper)}
.mint [aria-pressed=false]:hover,.mint footer button:hover {background:#e8f4c4}
.mint .shelf {display:flex;justify-content:center}
.mint article {width:33.33%;display:flex;flex-direction:column;align-items:center;gap:16px}
.mint .pot {display:block;width:100%;padding:0 6%;border-bottom:7px double var(--ink)}
.mint .label {gap:8px 14px;flex-wrap:wrap;justify-content:center}
.mint h3 {font-size:28px}
.mint .label span {font-size:15px;color:var(--green);font-weight:bold}
.mint .label .done {background:var(--lime);border-radius:16px;padding:4px 10px;color:var(--ink)}
.mint .water {min-width:180px}
.mint .first .label span {background:var(--lime);color:var(--ink);border-radius:16px;padding:3px 10px}
.mint .first .label span::before {content:"→ "}
.mint .later .water {color:var(--green);border:1px solid;background:none}
.mint .later .water svg {color:currentColor}
.mint .water:hover {background:var(--green);color:var(--paper)}
.mint .water svg {color:var(--lime)}
.mint .shelf p {margin:48px 0;padding:24px;background:var(--lime);font:bold 24px/1.5 Georgia,serif;border-radius:16px}
.mint footer {margin-top:24px;display:flex;justify-content:center}
.mint footer button {text-decoration:underline;text-underline-offset:4px}
.mint footer span {font-size:24px}
@media(max-width:850px) {
  .mint {padding:0 5% 16px}
  .mint header {padding:16px 0;gap:5px}
  .mint header svg {width:32px;height:32px}
  .mint h1 {font-size:27px}
  .mint .badge {gap:6px;font-size:13px}
  .mint .badge b {font-size:16px;width:30px;height:30px}
  .mint .bar,.mint .shelf {max-width:460px;margin:auto}
  .mint .bar {padding:24px 0 16px;gap:16px}
  .mint h2 {font-size:clamp(29px,8.5vw,39px)}
  .mint .filters {width:100%;padding:3px}
  .mint .filters button {width:50%;padding:0;min-height:38px;font-size:15px}
  .mint .shelf {flex-direction:column}
  .mint article {width:100%;display:grid;grid-template-columns:46% 1fr;gap:10px 6%;border-top:1px solid #aeb9a3;padding:6px 0}
  .mint .pot {border-bottom:0;grid-row:span 2;padding:0;width:100%;max-width:166px}
  .mint .label {align-self:end;align-items:start;gap:3px;flex-flow:column nowrap}
  .mint .label:last-child {grid-row:span 2;align-self:center}
  .mint h3 {font-size:23px}
  .mint .water {width:100%;min-width:0;align-self:start;min-height:44px;font-size:15px;padding:0 4px}
  .mint footer {margin-top:12px}
  .mint footer button {padding:0 6px;font-size:15px}
}
`
