'use client'

import { useState } from 'react'

const css = `
body{background:#f8f5ed;color:#173938;font:16px/1.45 Arial,sans-serif}
main{--clay:#ad4128;--line:#d3d5ca;max-width:1060px;margin:auto;padding:clamp(16px,4vw,48px)}
header,.line,.key,.numbers,.check{display:flex;align-items:center;gap:12px}
header,.line{justify-content:space-between}
header{padding-bottom:28px;border-bottom:2px solid;margin-bottom:32px}
svg{width:26%}
small{font-size:14px;color:#516661;font-weight:400}
header small{font-weight:bold;letter-spacing:.13em;color:var(--clay)}
h1,h2,p{margin:0}
h1{font:normal clamp(32px,5vw,60px)/1.15 Georgia,serif;letter-spacing:-.04em;margin-top:8px}
h2{font-size:21px}
article{display:grid;grid-template-columns:35% 1fr;gap:5%;align-items:start}
section{background:#fffefa;border:1px solid var(--line);border-radius:8px;padding:clamp(16px,2.4vw,28px)}
.line,.key{flex-wrap:wrap}
label{display:block;font-weight:bold;margin-top:22px}
input,button{font:inherit;accent-color:var(--clay);color:inherit}
input[type=number]{display:block;width:100%;margin-top:8px;border:1px solid #879891;border-radius:4px;background:white;padding:10px 14px;font-size:23px}
input[aria-invalid=true]{border:2px solid #ae2511}
:focus-visible{outline:3px solid #245eaa;outline-offset:3px}
.check{padding-top:20px;border-top:1px solid var(--line);font-size:15px;cursor:pointer}
.check input{width:22px;height:22px;margin:0;flex:none}
button{cursor:pointer;border:none;background:none;padding:6px 0;color:var(--clay);font-size:15px;text-decoration:underline;text-underline-offset:4px}
button:hover{color:#572015}
.numbers{background:#133d3c;color:white;border-radius:8px;padding:22px 4%;gap:0;margin-bottom:28px}
.numbers div{width:50%;font-weight:bold}
.numbers div+div{border-left:1px solid #71948b;padding-left:6%}
.numbers strong{display:block;color:#ffcb86;font:normal 54px/1.15 Georgia,serif}
.numbers small{display:block;color:#cae0dc}
.key{font-size:14px;color:#405650;margin:12px 0 16px}
i{display:inline-grid;place-items:center;aspect-ratio:1;border:1px solid #8b9189;border-radius:2px}
.key i{width:15px;vertical-align:-2px;margin-right:6px}
.tile{background:var(--clay);border-color:#973622}
.sample{background:#173938;border-color:#173938}
.sample:after{content:'';width:50%;height:50%;background:#ffcb86;border-radius:50%}
.row{padding:16px 0;border-top:1px solid var(--line)}
.row b{font-size:18px}
.grid{display:grid;gap:3px;margin:8px 0}
.grid i{width:100%}
.row .line{margin-bottom:4px}
.row strong{color:var(--clay)}
p{margin-top:8px;padding:14px 16px;background:#efe8d8;border-left:4px solid var(--clay)}
[role=alert]{color:#8e2010}
@media(max-width:780px){
article{grid-template-columns:1fr;gap:20px}
main{max-width:620px}
header{padding-bottom:16px;margin-bottom:20px}
label{margin-top:14px}
}
@media(max-width:490px){
svg{display:none}
header small{font-size:12px}
.numbers{font-size:14px;align-items:start;padding:14px 10px}
.numbers div+div{padding-left:12px}
.numbers strong{font-size:44px}
.grid{gap:2px}
.line{gap:4px 10px}
}
`

