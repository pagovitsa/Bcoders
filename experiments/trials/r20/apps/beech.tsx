'use client'
import { useState } from 'react'

const colors = ['#e98356','#ffce7e','#92c6b7','#f7e4ba','#88acb7','#e98356','#f7e4ba']

function Shelf({width, used, limit, count}: {
  width: number, used: number, limit: number, count: number
}) {
  const books = 100 * used / width
  const end = 100 * limit / width
  return <div aria-hidden="true">
    <div className="shelf">
      <svg width={books+'%'} height="100%" viewBox={`0 0 ${count*10} 100`} preserveAspectRatio="none">
        <defs>
          <pattern id="bindings" width="70" height="100" patternUnits="userSpaceOnUse">
            {colors.map((color,i) => {
              const h = [8,16,16,3,10,6,6][i]
              return <g key={i} transform={`translate(${i*10},${h})`}>
                <rect width="10" height="100" fill={color}/>
                <path d="M0 0V100M0 6H10M0 10H10" stroke="#122d2d" opacity=".65"/>
                {i%2===0 && <rect x="2" y="23" width="6" height="20" fill="#133a39" opacity=".65"/>}
              </g>
            })}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bindings)"/>
      </svg>
      <div className="gap" style={{width:end-books+'%'}}/>
      <div className="reserve" style={{width:100-end+'%'}}/>
    </div>
    <div className="row scale"><span>0</span><span>{width} mm</span></div>
  </div>
}

export default function Studio() {
  const [length,setLength] = useState('237')
  const [depth,setDepth] = useState('32')
  const [reserve,setReserve] = useState(false)
  const x = Number(length), y = Number(depth)
  const badX = !Number.isInteger(x) || x<40 || x>600
  const badY = !Number.isInteger(y) || y<5 || y>120
  const rate = reserve ? 9 : 10
  const limit = x*rate
  const count = Math.floor(limit/y)
  const used = count*y
  const next = Math.ceil((used+y)/rate)

  return <main lang="el">
    <style>{css}</style>
    <article>
      <header className="row">
        <svg width="37" height="36" viewBox="0 0 37 36" aria-hidden="true">
          <path fill="currentColor" d="M0 3H8V33H0ZM10 0H19V33H10Z"/>
          <path fill="#bb4827" d="M20 5L28 3L36 31L28 33Z"/>
          <path stroke="#fff9ec" strokeWidth="2" d="M1 9H7M11 9H18M23 11L29 9"/>
        </svg>
        <strong>ΒΙΒΛΙΟΔΕΤΕΙΟ</strong><hr/>
        <button data-testid="reset" onClick={()=>{setLength('237');setDepth('32');setReserve(false)}}>
          <span aria-hidden="true">↺ </span>Επαναφορά
        </button>
      </header>
      <h1>Πόσα βιβλία χωρούν<span>;</span></h1>
      <div className="layout">
        <section>
          <label>Μήκος ραφιού
            <span className="box">
              <input data-testid="x" type="number" step="1" min="40" max="600" required
                aria-invalid={badX} value={length} onChange={e=>setLength(e.target.value)}/> cm
            </span>
            <small>40–600 cm</small>
          </label>
          <label>Πάχος βιβλίου
            <span className="box">
              <input data-testid="y" type="number" step="1" min="5" max="120" required
                aria-invalid={badY} value={depth} onChange={e=>setDepth(e.target.value)}/> mm
            </span>
            <small>5–120 mm</small>
          </label>
          <label className="check">
            <input data-testid="z" type="checkbox" checked={reserve} onChange={e=>setReserve(e.target.checked)}/>
            Κράτησε 10% για μελλοντικά βιβλία
          </label>
        </section>
        <div aria-live="polite">
          {badX || badY ? <div data-testid="error" role="alert">
            {badX && <p>Δώσε ακέραιο μήκος από 40 έως 600 cm.</p>}
            {badY && <p>Δώσε ακέραιο πάχος από 5 έως 120 mm.</p>}
          </div> : <>
            <div className="plan">
              <div className="results">
                <div>Μέγιστο πλήθος βιβλίων<b data-testid="main">{count}</b></div>
                <div>Ελεύθερο κενό (mm)<b data-testid="secondary">{limit-used}</b></div>
              </div>
              <Shelf width={x*10} used={used} limit={limit} count={count}/>
              <h2>Σημάδια από το αριστερό άκρο</h2>
              <div className="mark"><i/>Τέλος βιβλίων <strong>{used} mm</strong></div>
              {reserve && <div className="mark"><i className="reserve"/>Αρχή εφεδρείας <strong>{limit} mm</strong></div>}
            </div>
            <div data-testid="extra" className="row">
              {next<=600 ? <>
                <div>Για {count+1} βιβλία χρειάζονται {used+y} mm.
                  Κάθε cm δίνει {rate} ωφέλιμα mm{reserve && ' λόγω της εφεδρείας 10%'}.
                  Στα {next-1} cm διαθέτεις {(next-1)*rate} mm, ενώ στα {next} cm φτάνεις τα {next*rate} mm.
                </div>
                <div>Με <strong>{next-x} cm επιπλέον</strong> χωρούν {Math.floor(next*rate/y)} βιβλία.</div>
                <button onClick={()=>setLength(String(next))}>Δοκιμή στα {next} cm →</button>
              </> : <div>Έφτασες το όριο για αυτό το πάχος. Ακόμη και στα 600 cm χωρούν μόνο {count} βιβλία.</div>}
            </div>
          </>}
        </div>
      </div>
    </article>
  </main>
}

