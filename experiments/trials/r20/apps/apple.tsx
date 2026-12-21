'use client'
import { useRef, useState } from 'react'

const css = `
body{background:#f8f6ee}
main{--ink:#143d39;--red:#a3351e;--rule:#bcc5b8;color:var(--ink);font:16px/1.45 Arial,sans-serif;font-variant-numeric:tabular-nums;width:min(1016px,91%);margin:auto;padding:20px 0 40px}
header,.top,.check,.key,.note,button{display:flex;align-items:center;gap:12px}
header{border-bottom:2px solid;justify-content:space-between;padding-bottom:12px}
.top{font-size:13px;font-weight:bold;letter-spacing:2px}
button{font:inherit;font-weight:bold;background:none;border:0;color:inherit;cursor:pointer;padding:10px 0}
button:hover{text-decoration:underline}
:focus-visible{outline:3px solid #087ab1;outline-offset:3px}
h1{font:normal clamp(34px,5vw,57px)/1.07 Georgia,serif;letter-spacing:-.03em;margin:28px 0}
.controls{display:grid;grid-template-columns:1fr 1fr 1.25fr;align-items:end;gap:24px;padding-bottom:28px;border-bottom:1px solid}
label{font-weight:bold;cursor:pointer}
.measure{display:flex;align-items:center;border:1px solid #7d9186;border-radius:4px;padding-right:12px;background:#fff;margin-top:8px;font-weight:normal}
input[type=number]{background:transparent;font: bold 23px Arial;color:inherit;border:0;width:100%;min-width:0;padding:12px}
.measure:focus-within{outline:3px solid #087ab1}
input[type=number]:focus{outline:none}
.measure:has([aria-invalid=true]){border-color:var(--red)}
.check{min-height:53px}
.check input{width:24px;height:24px;flex:none;margin:0;accent-color:var(--ink);cursor:pointer}
.row{display:grid;grid-template-columns:130px 1fr 118px 135px;align-items:center;gap:12px;border-bottom:1px solid var(--rule);padding:20px 0}
.row>div:first-child{font-size:14px;font-weight:bold}
.row b{display:block;font-size:26px}
.row small{font-size:15px;display:block;font-weight:normal}
.number{text-align:right;font-size:36px;font-weight:bold;line-height:1.2}
.count{font-size:44px}
.alt{color:var(--red)}
.shelf{display:flex;height:70px;align-items:end;border-bottom:4px solid var(--ink)}
.shelf i{height:92%;background:#28665e;box-shadow:inset -1px 0 #f8f6ee88;border-radius:1px 1px 0 0}
.shelf i:nth-child(3n){height:100%;background:#163c39}
.shelf i:nth-child(5n+1){height:82%;background:#bf4b2d}
.shelf i:nth-child(7n){height:96%;background:#507578}
.shelf i:after{content:'';display:block;height:56%;margin-top:10px;border-block:2px solid #fff4d29c}
.gap{background:#ebac43;height:100%}
.reserve{background:repeating-linear-gradient(130deg,#ced6cb 0 2px,transparent 2px 6px);height:100%}
.key{font-size:14px;flex-wrap:wrap;gap:8px 20px;margin:12px 0 24px}
.key span{display:flex;align-items:center;gap:6px}
.key i{width:14px;height:14px;border:1px solid #7e8777}
.note{background:#e5ebe1;justify-content:space-between;padding:20px 24px;border-left:4px solid var(--ink)}
.note b{font-size:21px}
p{margin:4px 0 0}
.note button{background:var(--ink);color:white;flex:none;padding:14px 20px;border-radius:4px;justify-content:center}
[role=alert]{color:var(--red);font-weight:bold;margin:24px 0}
@media(max-width:800px){
.controls{grid-template-columns:1fr 1fr;gap:16px;padding-bottom:14px}
.check{grid-column:1/-1;min-height:36px}
.row{grid-template-columns:1fr 1fr 1.2fr}
.shelf{grid-area:2/1/3/-1;height:52px}
.note{align-items:stretch;flex-direction:column}
}
@media(max-width:510px){
main{padding-top:10px}
.top{font-size:11px;gap:5px;letter-spacing:1px}
header button,label,.row small{font-size:14px}
h1{margin:20px 0}
.controls{gap:10px}
input[type=number]{padding:10px 6px;font-size:20px}
.measure{padding-right:6px}
.row{padding:14px 0;gap:8px}
.row b,.number{font-size:21px}
.count{font-size:30px}
.key{margin-bottom:16px}
.note{padding:16px}
}
`

