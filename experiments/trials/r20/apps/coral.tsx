'use client'

import { useState } from 'react'

const css = `
body{background:#faf6ec;color:#232543;font:16px/1.45 Arial,sans-serif}
main{width:min(1080px,91%);margin:auto;padding:clamp(24px,6vh,80px) 0}
header,section,form h2,.range,.results,.row,.pair,button{display:flex;align-items:center}
header{justify-content:space-between;margin-bottom:38px;gap:14px}
header svg{width:32%;color:#df4e34}
h1,h2,p{margin:0}
h1{font:normal clamp(35px,5vw,62px)/1.1 Georgia,serif;letter-spacing:-.04em}
header p{font-weight:bold;font-size:13px;letter-spacing:.15em;color:#a93220;margin-bottom:10px}
section{align-items:flex-start;gap:6%}
form{flex:0 0 31%;padding-top:12px}
form h2{justify-content:space-between;margin-bottom:25px;font-size:21px}
button{cursor:pointer;gap:6px;border:0;background:none;color:#a93220;font:bold 14px Arial;padding:9px 0}
button:hover{text-decoration:underline}
.range{justify-content:space-between;gap:8px;font-weight:bold}
small{font-size:14px;font-weight:400;color:#5f6073;white-space:nowrap}
input[type=number]{display:block;width:100%;margin:8px 0 23px;border:1px solid #999aaa;background:#fffefa;color:inherit;padding:12px 16px;font:bold 24px Arial;border-radius:10px}
input[aria-invalid=true]{border:2px solid #b52e1a}
:focus-visible{outline:3px solid #c34122;outline-offset:4px}
.teacher{display:flex;gap:12px;cursor:pointer;padding:22px 0 16px;border-top:1px solid #cbc9c3}
.teacher input{accent-color:#272c56;width:22px;height:22px;flex:none;margin:1px 0}
.teacher small{display:block;white-space:normal;margin-top:3px}
article,[role=alert]{flex:1;min-width:0;background:#222644;color:#fffbef;border-radius:22px;padding:clamp(18px,3vw,38px)}
[role=alert]{background:#ffe5d9;color:#902c19}
.results{align-items:stretch;margin-bottom:24px}
.results div{width:50%;padding-right:8px}
.results div+div{padding:0 0 0 6%;border-left:1px solid #555770}
.results strong{display:block;font:normal clamp(52px,6vw,78px)/1 Georgia,serif;margin-bottom:8px}
.results span{color:#d8d9ea}
.row{align-items:flex-start;border-top:1px solid #555770;gap:10px;padding:20px 0}
.row h2{font-size:17px;width:24%}
.row span{display:block;color:#d8d9ea;font-weight:normal;font-size:15px}
.pair{flex:1;gap:12px;align-items:flex-start}
.group{flex:1;min-width:0;text-align:center;font-size:15px}
.people{display:grid;margin:7px auto;gap:2px}
.people svg{width:100%;fill:currentColor}
.plus{display:block;color:#ffb179}
aside{padding:16px 19px;background:#383c5c;border-radius:12px}
aside b{display:block;color:#ffb179;margin-bottom:4px;font-size:18px}
@media(max-width:950px){
section{gap:4%}form{flex-basis:34%}
.row{display:block}.row h2{width:100%;display:flex;justify-content:space-between;margin-bottom:14px}
}
@media(max-width:760px){
main{max-width:550px}header{margin-bottom:20px}header svg{width:25%}
section{display:block}form{padding:0}form h2{margin-bottom:12px}
input[type=number]{padding:9px 12px;margin:6px 0 16px}
.teacher{padding:15px 0}article{margin-top:16px}
}
@media(max-width:430px){
header svg{display:none}.results,.group{font-size:14px}.pair{gap:6px}
.row h2{font-size:16px}.row span{font-size:14px}.row{padding:16px 0}
}
`

function Group({ count, size, add = false }: { count: number; size: number; add?: boolean }) {
  const people = size + Number(add)
  const cols = Math.min(people, 8)
  return <div className="group">
    {count} {count === 1 ? 'ομάδα' : 'ομάδες'} × <b>{people}</b> {people === 1 ? 'χορωδός' : 'χορωδοί'}
    <div className="people" aria-hidden="true"
      style={{ gridTemplateColumns: `repeat(${cols},1fr)`, maxWidth: cols * 19 }}>
      {Array.from({ length: people }, (_, i) =>
        <svg key={i} viewBox="0 0 16 22" className={i === size ? 'plus' : ''}>
          <circle cx="8" cy="5" r="4.3"/>
          <path d="M1 21v-4a7 7 0 0 1 14 0v4z"/>
        </svg>)}
    </div>
    {add && <b className="plus">+1 ανά ομάδα</b>}
  </div>
}

