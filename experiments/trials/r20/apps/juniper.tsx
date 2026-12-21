'use client'
import { useState } from 'react'

const style = `
.choir{--ink:#143e37;--rule:#ccd3c8;color:var(--ink);background:#f5f3ea;min-height:100vh;padding:clamp(16px,4vw,54px) 5vw 60px;font:17px/1.45 Arial,sans-serif}
.choir>*{max-width:1140px;margin:auto}
.choir header,.choir label,.choir button,.choir h3,.choir h1{display:flex;align-items:center;gap:12px}
.choir header,.choir label:has(input[type=number]){justify-content:space-between}
.choir header{flex-wrap:wrap;margin-bottom:26px}
.choir :is(h1,h2,h3,p){margin:0}
.choir h1,.choir h2{font: bold clamp(29px,4.2vw,52px)/1.1 Georgia,serif;letter-spacing:-.04em}
.choir h1 svg{width:1.28em;flex:none}
.choir button{cursor:pointer;background:transparent;color:inherit;border:1px solid #6f877a;padding:10px 16px;border-radius:32px;font:bold 15px Arial}
.choir button:hover{background:#e2e8de}
.choir :focus-visible{outline:3px solid #a34916;outline-offset:3px}
.choir .desk{display:grid;grid-template-columns:4fr 5fr;gap:16px}
.choir .form,.choir .board,.choir li{background:#fffef9;border:1px solid var(--rule);border-radius:18px}
.choir .form{padding:8px clamp(16px,2.4vw,30px)}
.choir label{padding:14px 0;cursor:pointer}
.choir label+label{border-top:1px solid #dfe3dd}
.choir input[type=number]{background:#f5f6ef;border:1px solid #97a79d;border-radius:9px;color:inherit;padding:8px 4px 8px 10px;width:86px;font:bold 22px Arial}
.choir input[aria-invalid=true]{border:2px solid #ae371f}
.choir input[type=checkbox]{accent-color:var(--ink);width:22px;height:22px;margin:0;flex:none}
.choir small{display:block;color:#546a5f;font-size:14px}
.choir .board{background:var(--ink);color:#fffef9;padding:26px clamp(16px,3vw,40px);display:grid;align-content:center}
.choir .stats{display:grid;grid-template-columns:1fr 1.1fr}
.choir .stats div+div{padding-left:clamp(12px,3vw,36px);border-left:1px solid #52746c}
.choir .stats strong{display:block;font:bold clamp(52px,7vw,84px)/1.1 Georgia,serif;letter-spacing:-.05em;color:#ffce71}
.choir .board p{padding-top:18px;border-top:1px solid #52746c;margin-top:22px}
.choir .error{background:#fff0df;color:#882a16;border-color:#dc8b67}
.choir h2{font-size:clamp(28px,3vw,36px);margin:36px 0 10px}
.choir ol{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:14px;margin:22px 0 0;padding:0;list-style:none}
.choir li{padding:17px;display:flex;flex-direction:column;align-items:center;gap:8px}
.choir h3{font-size:16px;white-space:nowrap}
.choir h3 b{background:#deebe1;border-radius:9px;padding:4px 9px}
.choir .big{background:#fff4d8;border-color:#e1bb70}
.choir .big b{background:#ffce71}
.choir .voices{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;width:100%;max-width:178px;margin-top:4px}
.choir .voices svg{width:100%;fill:currentColor}
.choir .range{border-bottom:1px dashed #99a89a;padding-bottom:10px;text-align:center;width:100%}
.choir .range strong{font: bold 34px/1.15 Georgia,serif}
@media(max-width:850px){.choir .desk{grid-template-columns:1fr}.choir .board{padding-block:18px}.choir .board p{margin-top:14px;padding-top:12px}}
@media(max-width:540px){.choir{font-size:16px}.choir ol{grid-template-columns:repeat(2,1fr);gap:10px}.choir li{padding:11px}.choir h3{font-size:14px;gap:3px;flex-wrap:wrap}.choir .range strong{font-size:25px}.choir .stats{font-size:14px}.choir .voices{gap:1px}.choir h1{font-size:clamp(23px,6.8vw,32px)}.choir h2{margin-top:26px}}
`

