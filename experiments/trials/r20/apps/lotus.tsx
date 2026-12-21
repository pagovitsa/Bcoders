'use client'
import { useState } from 'react'

export default function Studio() {
  const [x, setX] = useState('37')
  const [y, setY] = useState('8')
  const [z, setZ] = useState(false)
  const count = Number(x), limit = Number(y)
  const badX = !Number.isInteger(count) || count < 3 || count > 240
  const badY = !Number.isInteger(limit) || limit < 2 || limit > 24
  const seats = limit - Number(z)
  const groups = badX || badY ? 1 : Math.ceil(count / seats)
  const size = Math.floor(count / groups), larger = count % groups

  function field(first: boolean) {
    const min = first ? 3 : 2, max = first ? 240 : 24
    const value = first ? x : y, update = first ? setX : setY
    const title = first ? 'Παρόντες χορωδοί' : 'Όριο ατόμων ανά ομάδα'
    const id = first ? 'x' : 'y'
    function step(delta: number) {
      update(String(Math.max(min, Math.min(max, Math.round(Number(value)) + delta))))
    }
    return <div className="field">
      <label htmlFor={id}>{title} <small>{min}–{max}</small></label>
      <div className="step">
        <button aria-label={'Μείωση · ' + title} onClick={() => step(-1)}>−</button>
        <input type="number" id={id} data-testid={id} required min={min} max={max} step="1"
          value={value} aria-invalid={first ? badX : badY} onChange={e => update(e.target.value)} />
        <button aria-label={'Αύξηση · ' + title} onClick={() => step(1)}>+</button>
      </div>
    </div>
  }

  return <main lang="el">
    <style>{`
      main{background:#f8f5ed;color:#153e40;min-height:100vh;padding:32px max(5%,(100% - 1120px)/2);font:16px/1.5 Arial,sans-serif}
      header,.bar,label,.stats,header div{display:flex;align-items:center;justify-content:space-between}
      header{margin-bottom:26px}
      header div{display:block}
      h1,h2,p,ol{margin:0}
      h1{font:700 clamp(34px,4.7vw,62px)/1.15 Georgia,serif;letter-spacing:-.04em}
      p,small{color:#4d6260}
      p{margin-top:8px}
      header svg{width:26%;flex:none}
      h2{font-size:21px;letter-spacing:-.03em}
      article{display:grid;grid-template-columns:32% 1fr;gap:30px;align-items:start}
      aside,li{border:1px solid #dcded3;background:#fffefa;border-radius:16px}
      aside{padding:24px}
      button,input{color:inherit;background:transparent;font:inherit;border:0}
      input:focus-visible,button:focus-visible{outline:3px solid #c24a22;outline-offset:2px}
      button,input[type=checkbox]{cursor:pointer}
      button{border-radius:8px;font-size:14px;min-height:40px}
      button:hover{background:#e2eee8}
      button:active{background:#d2dfd8}
      .bar button{color:#21635c}
      label{font-size:15px;font-weight:bold}
      small{font-weight:400;font-size:14px}
      .field{margin:22px 0}
      .step{margin-top:6px;border:1px solid #aebfb7;border-radius:11px;padding:4px;display:flex}
      .step button{background:#ecf2ee;min-width:42px;font-size:24px}
      .step button:hover{background:#c9e2d9}
      input[type=number]{appearance:textfield;min-width:0;width:100%;text-align:center;font-size:23px;font-weight:bold}
      input::-webkit-inner-spin-button,input::-webkit-outer-spin-button{appearance:none}
      .step:has([aria-invalid=true]){border-color:#b43818}
      .check{border-top:1px solid #ddd;padding-top:22px;gap:12px;align-items:start;justify-content:start;cursor:pointer}
      .check input{width:21px;height:21px;accent-color:#136760;flex:none;margin:1px 0}
      .check small{display:block;margin-top:3px}
      .stats{padding:24px 0;border-radius:16px;background:#133e40;color:#fff;text-align:center;margin-bottom:26px}
      .stats div{width:50%;padding:0 6px}
      .stats div+div{border-left:1px solid #537373}
      .stats b{font-size:54px;line-height:1.15;display:block;color:#ffca91}
      ol{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(120px,100%),1fr));gap:10px;margin:18px 0}
      li{text-align:center;padding:15px 2px;font-size:14px;border-radius:12px}
      li b{font-size:25px;display:block;margin:4px 0 10px;letter-spacing:-.03em}
      li svg{display:block;margin:0 auto 8px}
      li.big{background:#ffead6;border-color:#efc9ab;color:#833419}
      [role=alert]{padding:22px;border-radius:12px;background:#ffe5d9;color:#902c17}
      @media(max-width:1020px){article{grid-template-columns:310px 1fr;gap:20px}aside{padding:18px}}
      @media(max-width:760px){article{display:block}main{padding:18px 4%}header{margin-bottom:16px}header svg{display:none}aside{margin-bottom:16px}.field{margin:12px 0}.check{padding-top:14px}.stats{font-size:14px;padding:14px 0;margin-bottom:18px;align-items:start}.stats b{font-size:38px}h2{font-size:19px}}
    `}</style>
    <header>
      <div><h1>Ομάδες χορωδίας</h1>
        <p>Οι λιγότερες δυνατές ομάδες, με διαφορά το πολύ ενός χορωδού.</p>
      </div>
      <svg viewBox="0 0 300 144" aria-hidden="true">
        <path d="M5 61Q60 30 146 55T295 39M5 72Q60 41 146 66T295 50M5 83Q60 52 146 77T295 61" fill="none" stroke="#dac6ac" strokeWidth="2"/>
        <path fill="#bc4b24" d="M47 11v27a10 7 -20 1 1-3-6V14l25-9v25a10 7 -20 1 1-3-6V13zM251 11v29a10 7 -20 1 1-3-6V8q29 8 15 21 5-10-12-13"/>
        {['#d56b3d','#134b49','#dfa337'].map((coat,i)=>
          <g key={coat} transform={`translate(${76+i*74} ${i===1?10:34}) rotate(${(1-i)*7})`}>
            <path d="M-39 99Q-37 47 0 47T39 99Z" fill={coat}/>
            <circle cy="28" r="25" fill={['#edb68d','#bd734b','#f4be8b'][i]}/>
            <path fill="#143a39" d={i===1?'M-24 31Q-42 9-21 7Q-19-9 0 1Q18-8 22 7Q40 15 23 30L15 15Q4 26-15 16Z':'M-24 41Q-39-5 5 1Q23 1 27 24L9 14Q4 25-18 25L-19 42Z'}/>
            <path d="M-13 30q4-5 8 0m10 0q4-5 8 0" fill="none" stroke="#183735" strokeWidth="2"/>
            <ellipse cy="41" rx="4" ry="6" fill="#532919"/>
            <path d="M0 75l-29-10 4 33 25 9 25-9 4-33zM0 75v32" fill="#fffaf0" stroke="#153e40" strokeWidth="3" strokeLinejoin="round"/>
          </g>)}
      </svg>
    </header>
    <article>
      <aside>
        <div className="bar"><h2>Η πρόβα</h2>
          <button data-testid="reset" onClick={()=>{setX('37');setY('8');setZ(false)}}>↺ Επαναφορά</button>
        </div>
        {field(true)}{field(false)}
        <label className="check"><input data-testid="z" type="checkbox" checked={z} onChange={e=>setZ(e.target.checked)}/>
          <span>Δάσκαλος σε κάθε ομάδα<small>Κρατά μία θέση από το όριο.</small></span>
        </label>
      </aside>
      {badX || badY ? <div role="alert" data-testid="error">
        Δώσε ακέραιες τιμές. {badX && 'Χορωδοί από 3 έως 240. '}{badY && 'Όριο ομάδας από 2 έως 24.'}
      </div> : <section>
        <div className="stats" aria-live="polite">
          <div><b data-testid="main">{groups}</b>Σύνολο ομάδων</div>
          <div><b data-testid="secondary">{larger}</b>Ομάδες με έναν επιπλέον χορωδό</div>
        </div>
        <div data-testid="extra">
          <h2>Σειρά εκφώνησης</h2>
          <p>Αρίθμησε μόνο τους παρόντες από το 1 έως το {count}. {larger
            ? 'Μοίρασε όσους περισσεύουν έναν ανά ομάδα, ξεκινώντας από την πρώτη, για ομοιόμορφη κατανομή.'
            : 'Χώρισέ τους ισόποσα, αφού ο αριθμός τους διαιρείται ακριβώς.'}</p>
          <ol>{Array.from({length:groups},(_,i)=>{
            const start = 1 + i * size + Math.min(i, larger)
            const n = size + Number(i < larger)
            return <li key={i} className={i < larger ? 'big' : ''}>
              Ομάδα {i+1}
              <b>{n===1 ? start : start+'–'+(start+n-1)}</b>
              <svg width={12*Math.min(seats,8)} height={15*Math.ceil(seats/8)} aria-hidden="true">
                {Array.from({length:seats},(_,j)=>
                  <path key={j} transform={`translate(${12*(j%8)} ${15*Math.floor(j/8)})`} fill="currentColor"
                    opacity={j<n ? 1 : .15} d="M3 4a3 3 0 1 1 6 0 3 3 0 1 1-6 0M1 13q0-5 5-5t5 5Z"/>)}
              </svg>
              {n} {n===1?'χορωδός':'χορωδοί'}
            </li>
          })}</ol>
          <small>Κάθε φιγούρα δείχνει μία θέση χορωδού. Οι αχνές θέσεις μένουν κενές.{z && ' Ο δάσκαλος έχει ξεχωριστή θέση μέσα στο όριο.'}</small>
        </div>
      </section>}
    </article>
  </main>
}
