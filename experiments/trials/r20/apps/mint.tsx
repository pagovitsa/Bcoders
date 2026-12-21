'use client'

import { useState } from 'react'

function tiles(n: number) {
  return n + (n === 1 ? ' πλακίδιο' : ' πλακίδια')
}

function Plan({ count, size, sample }: { count: number, size: number, sample: boolean }) {
  const capacity = size - Number(sample)
  const runs = Math.ceil(count / capacity)
  const base = Math.floor(count / runs)
  const more = count % runs
  const groups = [
    { start: 1, end: more, load: base + 1 },
    { start: more + 1, end: runs, load: base }
  ]

  return <>
    <div className="totals">
      <div><strong data-testid="main">{runs}</strong>Ελάχιστα ψησίματα</div>
      <div><strong data-testid="secondary">{runs * capacity - count}</strong>Κενές θέσεις παραγωγής συνολικά</div>
    </div>
    <div data-testid="extra" className="plan">
      <h2>Σχέδιο φόρτωσης</h2>
      <p>{runs === 1
        ? `Ψήσε ${tiles(count)} σε μία δόση. Χωράει όλη η παρτίδα, αφού το καμίνι δέχεται έως ${tiles(capacity)}.`
        : more === 0
          ? `Βάλε ${tiles(base)} σε κάθε ψήσιμο. Η παρτίδα μοιράζεται ακριβώς σε ${runs} ίσα φορτία.`
          : `Ξεκίνα με ${tiles(base)} ανά ψήσιμο και πρόσθεσε ένα ${more === 1 ? 'στο πρώτο' : 'σε καθένα από τα πρώτα ' + more}. Έτσι τα φορτία διαφέρουν μόνο κατά ένα πλακίδιο.`}
      </p>
      {groups.filter(g => g.end >= g.start).map(({ start, end, load }) =>
        <div className="batch" key={start}>
          <div className="row">
            <b>{start === end ? 'Ψήσιμο ' + start : `Ψησίματα ${start}–${end}`}</b>
            <span>{tiles(load)}{start !== end && ' ανά ψήσιμο'}</span>
          </div>
          <div aria-hidden="true" className={size > 40 ? 'bar dense' : 'bar'}>
            {Array.from({ length: size }, (_, i) =>
              <i key={i} className={i < load ? 'full' : i === capacity ? 'sample' : ''} />
            )}
          </div>
        </div>
      )}
      <div className="key">
        <span><i className="full" />Πλακίδιο</span>
        <span><i />Κενή θέση</span>
        {sample && <span><i className="sample" />Δείγμα σε κάθε ψήσιμο</span>}
      </div>
    </div>
  </>
}

export default function Studio() {
  const [x, setX] = useState('73')
  const [y, setY] = useState('24')
  const [z, setZ] = useState(false)
  const fields = [
    { id: 'x', label: 'Πλακίδια παρτίδας', value: x, set: setX, min: 1, max: 900 },
    { id: 'y', label: 'Θέσεις ανά ψήσιμο', value: y, set: setY, min: 2, max: 80 }
  ]
  const invalid = fields.filter(f => !Number.isInteger(+f.value) || +f.value < f.min || +f.value > f.max)

  return <main lang="el">
    <style>{styles}</style>
    <header>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        {[0, 90, 180, 270].map(a => <g key={a} transform={`rotate(${a} 32 32)`}>
          <rect x="1" y="1" width="30" height="30" rx="3" fill="#b84c29" />
          <path d="M5 5Q29 5 29 29Q5 29 5 5" fill="#ffdfa9" />
          <circle cx="23" cy="23" r="4" fill="#234941" />
        </g>)}
      </svg>
      <div><small>ΕΡΓΑΣΤΗΡΙΟ ΚΕΡΑΜΙΚΗΣ</small><h1>Πλάνο ψησίματος</h1></div>
    </header>
    <div className="layout">
      <section className="inputs">
        <div className="row">
          <h2>Παρτίδα</h2>
          <button type="button" data-testid="reset" onClick={() => {
            setX('73')
            setY('24')
            setZ(false)
          }}><span aria-hidden="true">↺</span> Επαναφορά</button>
        </div>
        {fields.map(f => <label key={f.id}>
          <span className="row">{f.label}<em>{f.min}–{f.max}</em></span>
          <input type="number" step={1} required min={f.min} max={f.max}
            data-testid={f.id} value={f.value} aria-invalid={invalid.includes(f)}
            onChange={e => f.set(e.currentTarget.value)} />
        </label>)}
        <label className="option">
          <input type="checkbox" data-testid="z" checked={z} onChange={e => setZ(e.currentTarget.checked)} />
          <span>Θέση για δείγμα<em>Δεσμεύει μία θέση σε κάθε ψήσιμο.</em></span>
        </label>
      </section>
      <section aria-label="Αποτελέσματα" aria-live="polite" aria-atomic="true">
        {invalid.length
          ? <div data-testid="error" role="alert">{invalid.map(f =>
              <p key={f.id}>{f.label} — δώσε ακέραιο από {f.min} έως {f.max}.</p>
            )}</div>
          : <Plan count={+x} size={+y} sample={z} />}
      </section>
    </div>
  </main>
}

