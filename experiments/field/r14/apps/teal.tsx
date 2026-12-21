'use client'

import { useState } from 'react'

function tickets(first: number, last: number) {
  return first === last ? `ο αριθμός ${first}` : `οι αριθμοί ${first}–${last}`
}

function notice(total: number, small: number, trips: number, seats: number) {
  if (!total) return '0 ταξιδιώτες. Καμία αναχώρηση. Δεν κινείται κανένα σκάφος.'
  const lines = ['Επιβίβαση με σειρά προσέλευσης.']
  if (small) lines.push(`Με το μικρό σκάφος ταξιδεύ${small === 1 ? 'ει' : 'ουν'} ${tickets(1, small)} σε 1 διαδρομή.`)
  if (!trips) lines.push('Το βασικό σκάφος δεν θα αναχωρήσει.')
  else {
    const full = trips - 1
    const firstLast = small + full * seats + 1
    if (full === 1) lines.push(`Στην 1η αναχώρηση του βασικού σκάφους, ${tickets(small + 1, firstLast - 1)}.`)
    if (full > 1) lines.push(`Στις πρώτες ${full} αναχωρήσεις του βασικού σκάφους, ${tickets(small + 1, firstLast - 1)} ανά ${seats}.`)
    lines.push(`Στην ${trips}η και τελευταία αναχώρηση του βασικού σκάφους, ${tickets(firstLast, total)}.`)
  }
  return lines.join(' ')
}

function Ferry({ seats, aboard }: { seats: number, aboard: number }) {
  const columns = Math.ceil(seats / 2)
  const pitch = Math.min(20, 260 / columns)
  return (
    <svg viewBox="0 0 400 124" aria-hidden="true">
      <circle cx="333" cy="48" r="36" fill="#ffb463"/>
      <path d="M25 92H371L344 111H54Z M114 28V18H173L182 28 M139 17V4" stroke="currentColor" strokeWidth="3" fill="currentColor"/>
      <path d="M50 90V35H317L341 61V90" fill="var(--sea)" stroke="currentColor" strokeWidth="3"/>
      {Array.from({ length: seats }, (_, i) => (
        <rect key={i} x={192 + (i % columns - (columns - 1) / 2) * pitch - 5}
          y={seats === 1 ? 57 : i < columns ? 47 : 67} width="10" height="12" rx="2"
          fill={i < aboard ? '#ffb463' : 'none'} stroke={i < aboard ? '#ffb463' : 'currentColor'} strokeWidth="1.5"/>
      ))}
      <path d="M6 105H32M0 113H24M300 118H393M54 118H206" stroke="#90d5d2" strokeWidth="2"/>
    </svg>
  )
}

export default function Crossing() {
  const [people, setPeople] = useState('37')
  const [capacity, setCapacity] = useState('12')
  const [extraBoat, setExtraBoat] = useState(false)
  const total = Number(people)
  const seats = Number(capacity)
  const badTotal = !people || !Number.isInteger(total) || total < 0 || total > 90
  const badSeats = !capacity || !Number.isInteger(seats) || seats < 1 || seats > 30
  const small = extraBoat ? Math.min(total, 8) : 0
  const remaining = total - small
  const trips = Math.ceil(remaining / seats)
  const empty = trips * seats - remaining

  return (
    <main className="crossing" lang="el">
      <style>{styles}</style>
      <div className="manifest">
        <header>
          <div>
            <div className="port">Λιμάνι &nbsp; ⟶ &nbsp; Νησί</div>
            <h1>Πλάνο επιβίβασης</h1>
          </div>
          <button type="button" data-testid="reset" onClick={() => {
            setPeople('37')
            setCapacity('12')
            setExtraBoat(false)
          }}>↺ Επαναφορά</button>
        </header>
        <div className="schedule">
          <section className="controls" aria-label="Στοιχεία δρομολογίου">
            <label>Ταξιδιώτες <small>0–90</small>
              <input type="number" data-testid="x" min="0" max="90" value={people} aria-invalid={badTotal}
                onChange={event => setPeople(event.target.value)} />
            </label>
            <label>Θέσεις βασικού ανά διαδρομή <small>1–30</small>
              <input type="number" data-testid="y" min="1" max="30" value={capacity} aria-invalid={badSeats}
                onChange={event => setCapacity(event.target.value)} />
            </label>
            <label className="boat">
              <input type="checkbox" data-testid="z" checked={extraBoat} onChange={event => setExtraBoat(event.target.checked)} />
              <span>Πρόσθετο μικρό σκάφος<small>Παίρνει πρώτο έως 8 άτομα σε μία διαδρομή.</small></span>
            </label>
          </section>
          <div className="results" aria-live="polite" aria-atomic="true">
            {badTotal || badSeats ? (
              <p data-testid="error">Συμπλήρωσε ακέραιους αριθμούς από 0 έως 90 για τους ταξιδιώτες και από 1 έως 30 για τις θέσεις ανά διαδρομή.</p>
            ) : <>
              <section className="board" aria-label="Βασικό σκάφος">
                <div className="counts">
                  <div><strong data-testid="main">{trips}</strong>{trips === 1 ? 'αναχώρηση' : 'αναχωρήσεις'} βασικού</div>
                  <div><strong data-testid="secondary">{empty}</strong>{empty === 1 ? 'κενή θέση' : 'κενές θέσεις'} στην τελευταία</div>
                </div>
                {trips > 0 ? <>
                  <Ferry seats={seats} aboard={seats - empty} />
                  <p>Πληρότητα τελευταίας διαδρομής · <b>{seats - empty} / {seats}</b></p>
                </> : <p>{total ? 'Όλοι χωρούν στο μικρό σκάφος.' : 'Δεν υπάρχουν ταξιδιώτες για επιβίβαση.'}</p>}
              </section>
              <section className="announcement">
                <h2>Ανακοίνωση αποβάθρας</h2>
                <p data-testid="extra">{notice(total, small, trips, seats)}</p>
              </section>
            </>}
          </div>
        </div>
      </div>
    </main>
  )
}

