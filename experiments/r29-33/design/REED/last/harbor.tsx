"use client"

import { useLayoutEffect, useRef, useState } from "react"

const trips = [
  { to: "Καλλιθέα", time: "08:15", seats: 3, sky: "#b1dfed", sun: "#ffb128", sea: "#036d92" },
  { to: "Λίνδος", time: "11:40", seats: 2, sky: "#6ccedc", sun: "#ffeb94", sea: "#075bb0" },
  { to: "Σύμη", time: "17:20", seats: 5, sky: "#ffb284", sun: "#f35730", sea: "#314e99" }
]

function Passage({ route }: { route: number }) {
  const { sky, sun, sea } = trips[route]
  return <svg className="print" viewBox="0 0 480 192" aria-hidden="true">
    <rect width="480" height="192" fill={sky}/>
    <circle cx={[115,185,351][route]} cy={[92,53,107][route]} r="43" fill={sun}/>
    <path d="M0 123L29 98 62 91 122 122 154 116 188 125 336 119 381 98 421 104 480 69V149H0Z" fill={sea} opacity=".42"/>
    <path d="M0 108L18 91 77 103 110 124 225 132 352 131 392 111 449 97 480 87V150H0Z" fill="#20517b"/>
    <g fill="#fff9e6">
      <path d="M378 121v-14h14v-7h16v13h10V93h17V81h15v23h5V90h25v39Z"/>
      <path d="M10 111V71h5v5h5v-5h6v5h5v-5h5v40Zm30 0V89h11v5h16v17Z"/>
      <path d="M58 48h38l-8 3H38Zm299-7h31l17 4h-68ZM121 66h65l-13 3h-58Z" opacity=".8"/>
    </g>
    <g fill="#0b2954">
      <path d="M21 98v-9a3 3 0 0 1 6 0v9zm-21 4 33-1 48 10 56 24H0zm366 22 47-11 20 1 47-15v36H363Z"/>
      <path d="M386 119v-8h4v8zm15-7v-8h3v8zm24-7v-8h4v8zm17-12v-8h3v8zm25 13V95h5v11Z"/>
      <path d="M54 33q8-2 14 4 3-7 12-8-7 4-11 12-6-6-15-8m19 13q6-1 9 2 3-5 9-5-6 2-8 9Z"/>
    </g>
    <path fill={sea} d="M0 130h480v62H0Z"/>
    <path fill="#0b2954" d="M0 166l134 3-88 5 142 6-188 6zm480-18-98 5 64 6-126 11 160 1zM158 164l48-7 90 2-29 5 18 2-68 1Z"/>
    <path d="M0 139h99l-61 3zm65 14 52-5h42zm271-12 92-4-55 5zm-40 41 61-6h36l-64 6zm-187 1 73-3-24 5zm90-11 38-3 21 3zm187 12 94-7v4z" fill="#89dedc"/>
    <g transform="translate(40)">
      <path fill="#0b2954" d="M207 14h2v131h-2ZM115 137h177l-18 17H139Z"/>
      <path fill="#fffaf0" d="M202 19v110H126Q173 97 202 19Zm12 5q47 40 61 103h-61Z"/>
      <path fill="#f45326" d="M210 14l37 6-37 6Zm4 61h37q9 12 13 24h-50zm-73 48q36-29 56-83l-12 83Z"/>
      <path fill="#fffaf0" d="M119 137h173l-6 5H126zm147 18 65-10-28 9 41 2-76 2zm-154-7 38 6 13 4-87-1 52-4Z"/>
    </g>
  </svg>
}

