'use client'

import { useState } from 'react'

const css = `
body{background:#f4efe5;color:#342820;font:16px/1.45 Arial,sans-serif}
main{max-width:1072px;margin:auto;padding:clamp(20px,7vh,84px) 24px;font-variant-numeric:tabular-nums}
header,.line,.sample,button{display:flex;align-items:center;gap:12px}
header{gap:20px;margin-bottom:32px}
header svg{width:72px;flex:none}
small{font-size:13px;font-weight:bold;letter-spacing:.14em;color:#9e3e1b}
h1,h2,p{margin:0}
h1,h2,strong{font-family:Georgia,'Times New Roman',serif;font-weight:400}
h1{font-size:clamp(34px,5vw,56px);line-height:1.08;letter-spacing:-.03em}
h2{font-size:28px;line-height:1.2}
article{display:grid;grid-template-columns:40% 60%;border-radius:16px;box-shadow:0 12px 40px #53371d10;background:#fffdf8}
section{padding:clamp(24px,3.8vw,44px);min-width:0}
section+section{background:#302923;color:#fff9ed;border-radius:0 16px 16px 0}
label{display:block;font-weight:bold;margin:24px 0}
.line{justify-content:space-between;flex-wrap:wrap;gap:4px 12px}
.range,.sample span{color:#70645a;font-size:14px;font-weight:400}
input,button{font:inherit;color:inherit;cursor:pointer}
input[type=number]{cursor:text;width:100%;margin-top:8px;padding:8px 16px;font:26px/1.4 Arial,sans-serif;background:white;border:1px solid #a69b90;border-radius:6px}
input[aria-invalid=true]{border:2px solid #ab2d1f;background:#fff6f1}
input[type=checkbox]{width:24px;height:24px;flex:none;accent-color:#9e3e1b;margin:0}
.sample{cursor:pointer;line-height:1.4;border-block:1px solid #ddd6cc;padding:20px 0}
.sample span{display:block;margin-top:4px}
button{min-height:44px;border:0;border-radius:6px;justify-content:center;padding:10px 16px;font-weight:bold;background:#ffb586;color:#302923}
button:hover:enabled{background:#ffd5b5}
button:disabled{background:#534b44;color:#ddd5ca;cursor:default}
button.reset{color:#93401e;background:none;padding:8px 4px;gap:8px}
button.reset:hover{background:#f7ecdf}
:focus-visible{outline:3px solid #2599b5;outline-offset:4px}
.stats{display:grid;grid-template-columns:1fr 1fr}
.stats>div{padding-right:12px}
.stats>div+div{padding:0 0 0 24px;border-left:1px solid #62574c}
strong{display:block;font-size:76px;line-height:1;color:#ffb586;margin-bottom:8px}
.stats div+div strong{color:inherit}
.capacity{margin:24px 0;padding-top:20px;border-top:1px solid #62574c;color:#ece0d1}
.bar{display:flex;height:24px;margin:6px 0 16px;background:repeating-linear-gradient(135deg,#827669 0 2px,#4c4239 2px 6px);position:relative}
.bar i{background:#ffb586}
.bar i+i{background:#fff1ce;box-shadow:inset 0 0 0 1px #302923}
.bar b{position:absolute;inset:0;background:linear-gradient(to left,#302923 1px,transparent 1px)}
.action{margin-top:24px}
.action p{flex:1 1 235px}
.action button{flex:1 0 auto}
[role=alert]{color:#ffceb0}
@media(max-width:820px){
 main{max-width:620px;padding:24px 16px}
 article{display:block}
 section+section{border-radius:0 0 16px 16px}
 label{margin:16px 0}
 .sample{padding:16px 0}
 header{margin-bottom:20px;gap:12px}
 header svg{width:52px}
}
@media(max-width:420px){
 section{padding:20px 16px}
 .stats>div+div{padding-left:12px}
 strong{font-size:56px}
 .stats,.line{font-size:15px}
}
`

