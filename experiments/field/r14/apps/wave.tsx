"use client"

import { useState } from "react"

function time(t: number) {
  const pair = (n: number) => String(n).padStart(2, "0")
  return pair(Math.floor(t / 60) % 24) + ":" + pair(t % 60)
}

const minutes = (n: number) => n + (n === 1 ? " λεπτό" : " λεπτά")

export default function Schedule() {
  const [start, setStart] = useState("1050")
  const [duration, setDuration] = useState("75")
  const [double, setDouble] = useState(false)
  const x = Number(start), y = Number(duration)
  const validStart = start !== "" && Number.isInteger(x) && x >= 0 && x <= 1439
  const validDuration = Number.isInteger(y) && y >= 1 && y <= 180
  const count = double ? 2 : 1
  const gap = double ? 15 : 0
  const total = count * y + gap
  const end = x + total
  const left = 1439 - x - gap
  const limit = Math.min(180, Math.floor(left / count))
  const diff = limit - y
  const newEnd = x + gap + count * limit
  const shift = limit < 1
  const suggestion = shift
    ? `Δεν χωρά ούτε 1 λεπτό ανά λήψη${double ? " μαζί με την αλλαγή" : ""}. Ξεκίνα ${minutes(end - 1439)} νωρίτερα, στις ${time(1439 - total)}, για να διατηρήσεις τη διάρκεια και να τελειώσεις στις 23:59.`
    : (diff === 0
        ? `Έφτασες το όριο. `
        : `${diff > 0 ? "Παράτεινε" : "Συντόμευσε"} ${double ? "κάθε" : "τη"} λήψη κατά ${minutes(Math.abs(diff))}. `) +
      `Με μέγιστη διάρκεια ${minutes(limit)} ανά λήψη τελειώνεις στις ${time(newEnd)}.` +
      (double && newEnd === 1438 ? " Το λεπτό που απομένει δεν μοιράζεται σε δύο ίσες λήψεις." : "")

  return (
    <main className="lab" lang="el">
      <article>
        <header>
          <svg width="32" height="32" viewBox="-16 -16 32 32" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) =>
              <path key={i} transform={`rotate(${i * 60})`} d="M-7 -13H7L12 -4.5H-2Z" fill="currentColor"/>)}
          </svg>
          ΦΩΤΟΓΡΑΦΙΚΟ ΕΡΓΑΣΤΗΡΙΟ
        </header>
        <h1>Πρόγραμμα λήψεων</h1>
        <div className="desk">
          <section aria-label="Ρυθμίσεις">
            <label>
              Έναρξη σε λεπτά από τις 00:00
              <input data-testid="x" type="number" min={0} max={1439} value={start}
                aria-invalid={!validStart} onChange={e => setStart(e.target.value)}/>
            </label>
            <label>
              Διάρκεια ανά λήψη σε λεπτά
              <input data-testid="y" type="number" min={1} max={180} value={duration}
                aria-invalid={!validDuration} onChange={e => setDuration(e.target.value)}/>
            </label>
            <label className="toggle">
              <input data-testid="z" type="checkbox" checked={double} onChange={e => setDouble(e.target.checked)}/>
              Δεύτερη λήψη
            </label>
            <small>Προηγείται αλλαγή 15 λεπτών.</small>
            <button type="button" data-testid="reset" onClick={() => {
              setStart("1050")
              setDuration("75")
              setDouble(false)
            }}>Επαναφορά</button>
          </section>
          <section className="monitor" aria-live="polite" aria-atomic="true">
            {!validStart || !validDuration ? (
              <p data-testid="error">Συμπλήρωσε ακέραιες τιμές. Η έναρξη δέχεται από 0 έως 1439 λεπτά και η διάρκεια από 1 έως 180 λεπτά.</p>
            ) : <>
              <div className="readout">
                <div>
                  Ώρα λήξης
                  <strong data-testid="main">{time(end)}</strong>
                  {end >= 1440 ? "Επόμενη ημέρα" : "Ίδια ημέρα"} (+<span data-testid="secondary">{Math.floor(end / 1440)}</span>)
                </div>
                <svg viewBox="-65 -65 130 130" aria-hidden="true">
                  <circle r="48" stroke="#525651" strokeWidth="8" fill="none"/>
                  {Array.from({ length: 24 }, (_, i) =>
                    <path key={i} d={i % 6 ? "M0 -55v3" : "M0 -61v9"} stroke="#dddcd5" transform={`rotate(${i * 15})`}/>)}
                  {Array.from({ length: count }, (_, i) =>
                    <circle key={i} r="48" pathLength="1440" strokeDasharray={`${y} 1440`}
                      transform={`rotate(${(x + i * (y + gap)) / 4 - 90})`}
                      stroke="currentColor" strokeWidth="8" fill="none"/>)}
                  <circle cy="-48" r="3" fill="white" transform={`rotate(${end / 4})`}/>
                  <g textAnchor="middle" fill="#dddcd5" fontSize="12">
                    <text y="-25">00</text><text x="30" y="4">06</text>
                    <text y="33">12</text><text x="-30" y="4">18</text>
                  </g>
                </svg>
              </div>
              <div className="track">
                <div>{time(x)} – {time(x + y)} · {double ? "Πρώτη λήψη" : "Λήψη"}</div>
                {double && <>
                  <div className="change">{time(x + y)} – {time(x + y + gap)} · Αλλαγή</div>
                  <div>{time(x + y + gap)} – {time(end)} · Δεύτερη λήψη</div>
                </>}
              </div>
              <aside>
                <h2>Για λήξη έως τις 23:59</h2>
                <p data-testid="extra">{suggestion}</p>
                {diff !== 0 && <button type="button" onClick={() => shift
                  ? setStart(String(1439 - total))
                  : setDuration(String(limit))}>
                  {shift ? `Έναρξη στις ${time(1439 - total)}` : `Διάρκεια ${minutes(limit)}`}
                </button>}
              </aside>
            </>}
          </section>
        </div>
      </article>
      <style>{`
        .lab{--ink:#202321;--gold:#ffbf59;background:#efece4;color:var(--ink);min-height:100svh;padding:clamp(16px,5vw,76px) 12px;font:16px/1.45 Arial,sans-serif;font-variant-numeric:tabular-nums}
        .lab article{max-width:956px;margin:auto}
        .lab header{display:flex;align-items:center;gap:12px;letter-spacing:.13em;font-weight:700;font-size:12px}
        .lab h1{font:normal clamp(27px,6vw,60px)/1.1 Georgia,serif;letter-spacing:-.04em;margin:20px 0 28px}
        .lab .desk{display:grid;background:#fffdf7;border-top:4px solid var(--ink)}
        .lab section{padding:clamp(16px,3vw,36px);min-width:0}
        .lab label{display:block;font-weight:600}
        .lab input[type=number]{display:block;width:100%;margin:8px 0 20px;font:normal 26px Arial;padding:10px 12px;background:white;color:var(--ink);border:1px solid #83857d;border-radius:4px}
        .lab input[aria-invalid=true]{border:2px solid #ae3325}
        .lab .toggle{display:flex;align-items:center;gap:12px;min-height:36px;cursor:pointer}
        .lab .toggle:has(:checked){color:#854904}
        .lab input[type=checkbox]{width:22px;height:22px;margin:0;accent-color:var(--ink)}
        .lab small{display:block;margin-left:34px;color:#565853;font-size:14px}
        .lab button{border:0;background:var(--gold);color:var(--ink);font:600 15px Arial;padding:12px 16px;cursor:pointer;min-height:44px;border-radius:4px}
        .lab button[data-testid=reset]{background:none;padding-left:0;text-decoration:underline;text-underline-offset:4px;margin-top:12px}
        .lab button:hover{opacity:.82}
        .lab :focus-visible{outline:3px solid #007abb;outline-offset:3px}
        .lab .monitor{background:var(--ink);color:#fffdf7}
        .lab .monitor :focus-visible{outline-color:white}
        .lab .readout{display:flex;align-items:center;justify-content:space-between;font-size:14px;gap:8px;flex-wrap:wrap}
        .lab strong{display:block;white-space:nowrap;margin-block:4px;font-size:clamp(46px,8vw,82px);line-height:1.15;letter-spacing:-.045em;color:var(--gold)}
        .lab .readout svg{width:37%;max-width:150px;color:var(--gold)}
        .lab .track{display:grid;gap:4px;margin:24px 0;font-size:15px;line-height:1.75}
        .lab .track div{border-left:3px solid var(--gold);padding:4px 12px;background:#303431}
        .lab .track .change{border-left:3px dotted #b7bbb4;background:none;color:#dddcd5}
        .lab aside{border-top:1px solid #646661;padding-top:20px}
        .lab h2{color:var(--gold);margin:0;font-size:20px}
        .lab aside p{margin:8px 0 16px;line-height:1.55;text-wrap:pretty}
        .lab .monitor>p{margin:0;border-left:3px solid var(--gold);padding-left:16px}
        @media(max-width:480px){
          .lab h1{margin:12px 0 16px}
          .lab input[type=number]{margin:4px 0 12px;padding:8px 12px}
          .lab .track{margin:16px 0}
          .lab aside button{width:100%}
        }
        @media(min-width:740px){.lab .desk{grid-template-columns:40% 60%}}
      `}</style>
    </main>
  )
}