export default function Studio() {
  const [route, select] = useState(0)
  const [crew, size] = useState(1)
  const [held, hold] = useState(false)
  const holdButton = useRef<HTMLButtonElement>(null)
  const undoButton = useRef<HTMLButtonElement>(null)
  const moveFocus = useRef(false)
  useLayoutEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    const action = held ? undoButton : holdButton
    action.current?.focus()
  }, [held, route])

  const trip = trips[route]
  const left = trip.seats - crew
  return <main className="harbor" lang="el">
    <style>{styles}</style>
    <header>
      <svg width="48" height="48" viewBox="-25 -25 50 50" aria-hidden="true">
        <circle r="16" stroke="currentColor" fill="none"/>
        {[0,45,90,135,180,225,270,315].map(a =>
          <g key={a} transform={"rotate("+a+") scale("+(a%90 ? .63 : 1)+")"}>
            <path d="M-5 0 0-25 5 0Z" fill={a ? "currentColor" : "#c33918"}/>
            <path d="M0-21 4 0H0Z" fill="#faf7ec"/>
          </g>)}
        <circle r="3" fill="currentColor"/>
      </svg>
      <strong>Ανεμολόγιο</strong>
      <span>Ιστιοπλοϊκός Όμιλος Ρόδου</span>
    </header>
    <div className="dock">
      <section>
        <h1>Αύριο από τη Ρόδο</h1>
        <p>Κάθε γεμάτο σημαιάκι δείχνει μία ελεύθερη θέση.</p>
        <div className="sails" role="group" aria-label="Αυριανές αναχωρήσεις">
          {trips.map((t,i) => {
            const active = i === route
            const free = t.seats - (held && active ? crew : 0)
            return <button key={i} data-testid={"route"+i} aria-pressed={active} disabled={held} onClick={() => select(i)}>
              <span className="radio" aria-hidden="true">{active && "✓"}</span>
              <time>{t.time}</time>
              <strong>{t.to}</strong>
              <span className="free">
                <svg viewBox="0 0 83 19" aria-hidden="true">
                  {[0,1,2,3,4].map(n => <path key={n} transform={"translate("+n*17+" 0)"}
                    d="M1 18V2l12 6-12 6" fill={n<free ? "currentColor" : "none"}
                    stroke="currentColor" strokeWidth="1.6" opacity={n<free ? 1 : .35}/>)}
                </svg>
                <span><b data-testid={"seats"+i}>{free}</b> {free === 1 ? "θέση" : "θέσεις"}</span>
              </span>
            </button>
          })}
        </div>
      </section>
      <section className="ticket" aria-label="Δέσμευση θέσεων">
        <Passage route={route}/>
        <div className="trip">
          <h2>{trip.to}</h2><time>{trip.time}</time>
        </div>
        <div className="book">
          <div className="adjust" role="group" aria-label="Μέγεθος πληρώματος">
            <strong>Πλήρωμα</strong>
            <button data-testid="minus" disabled={held || crew === 1} aria-label="Ένα άτομο λιγότερο" onClick={() => size(crew - 1)}>−</button>
            <output data-testid="count">{crew}</output>
            <button data-testid="plus" disabled={held || crew === 5} aria-label="Ένα άτομο επιπλέον" onClick={() => size(crew + 1)}>+</button>
          </div>
          <div className="status" role="status">
            {held ? "Η δέσμευση έγινε για " + (crew === 1 ? "1 άτομο." : crew + " άτομα.")
              : left < 0 ? <>Οι θέσεις δεν αρκούν.
                <button className="alternative" data-testid="alternative" onClick={() => {
                  moveFocus.current = true
                  select(2)
                }}>Επιλέξτε Σύμη στις 17:20 →</button>
              </>
              : left === 0 ? "Καλύπτετε όλες τις διαθέσιμες θέσεις."
              : left === 1 ? "Θα μείνει 1 θέση ελεύθερη." : "Θα μείνουν " + left + " θέσεις ελεύθερες."}
          </div>
          <button ref={holdButton} className="primary" data-testid="hold" disabled={held || left < 0} onClick={() => {
            moveFocus.current = true
            hold(true)
          }}>
            {held ? "Δεσμεύτηκαν" : crew === 1 ? "Δέσμευση θέσης" : "Δέσμευση θέσεων"}
            <span aria-hidden="true">{held ? "✓" : "→"}</span>
          </button>
          {held && <button ref={undoButton} className="undo" data-testid="undo" onClick={() => {
            moveFocus.current = true
            hold(false)
          }}>Αναίρεση δέσμευσης</button>}
        </div>
      </section>
    </div>
  </main>
}

