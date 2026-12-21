'use client'
import { useRef, useState } from 'react'

export default function Studio() {
  const [length, setLength] = useState('237')
  const [width, setWidth] = useState('32')
  const [reserve, setReserve] = useState(false)
  const focusLimit = useRef(false)
  const x = Number(length), y = Number(width)
  const badX = !Number.isInteger(x) || x < 40 || x > 600
  const badY = !Number.isInteger(y) || y < 5 || y > 120
  const rate = reserve ? 9 : 10
  const usable = x * rate
  const count = Math.floor(usable / y)
  const spare = usable % y
  const next = Math.ceil((count + 1) * y / rate)
  const total = Math.floor(next * rate / y)
  const possible = next <= 600
  const gain = total - count

  function applyLength() {
    focusLimit.current = (total + 1) * y > 600 * rate
    setLength(String(next))
  }

  function reset() {
    setLength('237')
    setWidth('32')
    setReserve(false)
  }

  return <main lang="el">
    <style>{css}</style>
    <header>
      <div>
        <div className="stamp">ΒΙΒΛΙΟΔΕΤΕΙΟ</div>
        <h1>Χωρητικότητα ραφιού</h1>
      </div>
      <svg viewBox="0 0 174 90" width="174" aria-hidden="true">
        <rect x="4" y="12" width="22" height="74" rx="3" fill="#ad432b"/>
        <rect x="28" y="3" width="16" height="83" rx="3" fill="#163f39"/>
        <rect x="46" y="18" width="10" height="68" rx="2" fill="#cc8b3a"/>
        <g transform="rotate(-16 83 86)">
          <rect x="83" y="9" width="19" height="77" rx="3" fill="#366e67"/>
          <path d="M86 17h13m-13 3h13m-13 56h13m-13 3h13" stroke="#f4d18e"/>
        </g>
        <path d="M7 21h16M7 70h16M7 74h16M31 13h10M31 75h10" stroke="#f4d18e" strokeWidth="2"/>
        <path d="M15 33l4 9-4 9-4-9Z" fill="#f4d18e"/>
        <path d="M167 79h-56q-5 0-5-5t5-5h56M160 61h-48q-5 0-5-5t5-5h48" fill="none" stroke="#ad432b" strokeWidth="6"/>
        <path d="M149 49v14l-4-3-4 3V49" fill="#163f39"/>
        <path d="M0 87h174" stroke="currentColor" strokeWidth="3"/>
      </svg>
    </header>
    <div className="sheet">
      <section>
        <div className="line">
          <h2>Διαστάσεις</h2>
          <button data-testid="reset" onClick={reset}>↺ Επαναφορά</button>
        </div>
        <label>Μήκος ραφιού <small>40–600 cm</small>
          <span className="field">
            <input data-testid="x" type="number" step="1" min="40" max="600" required
              aria-invalid={badX} value={length} onChange={e => setLength(e.target.value)}/> cm
          </span>
        </label>
        <label>Πάχος βιβλίου <small>5–120 mm</small>
          <span className="field">
            <input data-testid="y" type="number" step="1" min="5" max="120" required
              aria-invalid={badY} value={width} onChange={e => setWidth(e.target.value)}/> mm
          </span>
        </label>
        <label className="check">
          <input data-testid="z" type="checkbox" checked={reserve} onChange={e => setReserve(e.target.checked)}/>
          Κράτησε το 10% του ραφιού για μελλοντική χρήση
        </label>
        {(badX || badY) && <div role="alert" data-testid="error">
          {badX && 'Δώσε ακέραιο μήκος από 40 έως 600 cm. '}
          {badY && 'Δώσε ακέραιο πάχος από 5 έως 120 mm.'}
        </div>}
      </section>
      <div aria-live="polite" aria-atomic="true">
        {!badX && !badY && <>
          <div className="ink">
            <div className="stats">
              <div><strong data-testid="main">{count}</strong>βιβλία χωρούν</div>
              <div><strong data-testid="secondary">{spare}</strong>mm περισσεύουν</div>
            </div>
            <div className="note">
              Ωφέλιμο μήκος <b>{usable} mm</b>{reserve && <> · Κράτηση {x} mm</>}
            </div>
          </div>
          <article data-testid="extra">
            {possible ? <>
              <h2>Με {next-x} cm επιπλέον {gain === 1 ? 'χωράει 1 ακόμη βιβλίο' : `χωρούν ${gain} ακόμη βιβλία`}</h2>
              <div className="line"><span>Τώρα · {x} cm</span><b>{count} βιβλία</b></div>
              <div className="bar"><div style={{width: x / next * 100 + '%'}}/></div>
              <div className="line"><span>Πρόταση · {next} cm</span><b>{total} βιβλία</b></div>
              <div className="bar proposed"><div/></div>
              <p>Για το επόμενο βιβλίο {y-spare === 1 ? 'λείπει' : 'λείπουν'} {y-spare} mm.
                Κάθε επιπλέον cm δίνει {rate} mm ωφέλιμου χώρου, άρα το ελάχιστο μήκος σε ακέραια cm είναι <b>{next} cm</b>.</p>
              <button onClick={applyLength}>Δοκίμασε τα {next} cm　→</button>
            </> : <>
              <h2 tabIndex={-1} ref={node => {
                if (node && focusLimit.current) {
                  focusLimit.current = false
                  node.focus()
                }
              }}>Έφτασες τη μέγιστη χωρητικότητα</h2>
              <p>Με αυτές τις ρυθμίσεις, για ένα ακόμη βιβλίο χρειάζονται τουλάχιστον {next} cm.
                Το όριο του εργαλείου είναι 600 cm.</p>
            </>}
          </article>
        </>}
      </div>
    </div>
  </main>
}