export default function Studio() {
  const lengthInput = useRef<HTMLInputElement>(null)
  const [x,setX] = useState('237')
  const [y,setY] = useState('32')
  const [z,setZ] = useState(false)
  const length = Number(x), thickness = Number(y)
  const badX = !Number.isInteger(length) || length < 40 || length > 600
  const badY = !Number.isInteger(thickness) || thickness < 5 || thickness > 120
  const rate = z ? 9 : 10
  const books = Math.floor(length*rate/thickness)
  const missing = (books+1)*thickness - length*rate
  const next = length + Math.ceil(missing/rate)
  const possible = next <= 600
  const scale = possible ? next : length
  const gain = Math.floor(next*rate/thickness) - books
  const group = scale*rate/thickness > 100 ? 10 : 1

  function applyLength() {
    setX(String(next))
    if (books + gain === Math.floor(600*rate/thickness)) {
      requestAnimationFrame(() => lengthInput.current?.focus())
    }
  }

  function row(cm:number, alt=false) {
    const n = Math.floor(cm*rate/thickness)
    const rest = cm*rate%thickness
    return <div className={alt ? 'row alt' : 'row'} aria-live={alt ? undefined : 'polite'} aria-atomic="true">
      <div>{alt ? 'Πρόταση' : 'Τώρα'}<b>{cm} cm</b></div>
      <div className="shelf" aria-hidden="true" style={{width:100*cm/scale+'%'}}>
        {Array.from({length:Math.ceil(n/group)},(_,i)=>
          <i key={i} style={{flex:Math.min(group,n-i*group)*thickness}}/>)}
        <span className="gap" style={{flex:rest}}/>
        {z && <span className="reserve" style={{flex:cm}}/>}
      </div>
      <div className="number count"><small>Βιβλία</small><span data-testid={alt ? 'nextCount':'main'}>{n}</span></div>
      <div className="number"><small>Υπόλοιπο</small><span data-testid={alt ? 'nextRest':'secondary'}>{rest}</span> mm</div>
    </div>
  }

  return <main lang="el">
    <style>{css}</style>
    <header>
      <div className="top">
        <svg width="35" height="32" viewBox="0 0 35 32" aria-hidden="true">
          <path fill="currentColor" d="M1 3h7v27H1zM10 8h6v22h-6zM0 31h35v1H0z"/>
          <path fill="#b34123" d="M17 3l8-2 8 27-8 2z"/>
          <path stroke="#fff" d="M2 7h5M2 25h5M11 25h4M25 25l6-2"/>
        </svg>ΒΙΒΛΙΟΔΕΤΕΙΟ
      </div>
      <button data-testid="reset" onClick={()=>{setX('237');setY('32');setZ(false)}}>↺ Επαναφορά</button>
    </header>
    <h1>Χωρητικότητα ραφιού</h1>
    <div className="controls">
      <label>Μήκος ραφιού<span className="measure">
        <input ref={lengthInput} data-testid="x" required type="number" step="1" min="40" max="600" value={x} aria-invalid={badX} onChange={e=>setX(e.target.value)}/>cm
      </span></label>
      <label>Πάχος βιβλίου<span className="measure">
        <input data-testid="y" required type="number" step="1" min="5" max="120" value={y} aria-invalid={badY} onChange={e=>setY(e.target.value)}/>mm
      </span></label>
      <label className="check"><input data-testid="z" type="checkbox" checked={z} onChange={e=>setZ(e.target.checked)}/>Κρατώ 10% για αργότερα</label>
    </div>
    {badX || badY ? <div data-testid="error" role="alert">
      {badX && 'Δώσε ακέραιο μήκος από 40 έως 600 cm. '}{badY && 'Δώσε ακέραιο πάχος από 5 έως 120 mm.'}
    </div> : <section>
      {row(length)}
      <div data-testid="extra">
        {possible && row(next,true)}
        <div className="key">
          <span>{group===1 ? 'Μία ράχη ανά βιβλίο' : 'Ομάδες των 10 και τυχόν υπόλοιπα βιβλία'}</span>
          <span><i className="gap"/>Αδιάθετο ωφέλιμο μήκος</span>
          {z && <span><i className="reserve"/>Εφεδρεία 10%</span>}
        </div>
        <div className="note">
          <div>
            <b>{possible ? `+${next-length} cm για ${gain===1?'1 ακόμη βιβλίο':gain+' ακόμη βιβλία'}` : 'Όριο μήκους 600 cm'}</b>
            <p>Για το επόμενο βιβλίο {missing===1?'λείπει':'λείπουν'} {missing} mm.
              {possible ? ` Κάθε επιπλέον cm δίνει ${rate} ωφέλιμα mm.` : ` Θα χρειαζόταν ράφι τουλάχιστον ${next} cm.`}</p>
          </div>
          {possible && <button data-testid="apply" onClick={applyLength}>Εφαρμογή στα {next} cm →</button>}
        </div>
      </div>
    </section>}
  </main>
}
