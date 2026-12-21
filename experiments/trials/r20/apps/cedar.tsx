'use client'

import { useState } from 'react'

export default function Studio() {
  const [tiles, setTiles] = useState('73')
  const [slots, setSlots] = useState('24')
  const [sample, setSample] = useState(false)
  const x = Number(tiles)
  const y = Number(slots)
  const badX = !Number.isInteger(x) || x < 1 || x > 900
  const badY = !Number.isInteger(y) || y < 2 || y > 80
  const capacity = y - Number(sample)
  const runs = badX || badY ? 0 : Math.ceil(x / capacity)
  const base = runs ? Math.floor(x / runs) : 0
  const larger = runs ? x % runs : 0
  const loads = larger ? [[1, larger, base + 1], [larger + 1, runs, base]] : [[1, runs, base]]

  return <main lang="el">
    <style>{css}</style>
    <header>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        {[0,90,180,270].map(a => <g key={a} transform={`rotate(${a} 32 32)`}>
          <path fill="currentColor" d="M1 1h30v30H1z"/>
          <path fill="#f3b385" d="M1 1Q31 1 31 31Q1 31 1 1"/>
          <circle fill="#fff9ee" cx="16" cy="16" r="4"/>
        </g>)}
      </svg>
      <div><small>ΕΡΓΑΣΤΗΡΙΟ ΚΕΡΑΜΙΚΗΣ</small><h1>Πλάνο ψησίματος</h1></div>
    </header>
    <article>
      <section>
        <div className="line">
          <h2>Παρτίδα</h2>
          <button data-testid="reset" onClick={() => {
            setTiles('73')
            setSlots('24')
            setSample(false)
          }}>↺ Επαναφορά</button>
        </div>
        <label>
          <span className="line">Πλακίδια <span>1–900</span></span>
          <input data-testid="x" type="number" required min={1} max={900} step={1}
            aria-invalid={badX} value={tiles} onChange={e => setTiles(e.target.value)}/>
        </label>
        <label>
          <span className="line">Θέσεις ανά ψήσιμο <span>2–80</span></span>
          <input data-testid="y" type="number" required min={2} max={80} step={1}
            aria-invalid={badY} value={slots} onChange={e => setSlots(e.target.value)}/>
        </label>
        <label className="check">
          <input data-testid="z" type="checkbox" checked={sample} onChange={e => setSample(e.target.checked)}/>
          Κράτησε μία θέση για δείγμα σε κάθε ψήσιμο
        </label>
        {runs > 0 && <div className="capacity">
          <strong>{capacity}</strong> {capacity === 1 ? 'θέση' : 'θέσεις'} για πλακίδια ανά ψήσιμο
        </div>}
      </section>
      <div className="plan" aria-live="polite" aria-atomic="true">
        {!runs ? <p data-testid="error" className="error">
          {badX && 'Συμπλήρωσε ακέραιο από 1 έως 900 για τα πλακίδια. '}
          {badY && 'Συμπλήρωσε ακέραιο από 2 έως 80 για τις θέσεις ανά ψήσιμο.'}
        </p> : <>
          <div className="results">
            <div><strong data-testid="main">{runs}</strong>Ελάχιστα ψησίματα</div>
            <div><strong data-testid="secondary">{runs * capacity - x}</strong>Κενές θέσεις συνολικά</div>
          </div>
          <div data-testid="extra">
            <h2>Φόρτωση ανά ψήσιμο</h2>
            <p>{runs === 1 ? 'Η παρτίδα χωράει ολόκληρη στον φούρνο.'
              : larger ? 'Η διαφορά ενός πλακιδίου κρατά τα φορτία σχεδόν ίσα.'
              : 'Η παρτίδα διαιρείται ακριβώς σε ίσα φορτία.'} Κάθε σειρά δείχνει ένα φόρτωμα.</p>
            {loads.map(([first, last, amount]) => <div key={first} className="load">
              <div className="line">
                <b>{first}ο{first !== last && `–${last}ο`} ψήσιμο</b>
                <div className="quantity">
                  <span><strong>{amount}</strong> {amount === 1 ? 'πλακίδιο' : 'πλακίδια'}{first !== last && ' στο καθένα'}</span>
                  {sample && <span><i className="sample"/>+ 1 δείγμα</span>}
                </div>
              </div>
              <div className="tray" aria-hidden="true" style={{
                gridTemplateColumns: `repeat(${Math.ceil(y / Math.ceil(y / 24))},1fr)`,
                maxWidth: y * 32
              }}>
                {Array.from({ length:y }, (_, i) =>
                  <i key={i} className={i < amount ? 'tile' : i === capacity ? 'sample' : ''}/>)}
              </div>
            </div>)}
            <div className="legend">
              <span><i className="tile"/>Πλακίδιο</span>
              <span><i/>Κενή θέση</span>
              {sample && <span><i className="sample"/>1 δείγμα ανά ψήσιμο</span>}
            </div>
          </div>
        </>}
      </div>
    </article>
  </main>
}