const css = `
body{background:#f4efe4}
main{--ink:#143e37;--red:#a43b25;--rule:#d8d5c9;color:var(--ink);font:16px/1.45 Arial,sans-serif;font-variant-numeric:tabular-nums;width:min(1016px,92%);margin:clamp(24px,6vh,80px) auto}
header,.line,.field,.check{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
header{align-items:flex-end;margin-bottom:26px}
.stamp{color:var(--red);font:bold 12px Arial;letter-spacing:.21em}
.stamp:before{content:'';display:inline-block;width:36px;border-top:2px solid;vertical-align:middle;margin-right:12px}
h1,h2{font:normal clamp(30px,5vw,56px)/1.1 Georgia,serif;letter-spacing:-.03em;margin:8px 0 0}
h2{font-size:25px;margin:0}
.sheet{display:grid;grid-template-columns:38% 1fr;background:#fffdf7;border-top:4px solid var(--ink);box-shadow:0 6px 22px #42321a0c}
section,article,.ink{padding:clamp(20px,3.8vw,40px)}
section{border-right:1px solid var(--rule)}
button,input{font:inherit;color:inherit}
button{cursor:pointer;background:none;color:var(--red);font-size:15px;font-weight:bold;border:0;padding:0;min-height:44px}
button:hover{text-decoration:underline}
:focus-visible{outline:3px solid #2773bc;outline-offset:3px}
label{display:block;font-weight:bold;margin-top:24px}
small{float:right;color:#586760;font-weight:normal;line-height:24px}
.field{clear:both;border:1px solid #909d94;border-radius:4px;background:white;padding-right:16px;margin-top:8px;font-weight:400}
.field:focus-within{outline:3px solid #2773bc;outline-offset:2px}
.field:has(:invalid){border:2px solid var(--red)}
input[type=number]{min-width:0;flex:1;border:0;padding:10px 12px;background:transparent;outline:none;font-size:23px}
.check{align-items:start;flex-wrap:nowrap;gap:12px;font-weight:normal;border-top:1px solid var(--rule);padding-top:24px;cursor:pointer}
input[type=checkbox]{width:22px;height:22px;margin:0;accent-color:var(--ink);flex:none}
[role=alert]{color:var(--red);margin-top:16px}
.ink{background:var(--ink);color:#fffdf7;padding-block:28px 20px}
.stats{display:grid;grid-template-columns:1fr 1fr;font-size:17px}
.stats>div+div{padding-left:12%;border-left:1px solid #65837a}
strong{display:block;font:normal clamp(46px,7vw,80px)/1 Georgia,serif;color:#ffda8f;margin-bottom:6px}
.note{margin-top:20px;padding-top:14px;border-top:1px solid #65837a;font-size:15px}
article{padding-top:28px}
article h2{margin-bottom:20px}
.bar{background:#e5e5da;margin:5px 0 12px}
.bar div{height:12px;background:#39756a}
.proposed div,article button{background:var(--red)}
p{margin:18px 0;color:#425650}
article button{color:white;border-radius:4px;padding:12px 20px}
article button:hover{background:#822d18}
@media(max-width:800px){
  .sheet{display:block}section{border:0}
  main{max-width:570px}
  header svg{width:115px}
  label,.check{margin-top:14px}.check{padding-top:14px}
}
@media(max-width:530px){
  header svg{display:none}header{margin-bottom:18px}
  h2{font-size:22px}.stats,.line{font-size:15px}
  .stats>div+div{padding-left:8%}
  article button{width:100%}
}
`