export default function Studio() {
  const [x, setX] = useState(37)
  const [y, setY] = useState(8)
  const [z, setZ] = useState(false)
  const badX = !Number.isInteger(x) || x < 3 || x > 240
  const badY = !Number.isInteger(y) || y < 2 || y > 24
  const capacity = y - Number(z)
  const n = Math.ceil(x / capacity)
  const large = x % n
  const small = n - large
  const size = Math.floor(x / n)
  const over = large > 0 && x + small > 240
  const invites = large && !over ? small : 0

  return <main lang="el">
    <style>{css}</style>
    <header>
      <div><p>ΟΡΓΑΝΩΣΗ ΠΡΟΒΑΣ</p><h1>Χωρισμός χορωδίας</h1></div>
      <svg viewBox="0 0 320 105" fill="none" aria-hidden="true">
        {[0,8,16,24,32].map(d => <path key={d} d={`M0 ${61+d} C122 ${-38+d} 183 ${131+d} 320 ${12+d}`} stroke="#a9a5a1"/>)}
        <g transform="rotate(8 110 50)">
          <path fill="currentColor" d="M78 52V14l49 5v38h-3V29l-43-5v28z"/>
          <ellipse cx="70" cy="53" rx="11" ry="7" fill="currentColor"/>
          <ellipse cx="116" cy="58" rx="11" ry="7" fill="currentColor"/>
        </g>
        <path d="M239 71V20c0 12 23 14 12 34 3-14-6-14-9-18v35z" fill="#222644"/>
        <ellipse cx="231" cy="73" rx="12" ry="8" fill="#222644" transform="rotate(-20 231 73)"/>
      </svg>
    </header>
    <section>
      <form onSubmit={e => e.preventDefault()} onReset={() => {setX(37); setY(8); setZ(false)}}>
        <h2>Σύνθεση<button type="reset" data-testid="reset"><span aria-hidden="true">↺</span> Επαναφορά</button></h2>
        <label><span className="range">Χορωδοί <small>3 – 240</small></span>
          <input data-testid="x" required type="number" step="1" min="3" max="240" defaultValue="37" aria-invalid={badX} onChange={e => setX(e.target.valueAsNumber)}/>
        </label>
        <label><span className="range">Όριο ατόμων ανά ομάδα <small>2 – 24</small></span>
          <input data-testid="y" required type="number" step="1" min="2" max="24" defaultValue="8" aria-invalid={badY} onChange={e => setY(e.target.valueAsNumber)}/>
        </label>
        <label className="teacher">
          <input data-testid="z" type="checkbox" onChange={e => setZ(e.target.checked)}/>
          <span><b>Δάσκαλος σε κάθε ομάδα</b><small>Καταλαμβάνει μία θέση από το όριο.</small></span>
        </label>
        {!badY && <small>Θέσεις χορωδών ανά ομάδα · <b>{capacity}</b></small>}
      </form>
      {badX || badY ? <p data-testid="error" role="alert">
        Συμπλήρωσε ακέραιες τιμές. {badX && 'Χορωδοί από 3 έως 240. '} {badY && 'Όριο ομάδας από 2 έως 24.'}
      </p> : <article aria-live="polite">
        <div className="results">
          <div><strong data-testid="main">{n}</strong><span>Ελάχιστος αριθμός ομάδων</span></div>
          <div><strong data-testid="secondary">{large}</strong><span>Μεγαλύτερες ομάδες</span></div>
        </div>
        {(invites ? [false,true] : [false]).map(plan => <div className="row" key={String(plan)}>
          <h2>{plan ? 'Πρόταση' : 'Τώρα'}<span>{x + (plan ? invites : 0)} χορωδοί</span></h2>
          <div className="pair">
            {large > 0 && <Group count={large} size={size + 1}/>}
            <Group count={small} size={size} add={plan && invites > 0}/>
          </div>
        </div>)}
        <aside data-testid="extra">
          <b>{invites} {invites === 1 ? 'πρόσκληση' : 'προσκλήσεις'} εφεδρικών</b>
          {over ? `Κράτησε την τωρινή κατανομή. Με έναν επιπλέον χορωδό ανά μικρότερη ομάδα θα έφτανες τους ${x + small}, πάνω από το όριο των 240.`
            : invites ? `Πρόσθεσε έναν χορωδό σε κάθε μικρότερη ομάδα. Έτσι προκύπτουν ${n} ομάδες των ${size + 1}, χωρίς νέα ομάδα.`
            : `Η κατανομή είναι ήδη ισόποση, με ${size} σε κάθε ομάδα.`}
        </aside>
      </article>}
    </section>
  </main>
}