export default function Studio() {
  const [tiles, setTiles] = useState('73')
  const [slots, setSlots] = useState('24')
  const [sample, setSample] = useState(false)
  const x = Number(tiles)
  const y = Number(slots)
  const badX = !Number.isInteger(x) || x < 1 || x > 900
  const badY = !Number.isInteger(y) || y < 2 || y > 80
  const capacity = y - Number(sample)
  const runs = Math.ceil(x / capacity)
  const total = runs * capacity
  const free = total - x
  const add = Math.min(free, 900 - x)
  const unit = add === 1 ? 'πλακίδιο' : 'πλακίδια'

  function bar(label: string, count: number) {
    const empty = total - count
    return <div>
      <div className="line"><b>{label}</b>
        <span>{count} {count === 1 ? 'πλακίδιο' : 'πλακίδια'} · {empty} {empty === 1 ? 'κενή θέση' : 'κενές θέσεις'}</span>
      </div>
      <div className="bar" aria-hidden="true">
        <i style={{width: x / total * 100 + '%'}} />
        {count > x && <i style={{width: add / total * 100 + '%'}} />}
        {runs <= 20 && <b style={{backgroundSize: 100 / runs + '% 100%'}} />}
      </div>
    </div>
  }

  return <main lang="el">
    <style>{css}</style>
    <header>
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <rect width="72" height="72" rx="4" fill="#aa4624" />
        <path fill="#ffe5c4" d="M8 64V36a28 28 0 0 1 56 0v28h-5V36a23 23 0 0 0-46 0v28zM35 61C11 56 36 33 32 22c20 13 3 19 14 24 3-3 3-7 3-9 10 15-1 23-10 24 5-6 2-11-2-16 0 5-8 9-2 16"/>
      </svg>
      <div><small>ΚΕΡΑΜΙΚΗ</small><h1>Πλάνο ψησίματος</h1></div>
    </header>
    <article>
      <section>
        <h2>Η παρτίδα σου</h2>
        <label>
          <span className="line">Πλακίδια<span className="range">1 – 900</span></span>
          <input data-testid="x" type="number" min={1} max={900} step={1} required
            aria-invalid={badX} value={tiles} onChange={e => setTiles(e.target.value)} />
        </label>
        <label>
          <span className="line">Θέσεις ανά ψήσιμο<span className="range">2 – 80</span></span>
          <input data-testid="y" type="number" min={2} max={80} step={1} required
            aria-invalid={badY} value={slots} onChange={e => setSlots(e.target.value)} />
        </label>
        <label className="sample">
          <input data-testid="z" type="checkbox" checked={sample} onChange={e => setSample(e.target.checked)} />
          <b>Θέση για δείγμα
            <span>Κράτησε μία σε κάθε ψήσιμο.</span>
          </b>
        </label>
        <button data-testid="reset" className="reset" onClick={() => {
          setTiles('73')
          setSlots('24')
          setSample(false)
        }}><span aria-hidden="true">↺</span> Επαναφορά</button>
      </section>
      <section aria-live="polite">
        {badX || badY ? <div data-testid="error" role="alert">
          Χρησιμοποίησε ακέραιες τιμές. {badX && 'Πλακίδια από 1 έως 900. '}{badY && 'Θέσεις από 2 έως 80.'}
        </div> : <>
          <div className="stats">
            <div><strong data-testid="main">{runs}</strong>{runs === 1 ? 'ψήσιμο' : 'ψησίματα'} κατ’ ελάχιστο</div>
            <div><strong data-testid="secondary">{free}</strong>{free === 1 ? 'κενή θέση' : 'κενές θέσεις'} παραγωγής</div>
          </div>
          <div data-testid="extra">
            <p className="capacity">Θέσεις παραγωγής ανά ψήσιμο · {capacity}<br/>
              Σύνολο για την παρτίδα · {runs} × {capacity} = {total}</p>
            {bar('Τώρα', x)}
            {add > 0 && bar('Με ' + add + ' επιπλέον ' + unit, x + add)}
            <div className="line action">
              <p>{!free ? 'Η παρτίδα καλύπτει όλες τις θέσεις παραγωγής.' :
                x === 900 ? 'Έφτασες το όριο των 900 πλακιδίων.' :
                <>{add < free && <>{free} κενές θέσεις τώρα · {free - add} μετά.<br/></>}
                  {add === 1 ? 'Χωρά ακόμη 1 συμβατό πλακίδιο' : 'Χωρούν ακόμη ' + add + ' συμβατά πλακίδια'}
                  {add < free ? ' μέχρι το όριο των 900, χωρίς νέο ψήσιμο.' : ' χωρίς νέο ψήσιμο.'}</>}</p>
              <button disabled={!add} onClick={() => setTiles(String(x + add))}>Πρόσθεσε{add > 0 && ' ' + add}</button>
            </div>
          </div>
        </>}
      </section>
    </article>
  </main>
}
