'use client'

import { useState } from 'react'

function tiles(count: number) {
  return count + (count === 1 ? ' πλακίδιο' : ' πλακίδια')
}

export default function Studio() {
  const [x, setX] = useState('73')
  const [y, setY] = useState('24')
  const [sample, setSample] = useState(false)
  const total = Number(x)
  const size = Number(y)
  const badX = !Number.isInteger(total) || total < 1 || total > 900
  const badY = !Number.isInteger(size) || size < 2 || size > 80
  const capacity = size - Number(sample)
  const runs = badX || badY ? 0 : Math.ceil(total / capacity)
  const free = runs * capacity - total
  const base = Math.floor(total / runs)
  const plus = total % runs
  const last = total - (runs - 1) * capacity

  function load(start: number, end: number, count: number) {
    return <div className="load">
      <div className="line">
        <b>{start === end ? 'Ψήσιμο ' + start : 'Ψησίματα ' + start + '–' + end}</b>
        <span>{tiles(count)}{sample && ' + 1 δείγμα'}{start !== end && ' ανά ψήσιμο'}</span>
      </div>
      <div className="bar" aria-hidden="true">
        {Array.from({ length: size }, (_, i) =>
          <i key={i} className={i < count ? 'tile' : i === capacity ? 'sample' : ''} />
        )}
      </div>
    </div>
  }

  return <main lang="el">
    <style>{styles}</style>
    <header>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" fill="currentColor"/>
        {[0,90,180,270].map(a => <g key={a} transform={`rotate(${a} 32 32)`} fill="#fffdf8">
          <path d="M30 30Q6 29 5 5Q29 6 30 30 M32 20Q30 8 21 4H43Q34 8 32 20"/>
          <path d="M12 12Q26 16 26 26Q16 26 12 12" fill="currentColor"/>
        </g>)}
        <circle cx="32" cy="32" r="5" fill="#ffc352"/>
      </svg>
      <div><small>ΕΡΓΑΣΤΗΡΙΟ ΚΕΡΑΜΙΚΗΣ</small><h1>Πλάνο ψησίματος</h1></div>
    </header>
    <div className="sheet">
      <section>
        <h2>Η παρτίδα</h2>
        <label>
          <span className="line">Πλήθος πλακιδίων <em>1–900</em></span>
          <input data-testid="x" type="number" step="1" min="1" max="900" required
            value={x} aria-invalid={badX} onChange={e => setX(e.target.value)}/>
        </label>
        <label>
          <span className="line">Θέσεις ανά ψήσιμο <em>2–80</em></span>
          <input data-testid="y" type="number" step="1" min="2" max="80" required
            value={y} aria-invalid={badY} onChange={e => setY(e.target.value)}/>
        </label>
        <label className="check">
          <input data-testid="z" type="checkbox" checked={sample}
            onChange={e => setSample(e.target.checked)}/>
          Μία θέση για δείγμα σε κάθε ψήσιμο
        </label>
        <button data-testid="reset" type="button" onClick={() => {
          setX('73')
          setY('24')
          setSample(false)
        }}><span aria-hidden="true">↺</span> Επαναφορά</button>
      </section>
      <article aria-live="polite">
        {!runs ? <p data-testid="error" role="alert">
          {badX && 'Συμπλήρωσε ακέραιο από 1 έως 900 για τα πλακίδια. '}
          {badY && 'Συμπλήρωσε ακέραιο από 2 έως 80 για τις θέσεις ανά ψήσιμο.'}
        </p> : <>
          <div className="results">
            <div><strong data-testid="main">{runs}</strong>Ελάχιστα ψησίματα</div>
            <div><strong data-testid="secondary">{free}</strong>Κενές θέσεις παραγωγής συνολικά</div>
          </div>
          <section data-testid="extra">
            <h2>Κατανομή φορτίου</h2>
            <div className="keys">
              <span><i className="tile"/>Πλακίδια</span>
              {sample && <span><i className="sample"/>Δείγμα</span>}
              <span><i/>Κενές θέσεις</span>
            </div>
            {plus > 0 && load(1, plus, base + 1)}
            {load(plus + 1, runs, base)}
            <p>{runs === 1
              ? `Αρκεί ένα ψήσιμο, αφού το καμίνι χωρά έως ${tiles(capacity)}.`
              : base > last
                ? <>Αν γεμίσεις {runs === 2 ? 'το πρώτο ψήσιμο' : `τα πρώτα ${runs - 1} ψησίματα`} με{' '}
                    {tiles(capacity)}{sample && ' και 1 δείγμα'}{runs > 2 && ' το καθένα'}, {last === 1 ? 'μένει' : 'μένουν'}{' '}
                    {tiles(last)} για το τελευταίο. Με αυτή την κατανομή ψήνεις{' '}
                    {plus ? `${base} ή ${base + 1} πλακίδια` : tiles(base)} κάθε φορά, πάλι σε {runs} ψησίματα.</>
                : free === 0
                  ? 'Όλα τα ψησίματα έχουν ίσο φορτίο και καμία θέση δεν μένει κενή.'
                  : 'Άφησε τη μοναδική κενή θέση για το τελευταίο ψήσιμο. Έτσι τα φορτία διαφέρουν μόνο κατά ένα πλακίδιο.'}</p>
          </section>
        </>}
      </article>
    </div>
  </main>
}

