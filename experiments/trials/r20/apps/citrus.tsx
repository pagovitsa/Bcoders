'use client'

import { useState } from 'react'

const css = `
.sheet{--ink:#143e3c;--paper:#fbf8ee;--red:#ad3923;min-height:100vh;background:var(--paper);color:var(--ink);font:16px/1.45 Arial,sans-serif;font-variant-numeric:tabular-nums;padding:clamp(16px,5vw,72px) 5%}
.sheet article{max-width:1000px;margin:auto}
.sheet header{border-top:5px solid;border-bottom:1px solid;display:flex;align-items:center;justify-content:space-between;padding:24px 0;gap:12px}
.sheet small{font:bold 13px Arial;letter-spacing:.13em;color:var(--red)}
.sheet h1{font:normal clamp(34px,5.5vw,66px)/1.1 Georgia,serif;letter-spacing:-.04em;margin:8px 0 0}
.sheet header svg{width:128px;flex:none}
.desk{display:grid;grid-template-columns:30% 1fr;gap:6%;padding:36px 0}
.sheet label{display:block;font-weight:bold;margin-bottom:24px;cursor:pointer}
.sheet em{font:normal 14px Arial;float:right;line-height:24px;color:#49635c}
.measure{display:flex;gap:8px;align-items:center;border:1px solid #71857b;border-radius:4px;padding-right:16px;margin-top:8px;background:#fffef9}
.measure input{color:inherit;font:normal 28px Georgia,serif;padding:10px 12px;width:100%;min-width:0;background:none;border:0}
.sheet .reserve{display:flex;align-items:center;gap:12px;font-weight:normal}
.reserve input{margin:0;width:22px;height:22px;accent-color:var(--ink);flex:none}
.sheet button{font:inherit;color:inherit;background:none;border:0;border-bottom:1px solid;cursor:pointer;padding:6px 0}
.sheet button:hover{color:var(--red)}
.sheet :focus-visible{outline:3px solid var(--red);outline-offset:3px}
.sheet [role=alert]{color:var(--red);border-top:2px solid;padding:16px 0;font-weight:bold}
.totals{background:var(--ink);color:var(--paper);display:grid;grid-template-columns:1fr 1fr;padding:24px 0}
.totals div{padding:0 12px;text-align:center}
.totals div+div{border-left:1px solid #8da49a}
.totals strong{display:block;font:normal clamp(42px,6vw,76px)/1 Georgia,serif;margin-bottom:8px}
.note h2{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;font:normal clamp(23px,3vw,32px) Georgia,serif;margin:24px 0 8px}
.note b,.note mark{color:var(--red)}
.note mark{font:bold 22px Arial;background:#f8dfc7;padding:4px 8px;white-space:nowrap}
.note p{margin:0}
.row{display:flex;justify-content:space-between;align-items:baseline;gap:0 8px;flex-wrap:wrap;font-size:15px;margin:20px 0 4px}
.row strong{font-size:19px}
.rail{height:44px;border-bottom:2px dashed var(--red)}
.rail svg{display:block;height:44px;background:#ece9dc;border-bottom:3px solid var(--ink)}
.key{display:flex;flex-wrap:wrap;gap:8px 20px;font-size:14px;margin-top:16px}
.key span:before{content:'';display:inline-block;width:12px;height:12px;background:var(--ink);margin-right:6px}
.key span:nth-child(2):before{background:#eeb355}
.key span:nth-child(3):before{background:repeating-linear-gradient(45deg,#d4dbce 0 3px,#6f8579 3px 4px)}
@media(max-width:820px){
.desk{grid-template-columns:1fr;gap:24px;padding-top:24px}
.sheet header svg{width:80px}
.inputs{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.sheet label{margin:0}
.sheet button{justify-self:end;align-self:center}
}
@media(max-width:540px){
.sheet header svg{display:none}
.inputs{grid-template-columns:1fr auto;gap:12px}
.inputs label:has(.measure){grid-column:1/-1}
.totals{font-size:14px;padding:16px 0}
.row{font-size:14px}
}
`