export default function Studio() {
  const [x,setX] = useState('37')
  const [y,setY] = useState('8')
  const [z,setZ] = useState(false)
  const fields = [
    {key:'x', label:'Χορωδοί', value:x, set:setX, min:3, max:240},
    {key:'y', label:'Μέγιστα άτομα ανά ομάδα', value:y, set:setY, min:2, max:24}
  ]
  const errors = fields.filter(f => !Number.isInteger(+f.value) || +f.value<f.min || +f.value>f.max)
  const valid = errors.length === 0
  const cap = +y - Number(z)
  const n = valid ? Math.ceil(+x/cap) : 1
  const base = Math.floor(+x/n)
  const larger = +x % n

  return <main className="choir" lang="el">
    <style>{style}</style>
    <header>
      <h1>
        <svg viewBox="0 0 60 60" aria-hidden="true">
          <circle cx="30" cy="30" r="30" fill="#ffce71"/>
          <g fill="currentColor">
            <circle cx="14" cy="24" r="6"/><circle cx="46" cy="24" r="6"/>
            <path d="M5 44V40Q5 26 19 32L18 44ZM55 44V40Q55 26 41 32L42 44Z"/>
            <circle cx="30" cy="16" r="8"/><path d="M20 46V36a10 10 0 0 1 20 0V46L30 52Z"/>
          </g>
        </svg>
        Ομάδες χορωδίας
      </h1>
      <button type="button" data-testid="reset" onClick={()=>{setX('37');setY('8');setZ(false)}}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 8a7.5 7.5 0 1 1 1 7M3 2v6h6"/>
        </svg>Επαναφορά
      </button>
    </header>
    <div className="desk">
      <div className="form">
        {fields.map(f=><label key={f.key}>
          <span><b>{f.label}</b><small>{f.min}–{f.max}</small></span>
          <input type="number" data-testid={f.key} min={f.min} max={f.max} step="1" required
            value={f.value} onChange={e=>f.set(e.target.value)} aria-invalid={errors.includes(f)} />
        </label>)}
        <label><input type="checkbox" data-testid="z" checked={z} onChange={e=>setZ(e.target.checked)}/>
          Μία θέση για δάσκαλο σε κάθε ομάδα
        </label>
      </div>
      <div className={valid?'board':'board error'} aria-live="polite" aria-atomic="true">
        {valid ? <>
          <div className="stats">
            <div>Ελάχιστες ομάδες<strong data-testid="main">{n}</strong></div>
            <div>Μεγαλύτερες ομάδες<strong data-testid="secondary">{larger}</strong></div>
          </div>
          <p>Όριο ανά ομάδα <b>{cap} {cap===1?'χορωδός':'χορωδοί'}</b>{z?' και ένας δάσκαλος':''}.
          {' '}{larger ? 'Οι μεγαλύτερες ομάδες έχουν έναν επιπλέον χορωδό.' : n===1?'Όλοι χωρούν μαζί.':'Όλες οι ομάδες έχουν ίδιο μέγεθος.'}</p>
        </> : <div data-testid="error" role="alert">
          {errors.map(f=><div key={f.key}><b>{f.label}</b> · Δώστε ακέραιο από {f.min} έως {f.max}.</div>)}
        </div>}
      </div>
    </div>
    {valid && <section data-testid="extra">
      <h2>Σειρά κλήσης</h2>
      <p>Αριθμήστε τους χορωδούς από το 1 έως το {+x} με τη σειρά που στέκονται.
        {' '}{larger ? <>Καλέστε πρώτα <b>{larger} × {base+1}</b> και μετά <b>{n-larger} × {base}</b> για ισορροπημένο χωρισμό.</>
          : n===1?'Καλέστε τους όλους μαζί.':<>Καλέστε <b>{base===1?'έναν':base}</b> κάθε φορά για ίσες ομάδες.</>}
      </p>
      <ol>{Array.from({length:n},(_,i)=>{
        const big = i < larger
        const size = base + Number(big)
        const start = i*base + Math.min(i,larger) + 1
        return <li key={i} className={big?'big':''}>
          <h3><b>Ομάδα {i+1}</b></h3>
          <div className="range"><small>{size===1?'Αριθμός':'Αριθμοί'}</small>
            <strong>{size===1?start:start+'–'+(start+size-1)}</strong>
          </div>
          <div className="voices" aria-hidden="true">
            {Array.from({length:size},(_,j)=><svg key={j} viewBox="0 0 18 24">
              <circle cx="9" cy="5.5" r="5"/><path d="M1 22v-2a8 8 0 0 1 16 0v2l-8 2Z"/>
            </svg>)}
          </div>
          <strong>{size===1?'1 χορωδός':size+' χορωδοί'}</strong>
          {big && <small>Μεγαλύτερη</small>}
        </li>
      })}</ol>
    </section>}
  </main>
}
