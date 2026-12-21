'use client'

import { useState } from 'react'

function call(first: number, last: number) {
  return first === last
    ? `Ο αριθμός ${first} επιβιβάζεται`
    : `Οι αριθμοί ${first}–${last} επιβιβάζονται`
}

export default function Crossing() {
  const [people, setPeople] = useState('37')
  const [seats, setSeats] = useState('12')
  const [boat, setBoat] = useState(false)
  const x = Number(people)
  const y = Number(seats)
  const badX = !people || !Number.isInteger(x) || x < 0 || x > 90
  const badY = !Number.isInteger(y) || y < 1 || y > 30
  const small = boat ? Math.min(x, 8) : 0
  const trips = badX || badY ? 0 : Math.ceil((x - small) / y)
  const full = Math.max(0, trips - 1)
  const beforeLast = small + full * y
  const aboard = x - beforeLast

  const notice = [
    x ? 'Ακολουθούμε τη σειρά προσέλευσης.' : 'Με 0 ταξιδιώτες δεν γίνεται καμία αναχώρηση.',
    small > 0 && `${call(1, small)} πρώτα στο μικρό σκάφος για 1 διαδρομή.`,
    full === 1 && `${call(small + 1, beforeLast)} στην 1η αναχώρηση του βασικού σκάφους.`,
    full > 1 && `${call(small + 1, beforeLast)} ανά ${y} στις πρώτες ${full} αναχωρήσεις του βασικού σκάφους.`,
    trips ? `${call(beforeLast + 1, x)} στην ${trips}η και τελευταία αναχώρηση του βασικού σκάφους.`
          : 'Το βασικό σκάφος δεν θα αναχωρήσει.',
  ].filter(Boolean).join(' ')

  return (
    <main className="crossing" lang="el">
      <style>{`
        .crossing {
          --ink:#102946; --sea:#06489e; --sky:#b9e2ff; --sun:#ffd442; --edge:#bbc7ca;
          color:var(--ink); background:#f6f5ee; min-height:100svh; padding:clamp(20px,6vw,80px) 16px;
          font:16px/1.45 "Segoe UI",Arial,sans-serif; font-variant-numeric:tabular-nums;
        }
        .crossing article {max-width:976px;margin:auto}
        .crossing header,.crossing .line {display:flex;align-items:center;justify-content:space-between;gap:12px}
        .crossing .line {flex-wrap:wrap;row-gap:4px}
        .crossing .line small,.crossing .deck span {white-space:nowrap}
        .crossing header {padding-bottom:24px}
        .crossing h1,.crossing h2,.crossing p {margin:0}
        .crossing h1,.crossing h2 {text-wrap:balance}
        .crossing h1 {font-size:clamp(32px,5vw,56px);line-height:1.1;letter-spacing:-.045em}
        .crossing .kicker {letter-spacing:.14em;font-size:12px;font-weight:800;color:var(--sea);margin-bottom:8px}
        .crossing header svg {width:27%;max-width:248px;flex-shrink:0}
        .crossing .board {display:grid;grid-template-columns:40% 60%;background:white;border:1px solid var(--edge);border-radius:8px;overflow:hidden}
        .crossing .options,.crossing .results,.crossing footer {padding:clamp(20px,3.5vw,40px);min-width:0}
        .crossing h2 {font-size:21px;line-height:1.2;letter-spacing:-.025em}
        .crossing button {min-height:44px;font:inherit;font-weight:600;font-size:14px;color:var(--sea);background:none;border:0;text-decoration:underline;text-underline-offset:4px;padding:8px 0;cursor:pointer}
        .crossing button:hover {text-decoration-thickness:2px}
        .crossing label {display:block;font-weight:600;margin-top:20px}
        .crossing small {font-size:14px;color:#516479;font-weight:400}
        .crossing input[type=number] {display:block;margin-top:8px;width:100%;border:1px solid #657a91;border-radius:4px;padding:8px 12px;font:inherit;font-size:22px;font-weight:700;color:inherit;background:#fafbfc}
        .crossing input[aria-invalid=true] {border:2px solid #ba2424}
        .crossing label.boat {display:flex;gap:12px;align-items:center;cursor:pointer}
        .crossing .boat input {margin:0;accent-color:var(--sea);width:24px;height:24px;flex:none}
        .crossing :focus-visible {outline:3px solid var(--sea);outline-offset:3px}
        .crossing .results {background:var(--sea);color:white;display:flex;flex-direction:column;justify-content:center;gap:24px}
        .crossing .results>p {border-left:4px solid var(--sun);padding-left:16px;line-height:1.6}
        .crossing .metrics {display:grid;grid-template-columns:1fr 1fr;gap:16px;font-weight:600}
        .crossing .metrics b {display:block;font:700 clamp(56px,8vw,96px)/1 Arial,sans-serif;letter-spacing:-.06em;margin-bottom:8px}
        .crossing .metrics div:first-child b {color:var(--sun)}
        .crossing .metrics div+div b {font-size:clamp(42px,6vw,72px);padding-top:clamp(14px,2vw,24px)}
        .crossing .deck {padding-top:20px;border-top:1px solid #ffffff63;font-size:15px}
        .crossing .deck span {font-weight:700;color:var(--sun)}
        .crossing .seats {display:flex;flex-wrap:wrap;gap:6px;margin-top:16px}
        .crossing .seats i {width:20px;height:24px;border:2px solid var(--sky);border-radius:7px 7px 3px 3px}
        .crossing .seats .taken {background:var(--sun);border-color:var(--sun)}
        .crossing footer {grid-column:1/-1;background:#fff2bf;border-top:2px dashed #c9b876;display:flex;gap:20px}
        .crossing footer svg {flex:none;color:var(--sea)}
        .crossing footer p {margin-top:8px;font-size:clamp(16px,2vw,20px);line-height:1.55;max-width:68ch;text-wrap:pretty}
        @media(max-width:760px){
          .crossing .board {grid-template-columns:100%}
          .crossing header svg {width:24%}
          .crossing label {margin-top:12px}
          .crossing footer {gap:12px}
        }
        @media(max-width:480px){
          .crossing header {padding-bottom:16px}
          .crossing header svg,.crossing footer svg {display:none}
          .crossing .results {gap:16px}
          .crossing .metrics {font-size:15px;gap:12px}
          .crossing .deck {padding-top:16px}
          .crossing .seats i {width:18px;height:22px}
        }
      `}</style>
      <article>
        <header>
          <div>
            <p className="kicker">ΣΥΝΔΕΣΗ ΝΗΣΙΟΥ</p>
            <h1>Πλάνο επιβίβασης</h1>
          </div>
          <svg aria-hidden="true" viewBox="0 0 248 92" fill="var(--sea)">
            <circle cx="190" cy="36" r="32" fill="var(--sun)" />
            <path d="M75 53V29h22V13h13v16h45l17 24zM42 57h161l-20 20H61z" />
            <path stroke="white" strokeWidth="8" strokeDasharray="10 6" d="M85 42h71" />
            <path stroke="var(--sea)" strokeWidth="4" fill="none" d="M2 84q11-8 22 0t22 0t22 0t22 0t22 0t22 0t22 0t22 0t22 0t22 0t22 0M22 22q9-2 14 6 4-8 14-6" />
          </svg>
        </header>
        <div className="board">
          <section className="options">
            <div className="line">
              <h2>Δρομολόγιο</h2>
              <button type="button" data-testid="reset" onClick={() => {
                setPeople('37')
                setSeats('12')
                setBoat(false)
              }}>Επαναφορά</button>
            </div>
            <label>
              <span className="line">Ταξιδιώτες <small>0–90</small></span>
              <input data-testid="x" type="number" min={0} max={90} required
                value={people} aria-invalid={badX} onChange={e => setPeople(e.target.value)} />
            </label>
            <label>
              <span className="line">Θέσεις ανά αναχώρηση <small>1–30</small></span>
              <input data-testid="y" type="number" min={1} max={30} required
                value={seats} aria-invalid={badY} onChange={e => setSeats(e.target.value)} />
            </label>
            <label className="boat">
              <input data-testid="z" type="checkbox" checked={boat} onChange={e => setBoat(e.target.checked)} />
              <span>Πρόσθετο μικρό σκάφος<br /><small>Φεύγει πρώτο, μία φορά, με έως 8 άτομα.</small></span>
            </label>
          </section>
          <section className="results" aria-live="polite" aria-atomic="true">
            {badX || badY ? <p data-testid="error">
              {badX && 'Για τους ταξιδιώτες δώσε ακέραιο από 0 έως 90. '}
              {badY && 'Για τις θέσεις δώσε ακέραιο από 1 έως 30.'}
            </p> : <>
              <h2>Βασικό σκάφος</h2>
              <div className="metrics">
                <div><b data-testid="main">{trips}</b>{trips === 1 ? 'αναχώρηση' : 'αναχωρήσεις'}</div>
                <div><b data-testid="secondary">{trips ? y - aboard : 0}</b>
                  {trips && y - aboard === 1 ? 'κενή θέση' : 'κενές θέσεις'}{trips > 0 && ' στην τελευταία'}
                </div>
              </div>
              <div className="deck">
                {trips ? <>
                  <div className="line"><strong>Τελευταία αναχώρηση</strong><span>{aboard} / {y} θέσεις</span></div>
                  <div className="seats" aria-hidden="true">
                    {Array.from({ length:y }, (_, i) => <i key={i} className={i < aboard ? 'taken' : ''} />)}
                  </div>
                </> : small ? 'Όλοι χωρούν στο μικρό σκάφος.' : 'Δεν υπάρχουν ταξιδιώτες.'}
              </div>
            </>}
          </section>
          {!badX && !badY && <footer>
            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
              <path d="M3 12h10l12-7v24l-12-7H3zM13 12v10M6 22l3 10h6l-3-10M29 12l4-3m-4 8h6m-6 5 4 3" />
            </svg>
            <div><h2>Ανακοίνωση προς ταξιδιώτες</h2><p data-testid="extra">{notice}</p></div>
          </footer>}
        </div>
      </article>
    </main>
  )
}