const styles = `
body{background:#f6f3eb}
main{--blue:#193e8b;--rule:#d8d6ca;--muted:#586071;--pad:clamp(16px,3vw,36px);
  color:#182947;font:16px/1.45 Arial,sans-serif;max-width:1080px;margin:auto;padding:clamp(24px,6vw,80px) 4%}
header,.line,.check,.keys,.keys span,button{display:flex;align-items:center}
header{gap:16px;color:var(--blue);margin-bottom:var(--pad)}
svg{width:clamp(48px,8vw,76px);flex:none}
small{font-size:clamp(11px,1.5vw,13px);letter-spacing:.13em;font-weight:700}
h1,h2{margin:0;font:normal clamp(27px,5vw,50px)/1.15 Georgia,serif;letter-spacing:-.03em}
h2{font-size:26px;color:var(--blue)}
.sheet{background:#fffefa;border:1px solid var(--rule);display:grid;grid-template-columns:37% 1fr}
section{padding:var(--pad)}
.sheet>section{border-right:1px solid var(--rule)}
label{display:block;margin-top:24px;font-weight:bold}
.line{justify-content:space-between;gap:4px 12px;flex-wrap:wrap}
em,.keys{font:normal 14px/1.4 Arial,sans-serif;color:var(--muted)}
input[type=number]{display:block;margin-top:8px;width:100%;border:1px solid #969da9;border-radius:4px;padding:12px;
  font:bold 22px Arial;color:inherit;background:white}
.check{align-items:flex-start;gap:12px;cursor:pointer;font-weight:normal}
input[type=checkbox]{width:20px;height:20px;flex:none;margin:1px 0;accent-color:var(--blue);cursor:pointer}
button{cursor:pointer;background:none;border:0;color:var(--blue);font:bold 15px Arial;
  padding:0;gap:8px;min-height:44px;margin-top:20px}
button span{font-size:22px}
button:hover{text-decoration:underline}
:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
.results{background:var(--blue);color:white;display:grid;grid-template-columns:45% 55%;padding:var(--pad)}
.results>div+div{padding-left:var(--pad);border-left:1px solid #ffffff63}
strong{display:block;font:normal clamp(46px,6vw,68px)/1 Georgia,serif;margin-bottom:8px}
.keys{gap:8px 16px;flex-wrap:wrap;margin:12px 0 24px}
.keys span{gap:6px}
i{width:14px;height:14px;background:#efece4;border:1px solid #bab8af}
.tile{background:var(--blue);border-color:var(--blue)}
.sample{background:repeating-linear-gradient(45deg,#ffcb62 0 3px,#975419 3px 5px);border-color:#975419}
.load{margin-top:20px;font-size:15px}
.bar{display:flex;gap:2px;margin-top:8px}
.bar i{height:28px;flex:1;min-width:0;border:0}
p{border-top:1px solid var(--rule);padding-top:16px;margin:24px 0 0;color:var(--muted)}
p[role=alert]{margin:var(--pad);color:#962616}
input[aria-invalid=true]{border-color:#962616}
@media(max-width:800px){
  .sheet{display:block}
  .sheet>section{border:0}
  label,button{margin-top:16px}
}
@media(max-width:480px){
  .bar{gap:1px}
  .results{font-size:14px}
  .load .line{display:grid}
}
`