const css = `
main{--ink:#143637;--rust:#a4391b;--line:#c6c3b6;color:var(--ink);background:#f8f5eb;min-height:100vh;padding:4vw;font:16px/1.45 Arial,sans-serif}
article{max-width:1060px;margin:auto}
.row,.mark,.check,.box,.shelf{display:flex;align-items:center;gap:12px}
.row{justify-content:space-between}
header strong{letter-spacing:.14em;font-size:13px}
hr{flex:1;border:0;border-top:1px solid var(--line);margin:0 12px}
button{font:600 15px Arial;color:var(--ink);background:none;cursor:pointer;min-height:44px;padding:0;border:0}
button:hover{text-decoration:underline}
button span{font-size:21px;vertical-align:middle}
:focus-visible{outline:3px solid #197bb9;outline-offset:3px}
h1,b{font:normal clamp(32px,5.6vw,72px)/1.1 Georgia,serif;letter-spacing:-.04em}
h1{margin:.65em 0}
h1 span{color:var(--rust)}
.layout{display:grid;grid-template-columns:28% 1fr;gap:6%}
section{display:grid;align-content:start;gap:24px;padding-top:12px}
label{font-weight:bold;cursor:pointer}
.box{border:1px solid #7d8981;background:#fffefa;padding:0 16px 0 0;margin:8px 0 4px;font-weight:400;border-radius:4px}
input[type=number]{background:none;width:100%;min-width:0;padding:12px;border:0;color:inherit;font:bold 24px Arial}
small{font-weight:400;color:#505f58}
.check{border-top:1px solid var(--line);padding-top:20px;align-items:flex-start}
.check input{width:21px;height:21px;margin:1px 0;flex:none;accent-color:var(--ink)}
.plan{background:var(--ink);color:#fff7e6;padding:clamp(16px,3vw,36px);border-radius:6px}
.results{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.results div{display:flex;flex-direction:column;justify-content:space-between}
b{display:block;font-size:clamp(44px,6vw,80px)}
.results div:first-child b{color:#ffce7e}
.shelf{height:clamp(74px,10vw,128px);gap:0;align-items:stretch;border-bottom:3px solid;margin-top:24px}
.gap{background:#fffae8}
.reserve{background:repeating-linear-gradient(135deg,#abd8ca 0 2px,transparent 2px 6px)}
.scale{padding-top:4px;font-size:14px}
h2{font-size:16px;margin:20px 0 8px}
.mark{font-size:15px;margin-top:4px;gap:8px}
.mark strong{margin-left:auto}
i{width:14px;height:14px;background:#e98356}
[data-testid=extra]{flex-wrap:wrap;margin-top:20px}
[data-testid=extra] button{background:var(--rust);color:white;padding:12px 16px;border-radius:4px}
[role=alert]{color:var(--rust);border-top:2px solid;padding:8px 0}
@media(max-width:750px){
.layout{display:block}
section{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:20px;padding:0}
.check{grid-column:1/-1;padding-top:12px}
hr{margin:0;border:0}
header strong{letter-spacing:.06em;font-size:12px}
header{gap:4px!important}
main{font-size:15px}
.box{padding-right:8px;gap:2px}
input[type=number]{padding:8px;font-size:22px}
[data-testid=extra] button{width:100%}
}`
