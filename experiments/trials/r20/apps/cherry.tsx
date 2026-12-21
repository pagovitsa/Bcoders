'use client'
import { useState } from 'react'

function valid(v: number, min: number, max: number) {
  return Number.isInteger(v) && v >= min && v <= max
}

export default function Studio() {
  const [x, setX] = useState('73')
  const [y, setY] = useState('24')
  const [z, setZ] = useState(false)
  const total = Number(x), size = Number(y)
  const a = valid(total, 1, 900), b = valid(size, 2, 80)
  const capacity = size - Number(z)
  const runs = Math.ceil(total / capacity)
  const free = runs * capacity - total
  const add = Math.min(free, 900 - total)
  const base = Math.floor(total / runs), more = total % runs

  function row(start: number, end: number, load: number) {
    return <div className="row">
      <div className="line">
        <span>{start === end ? 'Ψήσιμο ' + start : 'Ψησίματα ' + start + '–' + end}</span>
        <span><strong>{load}</strong> {load === 1 ? 'πλακίδιο' : 'πλακίδια'}
          {z && <em> + 1 δείγμα</em>}</span>
      </div>
      <div className="tiles" aria-hidden="true">
        {Array.from({length:size}, (_,i) =>
          <i key={i} className={i < load ? '' : i === capacity ? 'sample' : 'gap'} />)}
      </div>
    </div>
  }

  return <main lang="el">
    <style>{`
      body{background:#f6f2e9;color:#302921;font:16px/1.45 Arial,sans-serif}
      main{width:min(1060px,92%);margin:auto;padding:30px 0}
      header,.line,.legend,label{display:flex;align-items:center;gap:12px}
      header,.line{justify-content:space-between}
      header{border-bottom:1px solid #d6ccba;padding-bottom:20px}
      header b,button{display:flex;align-items:center;gap:10px;font-size:15px}
      button{cursor:pointer;background:transparent;color:inherit;font-weight:bold;border:0;padding:10px 0}
      button:hover{text-decoration:underline}
      :focus-visible{outline:3px solid #007774;outline-offset:3px}
      h1,h2,.metrics b{font-family:Georgia,serif;font-weight:normal;line-height:1.12;letter-spacing:-.03em}
      h1{font-size:clamp(34px,5vw,58px);margin:32px 0}
      h2{font-size:27px;margin:0 0 10px}
      .grid{display:grid;grid-template-columns:34% 1fr;gap:24px;align-items:start}
      section,aside{border-radius:18px;background:#fffcf6;border:1px solid #ded5c7;padding:clamp(18px,2.7vw,32px)}
      section{grid-row:1;grid-column:1}
      article{grid-column:2;grid-row:1/3;overflow:hidden;border-radius:18px;background:#fffcf6;box-shadow:0 4px 22px #442a1510}
      label{font-weight:bold;font-size:15px;margin-top:22px;justify-content:space-between;flex-wrap:wrap;gap:4px}
      small,p,.legend{color:#655b50;font-weight:normal;font-size:15px}
      input[type=number]{background:white;border:1px solid #b2a898;border-radius:9px;padding:10px 14px;width:100%;margin-top:5px;font:bold 24px Arial;color:inherit}
      input[aria-invalid=true]{border:2px solid #a22d1e}
      .check{justify-content:start;flex-wrap:nowrap;gap:12px;cursor:pointer}
      input[type=checkbox]{width:21px;height:21px;flex-shrink:0;margin:0;accent-color:#215952}
      .metrics{background:#9e3f27;color:#fff8e9;display:grid;grid-template-columns:1fr 1fr;padding:26px 0;text-align:center}
      .metrics div+div{border-left:1px solid #ffffff50}
      .metrics b{font-size:clamp(52px,6vw,78px);display:block;margin-bottom:5px}
      .metrics div{padding:0 10px;font-weight:bold}
      .plan{padding:clamp(18px,3vw,34px)}
      p{margin:0}
      .row{padding:19px 0;border-bottom:1px solid #e3dacd}
      .line{flex-wrap:wrap;gap:3px 12px}
      strong{font-size:24px;color:#913e25}
      em{color:#18544e;font-style:normal;white-space:nowrap}
      .tiles{display:flex;flex-wrap:wrap;gap:4px;margin-top:10px}
      i{display:inline-block;width:clamp(13px,1.52vw,20px);aspect-ratio:1;border-radius:3px;background:linear-gradient(145deg,#e78156,#bc4e2f);box-shadow:inset 0 -2px #83331844}
      i:nth-child(3n){filter:brightness(.94)}
      .gap{background:#faf5eb;border:1px dashed #948574;box-shadow:none}
      .sample{background:repeating-linear-gradient(45deg,#20534d 0 4px,#69958a 4px 6px)}
      .legend{margin-top:20px;flex-wrap:wrap}
      .legend span{display:flex;gap:7px;align-items:center}
      aside{background:#e5ebe1;border:0}
      aside button{margin-top:16px;background:#214f48;color:white;width:100%;justify-content:center;padding:13px;border-radius:9px}
      aside button:disabled{background:#cbd6c7;color:#445449;text-decoration:none;cursor:default}
      [role=alert]{padding:25px;color:#932d1c}
      @media(max-width:780px){
        main{max-width:580px;padding:16px 0}
        .grid{display:flex;flex-direction:column;align-items:stretch;gap:14px}
        h1{margin:21px 0}label{margin-top:13px}
        .metrics{font-size:14px;padding:18px 0}
        header b,header button{font-size:14px;gap:6px}
        header{padding-bottom:12px}
      }
    `}</style>
    <header>
      <b><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        {[0,90,180,270].map(r=><g key={r} transform={'rotate('+r+' 20 20)'}>
          <rect width="19" height="19" rx="3" fill={r%180?'#215952':'#ae4729'}/>
          <path d="M3 3Q17 3 17 17Q3 17 3 3" fill="#f6dbac"/>
        </g>)}
      </svg>Εργαστήριο κεραμικής</b>
      <button data-testid="reset" onClick={()=>{setX('73');setY('24');setZ(false)}}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M2 2v6h6M3 7a7 7 0 1 1 0 6"/>
        </svg>Επαναφορά</button>
    </header>
    <h1>Πλάνο ψησίματος</h1>
    <div className="grid">
      <section>
        <h2>Η παρτίδα σου</h2>
        <label>Πλακίδια <small>1–900</small>
          <input data-testid="x" type="number" required min={1} max={900} step={1} value={x} aria-invalid={!a} onChange={e=>setX(e.target.value)}/>
        </label>
        <label>Θέσεις ανά ψήσιμο <small>2–80</small>
          <input data-testid="y" type="number" required min={2} max={80} step={1} value={y} aria-invalid={!b} onChange={e=>setY(e.target.value)}/>
        </label>
        <label className="check"><input data-testid="z" type="checkbox" checked={z} onChange={e=>setZ(e.target.checked)}/>Κράτησε μία θέση για δείγμα σε κάθε ψήσιμο</label>
      </section>
      {a && b ? <>
        <article aria-live="polite">
          <div className="metrics">
            <div><b data-testid="main">{runs}</b>Ελάχιστα ψησίματα</div>
            <div><b data-testid="secondary">{free}</b>Κενές θέσεις συνολικά</div>
          </div>
          <div className="plan">
            <h2>Σειρά φόρτωσης</h2>
            <p>Ποσότητες ανά ψήσιμο, με διαφορά το πολύ ενός πλακιδίου.</p>
            {more > 0 && row(1,more,base+1)}
            {row(more+1,runs,base)}
            <div className="legend">
              <span><i/>Πλακίδιο</span>
              <span><i className="gap"/>Κενή θέση</span>
              {z && <span><i className="sample"/>Δείγμα</span>}
            </div>
          </div>
        </article>
        <aside data-testid="extra">
          <h2>Χωρίς άλλο ψήσιμο</h2>
          <p>{add ? 'Δοκίμασε να προσθέσεις συμβατά πλακίδια στις κενές θέσεις, μέχρι τα '+(total+add)+' συνολικά.' :
            free ? 'Έφτασες το όριο των 900 πλακιδίων. Οι υπόλοιπες θέσεις μένουν κενές.' :
            'Όλες οι θέσεις καλύφθηκαν. Το επόμενο πλακίδιο απαιτεί νέο ψήσιμο.'}</p>
          <button disabled={!add} onClick={()=>setX(String(total+add))}>
            {add ? '+ Προσθήκη '+add+(add===1?' πλακιδίου':' πλακιδίων') :
              free ? 'Όριο 900 πλακιδίων' : 'Δεν χωρούν άλλα'}
          </button>
        </aside>
      </> : <article data-testid="error" role="alert">Δώσε ακέραιες τιμές εντός ορίων. Πλακίδια από 1 έως 900 και θέσεις από 2 έως 80.</article>}
    </div>
  </main>
}
