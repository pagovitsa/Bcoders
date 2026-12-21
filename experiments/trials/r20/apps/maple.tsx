'use client'

import { useState } from 'react'

const pieces = (n: number) => n + (n === 1 ? ' πλακίδιο' : ' πλακίδια')

export default function Studio() {
  const [x, setX] = useState('73')
  const [y, setY] = useState('24')
  const [z, setZ] = useState(false)
  const fields = [
    { id: 'x', title: 'Πλακίδια παρτίδας', value: x, set: setX, min: 1, max: 900 },
    { id: 'y', title: 'Θέσεις ανά ψήσιμο', value: y, set: setY, min: 2, max: 80 }
  ]
  const invalid = fields.filter(({ value, min, max }) =>
    !Number.isInteger(+value) || +value < min || +value > max
  )
  const capacity = +y - Number(z)
  const runs = Math.ceil(+x / capacity)
  const base = Math.floor(+x / runs)
  const bonus = +x % runs

  function row(start: number, end: number, load: number) {
    return <div className="row">
      <div className="line">
        <span>{start === end ? 'Ψήσιμο ' + start : 'Ψησίματα ' + start + '–' + end}</span>
        <strong>{pieces(load)} <span>ανά ψήσιμο</span></strong>
      </div>
      <div className="rack" aria-hidden="true" style={{ gridTemplateColumns: 'repeat(' + Number(y) + ', 1fr)' }}>
        {Array.from({ length: +y }, (_, i) =>
          <i key={i} className={i < load ? 'tile' : i === capacity ? 'sample' : ''} />
        )}
      </div>
    </div>
  }

  return <main lang="el">
    <header className="line">
      <svg width="66" height="66" viewBox="0 0 64 64" aria-hidden="true">
        {[0, 90, 180, 270].map(angle =>
          <g key={angle} transform={'rotate(' + angle + ' 32 32)'} fill="#b34425">
            <rect width="31" height="31" rx="3"/>
            <path fill="#ffe5c0" d="M3 3Q30 3 28 28Q3 30 3 3"/>
            <circle cx="20" cy="20" r="5"/>
          </g>
        )}
      </svg>
      <div><small>ΚΕΡΑΜΙΚΗ</small><h1>Πλάνο ψησίματος</h1></div>
      <button data-testid="reset" onClick={() => {setX('73'); setY('24'); setZ(false)}}>
        <span aria-hidden="true">↺</span> Επαναφορά
      </button>
    </header>
    <article>
      <section>
        <h2>Στοιχεία παρτίδας</h2>
        {fields.map(({ id, title, min, max, value, set }) => {
          const adjust = (delta: number) => set(String(Math.min(max, Math.max(min, Math.round(+value) + delta))))
          return <div key={id} className="field">
            <div className="line"><label htmlFor={id}>{title}</label><span>{min}–{max}</span></div>
            <div className="step">
              <button onClick={() => adjust(-1)} aria-label={'Μείωση · ' + title}>−</button>
              <input id={id} data-testid={id} type="number" step={1} required min={min} max={max}
                aria-invalid={invalid.some(f => f.id === id)} value={value}
                onChange={event => set(event.target.value)} />
              <button onClick={() => adjust(1)} aria-label={'Αύξηση · ' + title}>+</button>
            </div>
          </div>
        })}
        <label className="check">
          <input type="checkbox" data-testid="z" checked={z} onChange={event => setZ(event.target.checked)} />
          <span>Κράτησε μία θέση για δείγμα σε κάθε ψήσιμο</span>
        </label>
      </section>
      <aside aria-live="polite" aria-atomic="true">
        {invalid.length ? <div data-testid="error" role="alert">
          {invalid.map(f => <p key={f.id}>{f.title} · Δώσε ακέραιο από {f.min} έως {f.max}.</p>)}
        </div> : <>
          <div className="stats">
            <div>Ελάχιστα ψησίματα<b data-testid="main">{runs}</b></div>
            <div>Κενές θέσεις παραγωγής συνολικά<b data-testid="secondary">{runs * capacity - +x}</b></div>
          </div>
          <div data-testid="extra">
            <h2>Πρόγραμμα φόρτωσης</h2>
            <div className="legend">
              <span><i className="tile"/>Πλακίδια</span>
              <span><i/>Κενές θέσεις</span>
              {z && <span><i className="sample"/>Τελευταία θέση · δείγμα</span>}
            </div>
            {bonus > 0 && row(1, bonus, base + 1)}
            {row(bonus + 1, runs, base)}
            <p>{runs === 1
              ? 'Όλη η παρτίδα χωρά σε ένα ψήσιμο με διαθέσιμο χώρο για ' + pieces(capacity) + '.'
              : bonus === 0
                ? 'Η παρτίδα μοιράζεται ακριβώς. Βάλε από ' + pieces(base) + ' σε κάθε ψήσιμο.'
                : 'Βάλε ' + pieces(base) + ' σε κάθε ψήσιμο και ' +
                  (bonus === 1 ? 'ένα ακόμη στο πρώτο' : 'από ένα ακόμη στα πρώτα ' + bonus) +
                  '. Έτσι τα φορτία διαφέρουν μόνο κατά ένα πλακίδιο.'}</p>
          </div>
        </>}
      </aside>
    </article>
    <style>{css}</style>
  </main>
}

