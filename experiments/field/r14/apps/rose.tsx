'use client'

import { useState } from 'react'

function numbers(first: number, last: number) {
  return first === last ? `Αριθμός ${first}` : `Αριθμοί ${first}–${last}`
}

function departures(n: number, seats: number) {
  return n === 1 ? 'στην 1η αναχώρηση' : `ανά ${seats} στις πρώτες ${n} αναχωρήσεις`
}

function Board({ people, seats, boat }: { people: number; seats: number; boat: boolean }) {
  const small = boat ? Math.min(people, 8) : 0
  const remaining = people - small
  const trips = Math.ceil(remaining / seats)
  const free = trips * seats - remaining
  const last = people - (seats - free) + 1

  return <>
    <div className="sea">
      <h2>Βασικό σκάφος</h2>
      <div className="totals">
        <div><strong data-testid="main">{trips}</strong>{trips === 1 ? 'αναχώρηση' : 'αναχωρήσεις'}</div>
        <div>
          <strong data-testid="secondary">{free}</strong>
          {trips ? `${free === 1 ? 'κενή θέση' : 'κενές θέσεις'} στην τελευταία` : 'κενές θέσεις · χωρίς δρομολόγιο'}
        </div>
      </div>
      {trips > 0 ? <>
        <div className="places" aria-hidden="true">
          {Array.from({ length: seats }, (_, i) =>
            <i key={i} className={i < seats - free ? 'taken' : ''} />
          )}
        </div>
        <p>{trips}η αναχώρηση · Πληρότητα {seats - free} / {seats}</p>
      </> : <p>{people ? 'Αρκεί το μικρό σκάφος.' : 'Δεν υπάρχουν επιβάτες για μεταφορά.'}</p>}
    </div>
    <div className="notice">
      <h2>Ανακοίνωση επιβίβασης</h2>
      <div data-testid="extra">
        <p>{people ? 'Επιβίβαση κατά σειρά προσέλευσης.' : '0 ταξιδιώτες. Καμία αναχώρηση.'}</p>
        {small > 0 && <p><b>{numbers(1, small)}</b>{small === people && small > 1 ? ' όλοι μαζί' : ''} στο μικρό σκάφος, σε 1 διαδρομή.</p>}
        {trips > 1 && <p><b>{numbers(small + 1, last - 1)}</b> στο βασικό, {departures(trips - 1, seats)}.</p>}
        {trips > 0
          ? <p><b>{numbers(last, people)}</b> στην <b>{trips}η αναχώρηση</b> του βασικού.</p>
          : <p>Το βασικό σκάφος δεν αναχωρεί.</p>}
      </div>
    </div>
  </>
}

export default function Ferry() {
  const [people, setPeople] = useState(37)
  const [seats, setSeats] = useState(12)
  const [boat, setBoat] = useState(false)
  const validPeople = Number.isInteger(people) && people >= 0 && people <= 90
  const validSeats = Number.isInteger(seats) && seats >= 1 && seats <= 30

  return <main className="port" lang="el">
    <style>{styles}</style>
    <div className="dock">
      <header>
        <div><span>ΣΥΝΔΕΣΗ ΝΗΣΙΟΥ</span><h1>Πλάνο επιβίβασης</h1></div>
        <svg viewBox="0 0 196 80" aria-hidden="true">
          <circle cx="142" cy="27" r="23" fill="#ff8956"/>
          <path fill="currentColor" d="M25 42h114l-17 16H35zM45 37V22h59l16 15zM57 18V6h12v12z"/>
          <path stroke="#f8f6ee" strokeWidth="5" strokeDasharray="9 5" d="M53 30h53"/>
          <path stroke="currentColor" strokeWidth="3" fill="none" d="M2 63h174M18 72h47m8 0h35m45-21h41"/>
        </svg>
      </header>
      <div className="ticket">
        <form onSubmit={e => e.preventDefault()} onReset={() => {
          setPeople(37)
          setSeats(12)
          setBoat(false)
        }}>
          <label>Ταξιδιώτες <small>0–90</small>
            <input data-testid="x" type="number" min={0} max={90} required defaultValue={37}
              aria-invalid={!validPeople} onChange={e => setPeople(e.target.valueAsNumber)} />
          </label>
          <label>Θέσεις ανά δρομολόγιο <small>1–30</small>
            <input data-testid="y" type="number" min={1} max={30} required defaultValue={12}
              aria-invalid={!validSeats} onChange={e => setSeats(e.target.valueAsNumber)} />
          </label>
          <label className="option">
            <input data-testid="z" type="checkbox" checked={boat} onChange={e => setBoat(e.target.checked)} />
            <span>Πρόσθετο μικρό σκάφος<small>Φεύγει πρώτο, μία φορά, με έως 8 άτομα.</small></span>
          </label>
          <button type="reset" data-testid="reset">↺ &nbsp;Επαναφορά</button>
        </form>
        <section aria-live="polite" aria-atomic="true">
          {validPeople && validSeats
            ? <Board people={people} seats={seats} boat={boat} />
            : <div className="sea" data-testid="error">
              <h2>Έλεγξε τις τιμές</h2>
              {!validPeople && <p>Δώσε ακέραιο αριθμό ταξιδιωτών από 0 έως 90.</p>}
              {!validSeats && <p>Δώσε ακέραιο αριθμό θέσεων από 1 έως 30.</p>}
            </div>}
        </section>
      </div>
    </div>
  </main>
}