const styles = `
.harbor {
  --ink:#0b2954; --blue:#104d9d; --paper:#faf7ec; --rust:#b83717;
  min-height:100svh; background:var(--paper); color:var(--ink);
  font:17px/1.35 Arial,sans-serif; padding:0 max(5%, (100% - 1152px)/2);
}
.harbor * {box-sizing:border-box}
.harbor header,.harbor button,.harbor .adjust,.harbor .trip {display:flex;align-items:center}
.harbor header {padding:24px 0;gap:12px;border-bottom:2px solid}
.harbor header strong {font:bold 30px Georgia,serif;letter-spacing:-1px}
.harbor header span {margin-left:auto;font-size:15px;font-weight:bold}
.harbor .dock {display:grid;grid-template-columns:1.3fr 1fr;gap:6%;padding:clamp(48px,9vh,112px) 0}
.harbor h1,.harbor h2 {margin:0;font:normal clamp(40px,4.6vw,68px)/1.14 Georgia,serif;letter-spacing:-.04em}
.harbor p {margin:12px 0 36px}
.harbor button {cursor:pointer;font:inherit;color:inherit;background:none;border:0;padding:0}
.harbor button:disabled {cursor:default}
.harbor button:focus-visible {outline:3px solid var(--rust);outline-offset:4px}
.harbor .sails {display:grid;gap:14px}
.harbor .sails button {gap:4%;padding:0 4%;min-height:110px;border:1px solid #8797a0;border-radius:6px;background:#fffdf6}
.harbor .sails button[aria-pressed=true] {background:#e2effc;border-color:var(--blue);box-shadow:inset 0 0 0 2px var(--blue);color:var(--blue)}
.harbor .sails button:hover:enabled {border-color:var(--blue);box-shadow:inset 0 0 0 2px var(--blue)}
.harbor .radio {width:24px;height:24px;border:1.5px solid;border-radius:50%;font-weight:bold;display:grid;place-content:center}
.harbor [aria-pressed=true] .radio {background:var(--blue);color:white;border-color:var(--blue)}
.harbor time {font:bold clamp(22px,2.4vw,36px)/1 Arial,sans-serif;letter-spacing:-.04em}
.harbor .sails strong {font-size:clamp(20px,1.8vw,28px)}
.harbor .free {margin-left:auto;display:grid;justify-items:end;gap:5px;font-size:16px}
.harbor .free svg {width:83px}
.harbor .ticket {background:var(--ink);color:white;align-self:start;border-radius:8px;overflow:hidden}
.harbor .print {display:block;width:100%}
.harbor .trip {justify-content:space-between;padding:20px 7%;border-bottom:2px dashed #96b5d4}
.harbor h2 {font-size:40px}
.harbor .book {padding:24px 7%}
.harbor .adjust {font-size:20px}
.harbor .adjust strong {margin-right:auto}
.harbor .adjust button {border-radius:50%;border:1px solid #cfe7ff;width:46px;height:46px;justify-content:center;font-size:26px}
.harbor .adjust button:hover:enabled,.harbor .undo:hover {background:#285184}
.harbor .ticket button:focus-visible {outline-color:#ffd373}
.harbor .adjust button:disabled {opacity:.55}
.harbor output {width:52px;text-align:center;font-size:24px}
.harbor .status {margin:14px 0 18px;font-size:16px;color:#d4edff}
.harbor .alternative {color:#ffd373;font-weight:bold;text-decoration:underline;text-underline-offset:4px;min-height:44px}
.harbor .alternative:hover {color:#fff}
.harbor .primary,.harbor .undo {width:100%;border-radius:4px;font-weight:bold;justify-content:center;min-height:56px}
.harbor .primary {background:#ffcb64;color:var(--ink);gap:14px}
.harbor .primary span {font-size:26px}
.harbor .primary:hover:enabled {background:#ffe5a7}
.harbor .primary:disabled {background:#d6e0eb}
.harbor .undo {text-decoration:underline;margin-top:8px}
@media(max-width:940px) {
  .harbor .dock {grid-template-columns:100%;gap:20px;padding:24px 0 36px;max-width:530px;margin:auto}
  .harbor header {padding:12px 0;gap:8px}
  .harbor header svg {width:36px;height:36px}
  .harbor header strong {font-size:23px}
  .harbor header span {font-size:12px;max-width:116px;text-align:right}
  .harbor h1 {font-size:clamp(31px,9.5vw,44px)}
  .harbor p {font-size:14px;margin:6px 0 16px}
  .harbor .sails {gap:8px}
  .harbor .sails button {min-height:68px;gap:3%;padding:0 3%}
  .harbor .radio {width:20px;height:20px;font-size:14px}
  .harbor .sails strong {font-size:clamp(16px,4.6vw,20px)}
  .harbor .free {font-size:14px;gap:3px}
  .harbor .free svg {width:62px}
  .harbor .trip {padding:12px 6%}
  .harbor h2 {font-size:30px}
  .harbor .book {padding:16px 6%}
  .harbor .adjust {font-size:17px}
  .harbor .status {font-size:15px;margin:12px 0}
  .harbor .primary,.harbor .undo {min-height:48px}
}
`