export default function Studio() {
  const [length,setLength] = useState('237')
  const [width,setWidth] = useState('32')
  const [reserve,setReserve] = useState(false)
  const x = Number(length), y = Number(width)
  const badX = !Number.isInteger(x) || x < 40 || x > 600
  const badY = !Number.isInteger(y) || y < 5 || y > 120
  const unit = reserve ? 9 : 10
  const count = Math.floor(x * unit / y)
  const target = (count + 1) * y
  const next = Math.ceil(target / unit)

  function scale(cm:number, id:string) {
    const n = Math.floor(cm * unit / y)
    const books = n * y
    const total = cm * 10
    return <>
      <div className="row">
        <strong>{cm === x ? 'Τώρα' : cm > 600 ? 'Εκτός ορίου' : 'Ελάχιστο'} · {cm} cm</strong>
        <span>{n} βιβλία · υπόλοιπο {cm * unit - books} mm</span>
      </div>
      <div className="rail" aria-hidden="true">
        <svg width={100 * cm / next + '%'} viewBox={`0 0 ${total} 40`} preserveAspectRatio="none">
          <defs>
            <pattern id={id} width={y * 3} height="40" patternUnits="userSpaceOnUse">
              {[36,40,32].map((h,i) => <g key={h} transform={`translate(${i * y},${40-h})`}>
                <rect width={y * (n > 180 ? 1 : .92)} height={h} fill={i === 1 ? '#347068' : '#143e3c'}/>
                <rect x={y * .12} y="6" width={y * .68} height="2" fill="#dfc18d"/>
              </g>)}
            </pattern>
            <pattern id={id+'h'} width={next / 8} height="8" patternUnits="userSpaceOnUse">
              <path d={`M0 8L${next / 8} 0`} stroke="#6f8579" strokeWidth="2"/>
            </pattern>
          </defs>
          <rect width={books} height="40" fill={`url(#${id})`}/>
          <rect x={books} width={cm * unit - books} height="40" fill="#eeb355"/>
          {reserve && <rect x={cm * unit} width={cm} height="40" fill={`url(#${id}h)`}/>}
        </svg>
      </div>
    </>
  }

  return <main className="sheet" lang="el">
    <style>{css}</style>
    <article>
      <header>
        <div><small>ΒΙΒΛΙΟΔΕΤΕΙΟ</small><h1>Πόσα βιβλία χωρούν στο ράφι;</h1></div>
        <svg aria-hidden="true" viewBox="0 0 128 80" fill="currentColor">
          <path d="M1 74h126v4H1zM8 16h18v55H8zM29 4h12v67H29zM44 11h20v60H44z"/>
          <path fill="#ad3923" d="M67 11l17-5 19 60-17 5zM106 27h14v44h-14z"/>
          <path stroke="#fbf8ee" strokeWidth="3" d="M11 24h12m-12 5h12m9 31h6m10-38h12M74 21l10-3m-7 9 10-3m22 37h8"/>
        </svg>
      </header>
      <div className="desk">
        <div className="inputs">
          <label><em>40–600</em>Μήκος ραφιού
            <span className="measure"><input type="number" data-testid="x" required min={40} max={600} step={1} value={length} aria-invalid={badX} onChange={e=>setLength(e.target.value)}/> cm</span>
          </label>
          <label><em>5–120</em>Πάχος βιβλίου
            <span className="measure"><input type="number" data-testid="y" required min={5} max={120} step={1} value={width} aria-invalid={badY} onChange={e=>setWidth(e.target.value)}/> mm</span>
          </label>
          <label className="reserve"><input type="checkbox" data-testid="z" checked={reserve} onChange={e=>setReserve(e.target.checked)}/>Κράτησε 10% για αργότερα</label>
          <button data-testid="reset" onClick={()=>{setLength('237');setWidth('32');setReserve(false)}}>↺ Επαναφορά</button>
        </div>
        <div aria-live="polite">
          {badX || badY ? <div role="alert" data-testid="error">
            {badX && 'Δώσε ακέραιο μήκος από 40 έως 600 cm. '}
            {badY && 'Δώσε ακέραιο πάχος από 5 έως 120 mm.'}
          </div> : <>
            <div className="totals">
              <div><strong data-testid="main">{count}</strong>Βιβλία που χωρούν</div>
              <div><strong data-testid="secondary">{x * unit % y}</strong>Ελεύθερα mm{reserve && ' εκτός εφεδρείας'}</div>
            </div>
            <section className="note" data-testid="extra">
              <h2>{next > 600 ? 'Δεν χωρά άλλο βιβλίο εντός ορίου' : 'Για ένα ακόμη βιβλίο'} <mark>+{next - x} cm</mark></h2>
              <p>Για {count+1} βιβλία χρειάζονται {target} ωφέλιμα mm. Το ελάχιστο μήκος είναι <b>{next} cm</b>
                {reserve && ' με εφεδρεία 10%'}. Στα {next-1} cm λείπουν {target-(next-1)*unit} mm.
                {next > 600 && <b> Το μήκος ξεπερνά το όριο των 600 cm. Εντός ορίων χωρούν έως {count} βιβλία.</b>}
              </p>
              {scale(x,'now')}
              {scale(next,'more')}
              <div className="key"><span>Βιβλία</span><span>Υπόλοιπο</span>{reserve && <span>Εφεδρεία 10%</span>}</div>
            </section>
          </>}
        </div>
      </div>
    </article>
  </main>
}