const styles = `
.port {
  --ink:#0b3250; --teal:#086763; --paper:#f8f6ee; --pad:clamp(20px,4vw,40px);
  color:var(--ink); background:var(--paper); min-height:100svh; padding:clamp(20px,7vw,80px) 4%;
  font:16px/1.45 Arial,sans-serif; font-variant-numeric:tabular-nums; color-scheme:light
}
.port .dock {max-width:980px;margin:auto}
.port header {display:flex;align-items:end;justify-content:space-between;margin-bottom:24px;gap:8px}
.port header span,.port h2 {font:bold 14px/1.3 Arial,sans-serif;letter-spacing:.08em;color:var(--teal);margin:0}
.port h1 {font: bold clamp(30px,5vw,56px)/1.07 Georgia,serif;letter-spacing:-.04em;margin:8px 0 0}
.port svg {width:23%;max-width:196px;flex-shrink:0}
.port .ticket {display:grid;background:white;border:1px solid #becbc9;border-radius:12px;overflow:hidden}
.port form,.port .sea,.port .notice {padding:var(--pad)}
.port form {display:grid;grid-template-columns:minmax(0,1fr);min-width:0;align-content:start;gap:24px}
.port label {display:block;font-weight:bold;cursor:pointer}
.port small {font:normal 14px/1.45 Arial,sans-serif;color:#456173;margin-left:4px}
.port input[type=number] {display:block;width:100%;margin-top:8px;border:1px solid #698193;border-radius:6px;padding:12px 16px;font:bold 24px Arial;color:var(--ink)}
.port input[aria-invalid=true] {border-color:#b42b20;background:#fff3f0}
.port .option {display:flex;align-items:start;gap:12px}
.port .option small {display:block;margin:4px 0 0}
.port input[type=checkbox] {width:22px;height:22px;accent-color:var(--teal);margin:0;flex:none;cursor:pointer}
.port button {font:bold 16px Arial;color:var(--teal);background:white;border:1px solid;border-radius:6px;min-height:44px;cursor:pointer}
.port button:hover {background:#e5f6ed}
.port :focus-visible {outline:3px solid #b34210;outline-offset:3px}
.port section {display:flex;flex-direction:column;min-width:0}
.port .sea {background:var(--ink);color:white;flex:1}
.port .sea h2 {color:#98ebdf}
.port .totals {display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:12px 0 24px;font-size:clamp(14px,1.8vw,17px)}
.port strong {display:block;font-size:clamp(52px,7vw,84px);line-height:1.15;letter-spacing:-.05em}
.port strong[data-testid=secondary] {color:#ffc19d}
.port .places {display:flex;flex-wrap:wrap;gap:5px}
.port i {width:18px;height:18px;border:2px solid #ffc19d;border-radius:5px}
.port .taken {background:#98ebdf;border-color:#98ebdf}
.port p {margin:12px 0 0}
.port .notice {background:#dff4ee;border-top:2px dashed var(--teal)}
.port .notice p {font:clamp(18px,2vw,21px)/1.45 Georgia,serif;margin-top:8px}
.port .notice b {color:#075753}
@media(min-width:760px){.port .ticket {grid-template-columns:40% 60%}}
@media(max-width:420px){.port header {align-items:center}.port form {gap:16px}.port .totals {gap:8px}}
`
