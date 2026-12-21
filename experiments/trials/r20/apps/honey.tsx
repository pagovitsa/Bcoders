'use client'
import { useState } from 'react'

function Voices({size}:{size:number}) {
  return <span className="voices" aria-hidden="true">
    {Array.from({length:size}, (_,i) =>
      <svg key={i} viewBox="0 0 16 24" fill="currentColor">
        <circle cx="8" cy="5" r="4"/>
        <path d="M1 22V10l7 3 7-3v12l-7 2Z"/>
        <path d="M8 14v8" stroke="#fff"/>
      </svg>)}
  </span>
}

function groups(n:number) {
  return n === 1 ? '1 ομάδα' : n + ' ομάδες'
}

function SetSize({count,size}:{count:number,size:number}) {
  return <div className="set">
    <b>{count} × </b>
    <div><Voices size={size}/>{size} {size===1 ? 'χορωδός' : 'χορωδοί'}</div>
  </div>
}

function Row({total,limit,n,proposal}:{total:number,limit:number,n:number,proposal?:boolean}) {
  const big = total % n
  const small = Math.floor(total/n)
  return <div className="row">
    <b>{proposal ? 'Πρόταση' : 'Τώρα'} · όριο {limit} · {groups(n)}</b>
    <div className="parts">
      {big > 0 && <><SetSize count={big} size={small+1}/><span>+</span></>}
      <SetSize count={n-big} size={small}/>
    </div>
  </div>
}

export default function Studio() {
  const [x,setX] = useState('37')
  const [y,setY] = useState('8')
  const [z,setZ] = useState(false)
  const total = Number(x)
  const limit = Number(y)
  const badX = !Number.isInteger(total) || total < 3 || total > 240
  const badY = !Number.isInteger(limit) || limit < 2 || limit > 24
  const teacher = Number(z)
  const seats = limit-teacher
  const n = Math.ceil(total/seats)
  const big = total % n
  const needed = n > 1 ? Math.ceil(total/(n-1)) + teacher : Infinity
  const next = Math.ceil(total/(needed-teacher))

  return <main lang="el">
    <style>{styles}</style>
    <header>
      <Voices size={3}/>
      <h1>Ομάδες χορωδίας</h1>
      <svg aria-hidden="true" viewBox="0 0 240 60" width="240">
        <path stroke="currentColor" opacity=".45" d="M0 10h240M0 20h240M0 30h240M0 40h240M0 50h240"/>
        <path fill="currentColor" d="M32 40V7l42 -6v29h-2V8L34 14v26ZM143 15v31l38 6V25h-2v20l-34-5V15Z"/>
        {[ [26,40],[66,30],[151,15],[187,25] ].map(([a,b])=>
          <ellipse key={a} cx={a} cy={b} rx="8" ry="5" transform={`rotate(-20 ${a} ${b})`} fill="currentColor"/>)}
      </svg>
    </header>
    <div className="layout">
      <section>
        <h2>Στοιχεία πρόβας</h2>
        <label>Χορωδοί <small>3–240</small>
          <input data-testid="x" type="number" required min="3" max="240" step="1"
            aria-invalid={badX} value={x} onChange={e=>setX(e.target.value)}/>
        </label>
        <label>Όριο ατόμων ανά ομάδα <small>2–24</small>
          <input data-testid="y" type="number" required min="2" max="24" step="1"
            aria-invalid={badY} value={y} onChange={e=>setY(e.target.value)}/>
        </label>
        <label className="check"><input data-testid="z" type="checkbox" checked={z} onChange={e=>setZ(e.target.checked)}/>
          Κράτησε μία θέση για δάσκαλο σε κάθε ομάδα
        </label>
        <button data-testid="reset" onClick={()=>{setX('37');setY('8');setZ(false)}}>↺ Επαναφορά</button>
      </section>
      <div aria-live="polite">
        {badX || badY ? <p data-testid="error" role="alert">
          Δώσε ακέραιο αριθμό {badX && 'χορωδών από 3 έως 240'}{badX && badY && ' και '}
          {badY && 'ατόμων ανά ομάδα από 2 έως 24'}.
        </p> : <>
          <div className="score">
            <div><strong data-testid="main">{n}</strong>Ελάχιστες ομάδες</div>
            <div><strong data-testid="secondary">{big}</strong>Μεγαλύτερες ομάδες</div>
            <p>{big ? 'Οι μεγαλύτερες έχουν έναν χορωδό παραπάνω.' : 'Όλες οι ομάδες έχουν το ίδιο μέγεθος.'}</p>
          </div>
          <article data-testid="extra">
            <h2>Ισορροπημένη κατανομή</h2>
            Ομάδες × χορωδοί ανά ομάδα{z && ' (χωρίς τον δάσκαλο)'}
            <Row total={total} limit={limit} n={n}/>
            {needed <= 24 ? <>
              <Row proposal total={total} limit={needed} n={next}/>
              <p>Αν το επιτρέπει η αίθουσα, αύξησε το όριο από {limit} σε {needed}.
                Για να μείνουν το πολύ {groups(n-1)}, χρειάζονται τουλάχιστον {needed-teacher} θέσεις χορωδών
                {z && ' και μία για τον δάσκαλο'} ανά ομάδα.</p>
              <button onClick={()=>setY(String(needed))}>Δοκίμασε το όριο {needed} →</button>
            </> : <p>{n === 1 ? 'Όλοι χωρούν ήδη σε μία ομάδα. Μικρότερος αριθμός ομάδων δεν γίνεται.' :
              `Για να μείνουν ${groups(n-1)} θα χρειαζόταν όριο τουλάχιστον ${needed} ατόμων ανά ομάδα. Το ανώτατο όριο είναι 24.`}</p>}
          </article>
        </>}
      </div>
    </div>
  </main>
}