const css = `
main{--ink:#203d39;--clay:#ad4329;--line:#dbd8cb;--dim:#536661;--pad:clamp(20px,3.4vw,44px);
  color:var(--ink);background:#efece3;min-height:100vh;padding:clamp(24px,7vh,84px) 4%;
  font:16px/1.45 Arial,sans-serif;font-variant-numeric:tabular-nums}
header,article{max-width:1040px;margin:auto}
header{display:flex;align-items:center;gap:clamp(12px,2vw,24px);margin-bottom:32px}
svg{width:clamp(44px,7vw,72px);color:var(--clay)}
small{font-size:clamp(10px,1.3vw,13px);font-weight:bold;letter-spacing:.16em;color:var(--clay)}
h1,h2{font:normal clamp(25px,5vw,52px)/1.12 Georgia,serif;margin:0}
h2{font-size:clamp(23px,3vw,29px)}
article{display:grid;grid-template-columns:minmax(320px,36%) 1fr;border-radius:12px;
  overflow:hidden;background:#fffdf7;box-shadow:0 6px 24px #48361a0c}
section,.plan{padding:var(--pad)}
section{background:var(--ink);color:#fffdf7}
.line,.legend{display:flex;align-items:center;justify-content:space-between;gap:4px 12px;flex-wrap:wrap}
button{cursor:pointer;background:none;color:inherit;font:inherit;font-size:15px;
  border:1px solid #809a90;border-radius:5px;min-height:40px;padding:4px 10px}
button:hover{background:#395550}
button:focus-visible,input:focus-visible{outline:3px solid #ffc48d;outline-offset:3px}
label{display:block;margin-top:24px}
label .line span,.capacity{color:#c4d6ce;font-size:14px}
input[type=number]{display:block;width:100%;margin-top:8px;font:bold 26px Arial;padding:12px 16px;
  background:#fffdf7;color:var(--ink);border:0;border-radius:5px}
input[aria-invalid=true]{box-shadow:inset 0 0 0 3px #ec795f}
.check{display:flex;align-items:flex-start;gap:12px;cursor:pointer}
input[type=checkbox]{flex:none;margin:0;width:24px;height:24px;accent-color:#ffc48d}
.capacity{border-top:1px solid #607c74;margin-top:24px;padding-top:16px}
.capacity strong{color:#ffc48d;font-size:18px}
.results{display:grid;grid-template-columns:1fr 1fr;padding-bottom:24px;border-bottom:1px solid var(--line);margin-bottom:24px}
.results div+div{padding-left:var(--pad);border-left:1px solid var(--line)}
.results strong{display:block;font:normal clamp(52px,7vw,80px)/1 Georgia,serif;margin-bottom:8px}
.results div:first-child strong,.quantity strong,.error{color:var(--clay)}
p{margin:8px 0 0;color:var(--dim)}
.load{margin-top:20px}
.tray{display:grid;gap:2px;margin-top:8px}
i{display:block;aspect-ratio:1;border-radius:2px;box-shadow:inset 0 0 0 1px #999f94}
.tile{background:#bc5133;box-shadow:none}
.tile:after,.sample:after{content:'';display:block;width:100%;height:100%;border-radius:0 100%;background:#df7950}
.sample{background:var(--ink);box-shadow:none}
.sample:after{transform:rotate(45deg) scale(.5);background:#fffdf7;border-radius:0}
.legend{justify-content:flex-start;gap:8px 20px;margin-top:24px;color:var(--dim);font-size:14px}
.legend span,.quantity,.quantity span{display:flex;align-items:center;gap:6px}
.legend i,.quantity i{width:16px}
.quantity{flex-wrap:wrap;font-size:15px;gap:4px 12px}
.quantity strong{font-size:22px}
.plan{container-type:inline-size}
@container(max-width:450px){.load .line{flex-direction:column;align-items:flex-start}}
@media(max-width:760px){
  article{display:block}
  header{margin-bottom:20px}
  label{margin-top:16px}
  input[type=number]{padding:8px 12px}
  .capacity{margin-top:16px;padding-top:12px}
  .results,.load{font-size:15px}
}
`