const styles = `
body{background:#f6f2e9;color:#203e38;font:16px/1.45 Arial,sans-serif}
main{max-width:1070px;margin:auto;padding:clamp(24px,6vw,82px) 5%}
header,.row,.option,.key,.key span{display:flex;align-items:center;gap:12px}
header{gap:20px;margin-bottom:32px}
svg{width:clamp(44px,7vw,72px);flex:none}
small{font-size:clamp(10px,1.6vw,12px);letter-spacing:.15em;font-weight:700;color:#a34121}
h1,h2,strong{margin:0;font:normal 28px/1.14 Georgia,serif;letter-spacing:-.03em}
h1{font-size:clamp(25px,6vw,55px)}
.layout{display:grid;grid-template-columns: minmax(310px,2fr) 3.4fr;gap:22px;align-items:start}
section{background:#fffefa;border-radius:20px;box-shadow:0 6px 22px #5947160a,0 0 0 1px #e6dfd0;overflow:hidden}
.inputs,.plan,.totals,[role=alert]{padding:clamp(20px,2.7vw,34px)}
.row{justify-content:space-between;flex-wrap:wrap;gap:6px}
button{font:600 14px Arial;color:#934324;background:none;border:0;cursor:pointer;padding:9px 2px}
button:hover{text-decoration:underline}
button span{font-size:19px;vertical-align:middle}
label{display:block;font-weight:600;margin-top:24px}
em{display:block;color:#626961;font:normal 14px/1.5 Arial}
input[type=number]{display:block;width:100%;margin-top:8px;font:bold 24px Arial;color:inherit;padding:12px 15px;border:1px solid #afaE9e;border-radius:9px;background:#fcfbf6}
:focus-visible{outline:3px solid #156e98;outline-offset:3px}
.option{align-items:flex-start;border-top:1px solid #e6dfd0;padding-top:24px;cursor:pointer}
input[type=checkbox]{width:21px;height:21px;accent-color:#a74322;margin:1px 0;flex:none}
.option em{margin-top:4px}
.totals{background:#1e443e;color:#fffefa;display:grid;grid-template-columns:1fr 1.15fr;align-items:start;font-size:15px}
.totals div+div{padding-left:12%;border-left:1px solid #ffffff47}
strong{display:block;font-size:60px;color:#ffdda5;line-height:1;margin-bottom:8px}
p{margin:12px 0 0;color:#505d54;line-height:1.55}
.batch{margin-top:24px}
.batch span{font-size:15px}
.bar{display:flex;gap:2px;margin-top:8px}
i{flex:1;background:#ede9de;border:1px solid #c9c3b4;height:32px;border-radius:3px}
.full{background:#bd512d;border-color:#a94320}
.sample{background:repeating-linear-gradient(135deg,#ffdfa4 0 4px,#724c1a 4px 6px);border-color:#855d28}
.dense{gap:1px}
.dense i{border:0;border-radius:0}
.key{margin-top:22px;flex-wrap:wrap;font-size:14px;color:#495850;gap:8px 18px}
.key span{gap:6px}
.key i{width:14px;height:14px}
input[aria-invalid=true],[role=alert]{background:#fff1e9;color:#922d13;border-color:#922d13}
[role=alert] p{color:inherit;margin:0}
@media(max-width:800px){
  .layout{grid-template-columns:1fr}
  main{max-width:620px}
  header{gap:12px;margin-bottom:22px}
  h2{font-size:24px}
  .totals{font-size:14px}
  strong{font-size:48px}
}
@media(max-width:520px){
  .dense{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:3px}
  .dense i{height:auto;aspect-ratio:1;border-radius:3px}
}
`