const styles = `
.crossing{--ink:#103540;--sea:#064758;--rule:#b6c8c3;--paper:#f8f6ec;background:var(--paper);color:var(--ink);font:16px/1.45 Arial,sans-serif;min-height:100vh;padding:clamp(16px,5vw,72px) 5%;font-variant-numeric:tabular-nums}
.manifest{max-width:1000px;margin:auto}
.crossing header{border-top:5px solid var(--ink);display:flex;justify-content:space-between;align-items:end;gap:12px;flex-wrap:wrap;padding:20px 0 28px}
.crossing .port,.crossing h2{color:#106466;font:bold 14px/1.5 Arial,sans-serif;letter-spacing:.1em;margin:0}
.crossing h1{font:bold clamp(30px,5vw,60px)/1.15 Georgia,serif;letter-spacing:-.04em;margin:8px 0 0}
.crossing button{font:inherit;font-weight:bold;color:var(--ink);background:transparent;cursor:pointer;border:1px solid currentColor;border-radius:4px;padding:10px 16px}
.crossing button:hover{background:#e2ede6}
.crossing :focus-visible{outline:3px solid #b64517;outline-offset:4px}
.schedule{display:grid;grid-template-columns:2fr 3fr;gap:clamp(24px,5vw,60px)}
.controls{min-width:0;border-top:1px solid var(--rule)}
.controls label{display:block;font-weight:bold;padding:20px 0;border-bottom:1px solid var(--rule)}
.controls small{color:#466266;font-weight:400;font-size:14px;white-space:nowrap}
.controls input[type=number]{display:block;width:100%;margin-top:8px;background:#fffef9;color:var(--ink);border:1px solid #647f80;padding:8px 16px;border-radius:4px;font:bold 26px/1.4 Arial,sans-serif}
.controls input[aria-invalid=true]{border:2px solid #a43515}
.controls label.boat{display:flex;gap:12px;cursor:pointer}
.boat:has(:checked){background:#e2ede6;box-shadow:8px 0 #e2ede6,-8px 0 #e2ede6}
.boat input{accent-color:var(--sea);width:22px;height:22px;flex:none;margin:0}
.boat small{display:block;white-space:normal;margin-top:4px}
.results{min-width:0}
.board{padding:24px clamp(16px,3vw,36px);background:var(--sea);color:white;border-radius:4px}
.counts{display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:clamp(14px,1.6vw,17px);align-items:baseline;text-wrap:balance}
.counts strong{display:block;font-size:clamp(52px,7vw,84px);line-height:1.1;letter-spacing:-.04em}
.counts div+div{border-left:1px solid #83b1b8;padding-left:16px}
.counts div+div strong{color:#a7e6df;font-size:clamp(38px,5vw,60px)}
.board svg{display:block;width:100%;margin:16px auto 0;max-width:420px}
.board p{font-size:15px;text-align:center;margin:16px 0 0}
.board b{color:#ffbf78;white-space:nowrap}
.announcement{margin-top:20px;padding:12px 0 20px;border-top:3px double var(--sea);border-bottom:1px solid var(--rule)}
.announcement p{font:19px/1.5 Georgia,serif;margin:8px 0 0;text-wrap:pretty}
.results>p{margin:0;padding:16px;border-left:4px solid currentColor;background:#ffe8dc;color:#842a12}
@media(max-width:740px){
  .schedule{grid-template-columns:minmax(0,1fr);gap:16px}
  .crossing header{padding:12px 0 16px}
  .controls label{padding:12px 0}
  .counts div+div{padding-left:12px}
  .announcement p{font-size:17px}
}
@media(max-width:480px){
  .crossing header{gap:8px;padding-bottom:12px}
  .crossing button{padding:8px 12px;min-height:44px;font-size:15px}
  .board{padding:16px}
  .counts{gap:8px}
  .counts div+div{padding-left:8px}
  .board svg{margin-top:8px}
}
`