const styles = `
body{background:#f8f6ef;color:#143938;font:16px/1.45 Arial,sans-serif}
main{max-width:1072px;margin:auto;padding:clamp(16px,4vw,48px)}
header,.parts,.set,.check{display:flex;align-items:center}
header{gap:20px;border-bottom:3px double;padding:8px 0 24px;margin-bottom:32px}
header>svg{margin-left:auto;color:#ae3821;max-width:24%}
h1,h2{font:normal clamp(32px,5vw,56px)/1.1 Georgia,serif;letter-spacing:-.03em;margin:0}
h2{font-size:27px;margin-bottom:8px}
.voices{display:flex;flex-wrap:wrap;justify-content:center;max-width:168px;margin:0 auto 4px;color:#143938}
.voices svg{width:14px}
header .voices{margin:0;color:#ae3821;flex-shrink:0}
header .voices svg{width:24px}
header .voices svg:nth-child(2){transform:translateY(-8px)}
.layout{display:grid;grid-template-columns:31% 1fr;gap:6%}
section{padding-top:12px}
label{display:block;font-weight:bold;margin:24px 0 12px}
small{font-size:14px;font-weight:400;color:#526360;white-space:nowrap;margin-left:4px}
input[type=number]{display:block;width:100%;margin-top:8px;background:white;border:1px solid #7e9088;border-radius:4px;color:inherit;padding:12px;font:bold 22px Arial}
.check{gap:12px;font-weight:400;cursor:pointer}
input[type=checkbox]{flex-shrink:0;width:22px;height:22px;accent-color:#143938;margin:0}
button{font:inherit;font-weight:bold;border:0;border-radius:4px;color:white;background:#ad361f;cursor:pointer;padding:12px 20px}
section button{padding-left:0;background:transparent;color:#993019}
button:hover{text-decoration:underline}
:focus-visible{outline:3px solid #185abb;outline-offset:3px}
.score{display:grid;grid-template-columns:1fr 1fr;background:#143938;color:white;text-align:center;padding:24px 12px 16px;border-radius:6px}
.score div+div{border-left:1px solid #668580}
strong{display:block;font:normal 64px/1 Georgia,serif;color:#ffdd88;margin-bottom:8px}
.score p{grid-column:1/-1;color:#dfede6;margin:16px 0 0;font-size:15px}
article{margin-top:28px}
.row{padding:12px 0;border-bottom:1px solid #c6cfc6}
.row:first-of-type{margin-top:12px;border-top:1px solid #c6cfc6}
.parts{gap:16px;text-align:center;margin-top:12px}
.set{gap:8px}
.set b{white-space:nowrap;font-size:20px}
.row+.row,.row+.row .voices{color:#a6351f}
[role=alert]{padding:16px;background:#ffe5de;color:#842619}
input[aria-invalid=true]{border:2px solid #ad361f}
@media(max-width:740px){
header{gap:12px;padding-bottom:16px;margin-bottom:20px}
header>svg{display:none}
header .voices svg{width:17px}
.layout{display:block}
section{padding:0 0 16px}
label{margin-top:12px}
.score{padding:16px 8px}
strong{font-size:48px}
}
@media(max-width:460px){
.parts{display:grid;gap:4px}
.set b,.parts span{width:64px;text-align:right}
.score div{padding:0 4px;font-size:15px}
}
`