const css = `
body{background:#f6f1e7;color:#372224;font:16px/1.45 Arial,sans-serif}
main{width:min(1020px,93%);margin:clamp(22px,8vh,92px) auto}
.line,.step,.check,.legend,.legend span{display:flex;align-items:center;gap:10px}
.line{justify-content:space-between}
header.line{justify-content:flex-start;gap:18px;margin-bottom:32px}
h1,h2{font-family:Georgia,serif;margin:0;line-height:1.15}
h1{font-size:clamp(30px,5vw,54px);letter-spacing:-.035em}
h2{font-size:26px}
small{font-weight:bold;letter-spacing:.22em;color:#a43f21}
button,input{font:inherit;color:inherit;cursor:pointer}
button{border:none;background:none;min-height:44px;border-radius:8px;color:#963619}
header button{margin-left:auto;border:1px solid #cbb6a5;padding:0 12px}
button span{font-size:21px;vertical-align:middle}
button:hover{background:#f6e1d1}
:focus-visible{outline:3px solid #1a6877;outline-offset:2px}
article{display:grid;grid-template-columns:40% 60%;border-radius:20px;overflow:hidden;background:#fffcf6;box-shadow:0 16px 42px #603a2814}
section,aside{padding:clamp(22px,4vw,48px)}
.field{margin-top:30px}
.field span{font-size:14px;color:#785f55}
.field label,strong{font-weight:bold}
.step{margin-top:8px;border:1px solid #cbbbad;background:white;padding:5px;border-radius:12px}
.step:has([aria-invalid=true]){border:2px solid #ba331f}
.step button{font-size:26px;width:50px}
.step input{appearance:textfield;min-width:0;width:100%;border:0;font-size:26px;font-weight:bold;text-align:center;cursor:text}
input::-webkit-inner-spin-button{appearance:none}
.check{margin-top:30px;padding-top:24px;border-top:1px solid #ded5c9;cursor:pointer}
.check input{flex:none;accent-color:#ad4125;width:22px;height:22px}
aside{background:#422629;color:#fff4df}
.stats{display:grid;grid-template-columns:45% 55%;font-size:15px;margin-bottom:26px;border-bottom:1px solid #765655;padding-bottom:24px}
.stats div{display:flex;flex-direction:column;justify-content:space-between;padding-right:6px}
.stats div+div{padding-left:12%;border-left:1px solid #765655}
b{font:normal clamp(48px,7vw,80px)/1 Georgia,serif;margin-top:8px}
.stats div:first-child b,strong{color:#ffb084}
.legend{gap:6px 17px;flex-wrap:wrap;font-size:14px;margin:12px 0}
.legend span{gap:6px}
i{background:#896765;border-radius:3px}
.legend i{width:13px;height:13px}
.tile{background:#ffa476}
.sample{box-shadow:inset 0 0 0 1px #ffefbf;background:repeating-linear-gradient(45deg,#ffe4a3 0 3px,#86564a 3px 5px)}
.row{margin-top:20px}
.row strong{text-align:right}
.row strong span{display:block;font-size:14px;font-weight:normal}
.rack{display:grid;gap:clamp(1px,.24vw,3px);height:26px;margin-top:7px}
p{margin:26px 0 0;padding-left:14px;border-left:3px solid #ffa476}
@media(max-width:760px){
main{max-width:560px;margin-top:22px}
article{display:block}
header.line{gap:10px;flex-wrap:wrap;margin-bottom:18px}
svg{width:44px;height:44px}
.field,.check{margin-top:18px}
.check{padding-top:16px}
.stats{font-size:14px}
}
@media(max-width:480px){
body{font-size:15px}
h1{font-size:27px}
h2{font-size:23px}
section,aside{padding:20px}
.rack{gap:1px}
header button{font-size:14px}
}
`