export default function Studio() {
  const [x,setX] = useState('73')
  const [y,setY] = useState('24')
  const [sample,setSample] = useState(false)
  const count = Number(x)
  const slots = Number(y)
  const badX = !Number.isInteger(count) || count < 1 || count > 900
  const badY = !Number.isInteger(slots) || slots < 2 || slots > 80
  const capacity = slots - Number(sample)
  const runs = Math.ceil(count / capacity)
  const base = Math.floor(count / runs)
  const more = count % runs
  const last = count - capacity * (runs - 1)

  function row(start: number, end: number, load: number) {
    const columns = Math.ceil(slots / Math.ceil(slots / 24))
    const times = end - start + 1
    const empty = capacity - load
    const emptyLabel = (n: number) => n === 1 ? '1 κενή θέση' : n + ' κενές θέσεις'
    return <div className="row">
      <div className="line">
        <b>{start}ο{end > start && `–${end}ο`} ψήσιμο</b>
        <strong>{times === 1 ? '1 φορτίο' : times + ' ίδια φορτία'}</strong>
      </div>
      <div>{load} {load === 1 ? 'πλακίδιο' : 'πλακίδια'}{sample && ' + 1 δείγμα'} + {emptyLabel(empty)}{times > 1 && ' το καθένα'}</div>
      <div className="grid" aria-hidden="true" style={{
        gridTemplateColumns: `repeat(${columns},1fr)`, maxWidth: columns * 26
      }}>
        {Array.from({length:slots},(_,i) =>
          <i key={i} className={i < load ? 'tile' : i === capacity ? 'sample' : ''}/>
        )}
      </div>
      {times > 1 && <small>{times} × {empty} = {emptyLabel(times * empty)} συνολικά</small>}
    </div>
  }

  return <main lang="el">
    <style>{css}</style>
    <header>
      <div><small>ΕΡΓΑΣΤΗΡΙΟ ΚΕΡΑΜΙΚΗΣ</small><h1>Πλάνο ψησίματος</h1></div>
      <svg viewBox="0 0 206 50" aria-hidden="true">
        {['#ad4128','#195955','#dc9a3e','#ad4128'].map((color,i) =>
          <g key={i} transform={`translate(${25+i*52} 25)`}>
            <rect x="-25" y="-25" width="50" height="50" rx="2" fill={color}/>
            {[0,90,180,270].map(a =>
              <path key={a} fill="#f8f5ed" transform={`rotate(${a+(i%2)*45})`}
                d="M0 0 Q-18 -14 0 -24 Q18 -14 0 0"/>
            )}
            <circle r="5" fill={color}/>
          </g>
        )}
      </svg>
    </header>
    <article>
      <section>
        <div className="line">
          <h2>Παρτίδα</h2>
          <button data-testid="reset" onClick={()=>{setX('73');setY('24');setSample(false)}}>↺ Επαναφορά</button>
        </div>
        <label><span className="line">Πλακίδια <small>1–900</small></span>
          <input data-testid="x" required type="number" step={1} min={1} max={900}
            aria-invalid={badX} value={x} onChange={e=>setX(e.target.value)}/>
        </label>
        <label><span className="line">Θέσεις ανά ψήσιμο <small>2–80</small></span>
          <input data-testid="y" required type="number" step={1} min={2} max={80}
            aria-invalid={badY} value={y} onChange={e=>setY(e.target.value)}/>
        </label>
        <label className="check">
          <input data-testid="z" type="checkbox" checked={sample} onChange={e=>setSample(e.target.checked)}/>
          Κράτησε μία θέση για δείγμα σε κάθε ψήσιμο
        </label>
      </section>
      <div aria-live="polite">
        {badX || badY ? <p role="alert" data-testid="error">
          {badX && 'Πλακίδια · Δώσε ακέραιο από 1 έως 900. '}
          {badY && 'Θέσεις · Δώσε ακέραιο από 2 έως 80.'}
        </p> : <>
          <div className="numbers">
            <div><strong data-testid="main">{runs}</strong>Ψησίματα<small>ελάχιστο πλήθος</small></div>
            <div><strong data-testid="secondary">{runs*capacity-count}</strong>Κενές θέσεις<small>παραγωγής συνολικά</small></div>
          </div>
          <div data-testid="extra">
            <h2>Σειρά φόρτωσης</h2>
            <div className="key">
              <span><i className="tile"/>Πλακίδιο</span>
              <span><i/>Κενή θέση</span>
              {sample && <span><i className="sample"/>1 δείγμα ανά ψήσιμο</span>}
            </div>
            {more > 0 && row(1,more,base+1)}
            {row(more+1,runs,base)}
            <p>{runs === 1 ? 'Η παρτίδα χωράει ολόκληρη σε ένα ψήσιμο.'
              : last < base ? `Με πλήρη φορτία στην αρχή θα έμεν${last === 1 ? 'ε 1 πλακίδιο' : 'αν '+last+' πλακίδια'} για το τέλος. Έτσι βάζεις ${base} στο τελευταίο φορτίο, με τα ίδια ${runs} ψησίματα.`
              : more ? 'Δίνοντας ένα πλακίδιο παραπάνω στα πρώτα φορτία, κρατάς τη διαφορά στο ένα πλακίδιο χωρίς επιπλέον ψήσιμο.'
              : 'Η παρτίδα μοιράζεται ακριβώς σε ίσα φορτία, χωρίς επιπλέον ψήσιμο.'}</p>
          </div>
        </>}
      </div>
    </article>
  </main>
}
