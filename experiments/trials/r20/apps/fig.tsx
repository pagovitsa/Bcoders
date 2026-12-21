'use client'
import { useState } from 'react'

export default function Studio() {
  const [x, setX] = useState('37')
  const [y, setY] = useState('8')
  const [z, setZ] = useState(false)
  const voices = Number(x), limit = Number(y)
  const valid = (v:number, min:number, max:number) => Number.isInteger(v) && v >= min && v <= max
  const ok = valid(voices,3,240) && valid(limit,2,24)
  const n = ok ? Math.ceil(voices / (limit - Number(z))) : 1
  const more = voices % n, size = Math.floor(voices / n)
  const missing = more ? n - more : 0
  const count = (v:number) => v === 1 ? '1 χορωδός' : v + ' χορωδοί'
  const range = (a:number,b:number) => a === b ? a : a + '–' + b

  function field(id:string, name:string, value:string, set:(s:string)=>void, min:number, max:number) {
    const v = Number(value), bad = !valid(v,min,max)
    return <div className="field">
      <label htmlFor={id}>{name} <small>{min}–{max}</small></label>
      <div className="step">
        <button aria-label={'Μείωση · '+name} disabled={bad || v===min} onClick={()=>set(String(v-1))}>−</button>
        <input id={id} data-testid={id} type="number" step={1} required min={min} max={max}
          aria-invalid={bad} value={value} onChange={e=>set(e.target.value)}/>
        <button aria-label={'Αύξηση · '+name} disabled={bad || v===max} onClick={()=>set(String(v+1))}>+</button>
      </div>
    </div>
  }

  return <main lang="el">
    <style>{`
      body{background:#f8f5ee;color:#302339;font:16px/1.45 Arial,sans-serif}
      main{max-width:1140px;margin:auto;padding:0 4% 48px;font-variant-numeric:tabular-nums}
      header,.row,.step,label,.stats>div{display:flex;align-items:center}
      header,label{justify-content:space-between}
      header{padding:36px 0 30px}
      h1,h2,p{margin:0}
      h1,h2,.stats strong{font-family:Georgia,serif;line-height:1.1}
      h1{font-size:clamp(34px,4.4vw,56px);letter-spacing:-.03em}
      h2{font-size:26px}
      header svg{width:32%;color:#c84a36}
      .layout{display:grid;grid-template-columns:32% 1fr;gap:4%;align-items:start}
      aside,.row{background:#fffefa;border:1px solid #e1dbd2}
      aside,.stats{border-radius:20px;overflow:hidden}
      .controls,.tip{padding:clamp(18px,2.4vw,30px)}
      button,input{font:inherit;color:inherit;background:none;border:0}
      button,input[type=checkbox]{cursor:pointer}
      button:hover:enabled{background:#fae3d8}
      button:disabled{opacity:.35;cursor:default}
      :focus-visible{outline:3px solid #2763bb;outline-offset:-3px}
      .field{margin:23px 0}
      label{font-weight:bold;gap:8px}
      small,.desc{font-size:14px;color:#6b6069;font-weight:400}
      .step{margin-top:8px;border:1px solid #cfc6c7;border-radius:12px;background:#fcfaf6}
      .step button{font-size:26px;width:50px;height:50px;border-radius:11px}
      input[type=number]{width:0;flex:1;text-align:center;font-size:24px;font-weight:bold;appearance:textfield;height:50px}
      input::-webkit-inner-spin-button,input::-webkit-outer-spin-button{appearance:none}
      input[aria-invalid=true]{background:#ffdfde}
      .teacher{justify-content:start;cursor:pointer;font-size:15px;align-items:flex-start}
      input[type=checkbox]{margin:0;width:21px;height:21px;accent-color:#753055;flex:none}
      .reset{margin-top:20px;border-radius:8px;border:1px solid #ddd6cf;width:100%;padding:10px;font-size:15px}
      .tip{background:#f9dfd1}
      .tip h2{color:#8e3020;font-size:22px;margin-bottom:10px}
      .stats{display:grid;grid-template-columns:1fr 1fr;background:#36243f;color:white;padding:22px 0}
      .stats>div{padding:0 9%;gap:16px;font-weight:bold;line-height:1.25}
      .stats>div+div{border-left:1px solid #796483}
      .stats strong{font-size:58px;color:#ffb298;font-weight:normal}
      section h2{margin:26px 0 6px}
      ol{list-style:none;padding:0;margin:16px 0}
      .row{padding:14px 18px;border-radius:12px;margin:8px 0;gap:14px}
      .tag{font-weight:bold;font-size:14px;border-radius:7px;padding:7px 10px;background:#efe8f4}
      .row b{font-size:22px;white-space:nowrap}
      .people{display:flex;gap:3px;margin-left:auto;color:#614578;max-width:44%}
      .people svg{width:15px;min-width:0}
      .big .tag{background:#fbe2d7;color:#9e3523}
      .big .people{color:#c84a36}
      .total{width:96px;text-align:right;font-size:15px}
      [role=alert]{padding:24px;color:#992116;background:#ffe5dd;border-radius:16px}
      @media(max-width:980px){
        .stats>div{flex-direction:column;gap:3px;text-align:center}
        .layout{grid-template-columns:36% 1fr;gap:3%}
        .people{max-width:32%;gap:1px}
        .row{padding:12px;gap:8px}
      }
      @media(max-width:760px){
        main{max-width:570px}
        header{padding:22px 0}
        header svg{width:27%}
        .layout{display:flex;flex-direction:column;align-items:stretch;gap:16px}
        .field{margin:15px 0}
        .stats{padding:14px 0;font-size:14px}
        .stats strong{font-size:44px}
      }
      @media(max-width:480px){
        .row{display:grid;grid-template-columns:auto 1fr auto}
        .people{grid-column:1/-1;grid-row:2;max-width:100%;margin:2px 0;gap:3px}
        .row b{font-size:19px;text-align:center}
        .total{width:auto;font-size:14px}
      }
    `}</style>
    <header>
      <h1>Χωρισμός χορωδίας</h1>
      <svg viewBox="0 0 320 88" aria-hidden="true">
        {[0,8,16,24,32].map(d=><path key={d} transform={'translate(0 '+d+')'} d="M1 43C116 -39 198 94 319 10" fill="none" stroke="#705871" />)}
        {[[58,42],[125,50],[211,66],[267,43]].map(([a,b])=><g key={a} transform={'translate('+a+' '+b+')'}>
          <ellipse rx="11" ry="7" transform="rotate(-24)" fill="currentColor"/><path d="M9 0V-38" stroke="currentColor" strokeWidth="3"/>
        </g>)}
      </svg>
    </header>
    <div className="layout">
      <aside>
        <div className="controls">
          <h2>Στοιχεία πρόβας</h2>
          {field('x','Χορωδοί',x,setX,3,240)}
          {field('y','Μέγιστα άτομα ανά ομάδα',y,setY,2,24)}
          <label className="teacher"><input type="checkbox" data-testid="z" checked={z} onChange={e=>setZ(e.target.checked)}/>Μία θέση για δάσκαλο σε κάθε ομάδα</label>
          <button className="reset" data-testid="reset" onClick={()=>{setX('37');setY('8');setZ(false)}}>↺ Επαναφορά</button>
        </div>
        {ok && <div className="tip" data-testid="extra">
          <h2>Για ίσα μεγέθη</h2>
          {!missing ? <>Δεν χρειάζεται καμία πρόσκληση. Σε κάθε ομάδα {size === 1 ? 'είναι' : 'είναι'} {count(size)}.</> :
           voices + missing > 240 ? <>Η εξίσωση θα απαιτούσε {voices + missing} χορωδούς, πάνω από το όριο των 240.</> :
           <>Κάλεσε <b>{missing===1?'1 εφεδρικό':missing+' εφεδρικούς'}</b>, έναν για κάθε μικρότερη ομάδα ({range(more+1,n)}). Έτσι κάθε ομάδα θα έχει {size+1} χορωδούς χωρίς νέα ομάδα ή αλλαγή αρίθμησης.</>}
        </div>}
      </aside>
      <section aria-live="polite">
        {!ok ? <p role="alert" data-testid="error">Συμπλήρωσε ακέραιους αριθμούς, 3–240 χορωδούς και 2–24 άτομα ανά ομάδα.</p> : <>
          <div className="stats">
            <div><strong data-testid="main">{n}</strong>Ελάχιστες ομάδες</div>
            <div><strong data-testid="secondary">{more}</strong>Μεγαλύτερες ομάδες</div>
          </div>
          <h2>Σειρά κλήσης</h2>
          <p className="desc">Αρίθμησε τους χορωδούς από το 1 έως το {voices}. {z && 'Οι δάσκαλοι μένουν εκτός αρίθμησης.'}</p>
          <ol>{Array.from({length:n},(_,i)=>{
            const first = i*size + Math.min(i,more) + 1
            const amount = size + Number(i<more)
            return <li key={i} className={i<more?'row big':'row'}>
              <span className="tag">Ομάδα {i+1}</span>
              <b>{range(first,first+amount-1)}</b>
              <span aria-hidden="true" className="people">{Array.from({length:amount},(_,j)=>
                <svg key={j} viewBox="0 0 16 21" fill="currentColor"><circle cx="8" cy="5" r="4.5"/><path d="M1 20V18a7 7 0 0 1 14 0v2Z"/></svg>)}</span>
              <span className="total">{count(amount)}</span>
            </li>
          })}</ol>
        </>}
      </section>
    </div>
  </main>
}
