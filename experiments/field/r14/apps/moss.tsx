'use client'

import { useState } from 'react'

function call(first: number, last: number) {
  return first === last
    ? `Ο ταξιδιώτης με αριθμό ${first} επιβιβάζεται`
    : `Οι ταξιδιώτες με αριθμούς ${first} έως ${last} επιβιβάζονται`
}

export default function Ferry() {
  const [people, setPeople] = useState('37')
  const [seats, setSeats] = useState('12')
  const [small, setSmall] = useState(false)
  const x = Number(people)
  const y = Number(seats)
  const badPeople = !people || !Number.isInteger(x) || x < 0 || x > 90
  const badSeats = !seats || !Number.isInteger(y) || y < 1 || y > 30

  const aboard = small ? Math.min(x, 8) : 0
  const trips = Math.ceil((x - aboard) / y)
  const empty = trips * y - (x - aboard)
  const first = aboard + (trips - 1) * y + 1
  const capacity = trips ? y : 8
  const occupied = trips ? y - empty : aboard
  const announcement = [
    !x && 'Με 0 ταξιδιώτες κανένα σκάφος δεν χρειάζεται.',
    aboard > 0 && `${call(1, aboard)} στο μικρό σκάφος.`,
    x > 0 && !trips && `Όλοι χωρούν στο μικρό. ${aboard === 7 ? 'Μένει κενή 1 θέση' : `Μένουν κενές ${8 - aboard} θέσεις`} από τις 8. Το βασικό δεν αναχωρεί.`,
    trips > 1 && `${call(aboard + 1, first - 1)} στο βασικό. ${trips === 2 ? 'Η πρώτη αναχώρηση είναι πλήρης.' : `Οι πρώτες ${trips - 1} αναχωρήσεις είναι πλήρεις.`}`,
    trips > 0 && `${call(first, x)} στην ${trips}η και τελευταία αναχώρηση του βασικού.`,
  ].filter(Boolean).join(' ')

  return (
    <main className="port" lang="el">
      <style>{`
        .port{--ink:#092f47;--sea:#006862;--foam:#a2eedc;--rule:#bfd2d2;
          background:#e9efec;color:var(--ink);font:1rem/1.45 system-ui,sans-serif;
          font-variant-numeric:tabular-nums;min-height:100svh;padding:clamp(16px,6vw,80px) 12px}
        .port article{max-width:930px;margin:auto;background:#fffef8;border-top:6px solid var(--ink);
          box-shadow:0 12px 30px #1236400d;--pad:clamp(16px,4vw,40px)}
        .port header,.port label,.port .row,.port footer{display:flex;align-items:center;gap:12px}
        .port header,.port .row{justify-content:space-between}
        .port .row{flex-wrap:wrap;row-gap:4px}
        .port header{padding:20px var(--pad);border-bottom:1px solid var(--rule)}
        .port h1,.port h2,.port p{margin:0}
        .port h1{font-size:clamp(1.65rem,4.4vw,2.9rem);line-height:1.12;letter-spacing:-.045em;text-wrap:balance}
        .port h2,.port header p{font-size:.77rem;letter-spacing:.13em;color:var(--sea);font-weight:780}
        .port header p{margin-bottom:8px}
        .port header svg{width:24%;max-width:168px;flex-shrink:0}
        .port .board{display:grid;grid-template-columns:42% 58%}
        .port section,.port footer{padding:var(--pad);min-width:0}
        .port label{font-weight:620;min-height:68px;padding-block:8px;border-bottom:1px solid var(--rule);justify-content:space-between}
        .port label:focus-within{border-color:var(--sea)}
        .port small{display:block;color:#46616d;font-size:.84rem;font-weight:450}
        .port input{flex:none}
        .port input[type=number]{font:700 1.4rem system-ui;font-variant-numeric:tabular-nums;color:inherit;background:white;
          padding:6px 8px;width:86px;height:46px;border:1px solid #6c8892;border-radius:4px}
        .port input[aria-invalid=true]{border:2px solid #ad3518}
        .port input[type=checkbox]{width:24px;height:24px;accent-color:var(--sea);cursor:pointer;margin:0}
        .port :focus-visible{outline:3px solid #cf5109;outline-offset:3px}
        .port button{font:600 .9rem system-ui;color:var(--sea);padding:0;min-height:44px;background:none;
          border:0;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
        .port button:hover{color:var(--ink)}
        .port .result{background:var(--ink);color:white;display:flex;flex-direction:column;justify-content:center;gap:20px}
        .port .error{padding-left:16px;border-left:3px solid #ff834b}
        .port .result h2,.port .numbers div:first-child strong{color:var(--foam)}
        .port .numbers{display:grid;grid-template-columns:1fr 1fr;align-items:baseline;gap:16px;font-size:.98rem;text-wrap:balance}
        .port .numbers strong{display:block;line-height:1;margin-bottom:8px;font-size:clamp(3.75rem,8vw,5.75rem);letter-spacing:-.06em}
        .port .numbers div+div{color:#ddedee}
        .port .numbers div+div strong{font-size:2.75rem}
        .port .deck{border-top:1px solid #618093;padding-top:16px;font-size:.9rem}
        .port .deck b{color:var(--foam);white-space:nowrap;font-size:1.05rem}
        .port .places{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
        .port .places i{width:17px;height:17px;border-radius:4px 4px 8px 8px;border:1px solid #c3d6df}
        .port .places .full{background:var(--foam);border-color:var(--foam)}
        .port footer{background:#d6f1e9;border-top:2px dashed #88bab2;align-items:start;gap:20px}
        .port footer svg{flex:none}
        .port footer p{margin-top:8px;font:1.18rem/1.5 Georgia,serif;max-width:72ch;text-wrap:pretty}
        @media(max-width:720px){
          .port .board{grid-template-columns:100%}
          .port section{padding-block:16px}
          .port label{min-height:60px;font-size:.92rem}
          .port .result{gap:12px}
          .port footer svg{display:none}
          .port .numbers{font-size:.9rem}
        }
        @media(max-width:400px){
          .port header{padding-block:16px}
          .port h2,.port header p{letter-spacing:.08em}
          .port .numbers{gap:12px;overflow-wrap:anywhere}
          .port footer p{font-size:1.06rem}
        }
      `}</style>
      <article>
        <header>
          <div><p>ΣΥΝΔΕΣΗ ΝΗΣΙΟΥ</p><h1>Πλάνο επιβίβασης</h1></div>
          <svg aria-hidden="true" viewBox="0 0 168 86">
            <circle cx="123" cy="33" r="29" fill="#ff834b"/>
            <path fill="currentColor" d="M56 8h4v13h19l7 12H46V21h10zM33 36h62l10 12H25zM9 51h135l-17 15H21z"/>
            <path stroke="#fffef8" strokeWidth="5" strokeDasharray="9 5" d="M37 42h55"/>
            <path fill="none" stroke="#006862" strokeWidth="4" d="M0 72q14 6 28 0t28 0t28 0t28 0t28 0t28 0M28 81q14-6 28 0t28 0t28 0t28 0"/>
          </svg>
        </header>
        <div className="board">
          <section>
            <div className="row">
              <h2>ΔΡΟΜΟΛΟΓΙΟ</h2>
              <button type="button" data-testid="reset" onClick={() => {
                setPeople('37')
                setSeats('12')
                setSmall(false)
              }}>Επαναφορά</button>
            </div>
            <label>
              <span>Ταξιδιώτες<small>Από 0 έως 90</small></span>
              <input type="number" inputMode="numeric" min={0} max={90} data-testid="x"
                aria-invalid={badPeople} value={people} onChange={e => setPeople(e.target.value)}/>
            </label>
            <label>
              <span>Θέσεις βασικού<small>1–30 ανά αναχώρηση</small></span>
              <input type="number" inputMode="numeric" min={1} max={30} data-testid="y"
                aria-invalid={badSeats} value={seats} onChange={e => setSeats(e.target.value)}/>
            </label>
            <label>
              <span>Μικρό σκάφος<small>Φεύγει πρώτο, μία φορά με έως 8 άτομα</small></span>
              <input type="checkbox" data-testid="z" checked={small} onChange={e => setSmall(e.target.checked)}/>
            </label>
          </section>
          <section className="result" aria-live="polite" aria-atomic="true">
            <h2>ΒΑΣΙΚΟ ΣΚΑΦΟΣ</h2>
            {badPeople || badSeats ? (
              <p className="error" data-testid="error">
                {badPeople && 'Δώσε ακέραιο από 0 έως 90 για τους ταξιδιώτες. '}
                {badSeats && 'Δώσε ακέραιο από 1 έως 30 για τις θέσεις.'}
              </p>
            ) : <>
              <div className="numbers">
                <div><strong data-testid="main">{trips}</strong>{trips === 1 ? 'αναχώρηση' : 'αναχωρήσεις'}</div>
                <div><strong data-testid="secondary">{empty}</strong>{empty === 1 ? 'κενή θέση' : 'κενές θέσεις'} {trips ? 'στην τελευταία' : 'χωρίς αναχώρηση'}</div>
              </div>
              {x > 0 ? <div className="deck">
                <div className="row">
                  <span>{trips ? 'Τελευταία αναχώρηση βασικού' : 'Μικρό σκάφος'} · επιβάτες</span>
                  <b>{occupied} / {capacity}</b>
                </div>
                <div className="places" aria-hidden="true">
                  {Array.from({length: capacity}, (_, i) => <i key={i} className={i < occupied ? 'full' : ''}/>)}
                </div>
              </div> : <p>Δεν υπάρχουν ταξιδιώτες για επιβίβαση.</p>}
            </>}
          </section>
        </div>
        {!badPeople && !badSeats && <footer>
          <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round">
            <path d="M3 13h8l14-8v23l-14-7H3zM11 13v8l4 10H9L6 21M30 12q5 5 0 10"/>
          </svg>
          <div>
            <h2>ΑΝΑΚΟΙΝΩΣΗ ΕΠΙΒΙΒΑΣΗΣ</h2>
            <p data-testid="extra">{announcement}</p>
          </div>
        </footer>}
      </article>
    </main>
  )
}
