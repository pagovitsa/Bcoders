'use client'
import { useState } from 'react'

export default function Studio() {
  const [length, setLength] = useState('237')
  const [thickness, setThickness] = useState('32')
  const [reserve, setReserve] = useState(false)
  const x = Number(length), y = Number(thickness)
  const badX = !Number.isInteger(x) || x < 40 || x > 600
  const badY = !Number.isInteger(y) || y < 5 || y > 120
  const factor = reserve ? 9 : 10
  const space = x * factor
  const books = Math.floor(space / y)
  const free = space % y
  const next = Math.ceil((books + 1) * y / factor)
  const fits = next <= 600
  const gain = Math.floor(next * factor / y) - books

  function bar(cm: number, title: string) {
    const count = Math.floor(cm * factor / y)
    const rest = cm * factor % y
    return <div>
      <div className="caption">
        <strong>{title} · {cm} cm</strong>
        <span><b className={cm === next ? 'gain' : ''}>{count} βιβλία</b>
          <br/>{rest} mm {rest === 1 ? 'κενό' : 'κενά'}</span>
      </div>
      <div className="track" aria-hidden="true">
        <div className="shelf" style={{width: cm / (fits ? next : 600) * 100 + '%'}}>
          <div style={{width: count * y / (cm * 10) * 100 + '%'}}/>
          {reserve && <div className="reserved"/>}
        </div>
      </div>
    </div>
  }

  return <main lang="el">
    <style>{`
      body{background:#f6f2e8;color:#183830;font:16px/1.5 system-ui,sans-serif}
      main{width:min(1060px,91%);margin:auto;padding:32px 0 56px}
      header,.caption,.legend,.top,.shelf,.figures{display:flex;align-items:center;justify-content:space-between}
      .top{padding-bottom:14px;border-bottom:1px solid #bcbfb1}
      .top strong{font-size:13px;text-transform:uppercase;letter-spacing:2px}
      header{margin:28px 0}
      h1,h2,p{margin:0}
      h1,h2,.num{font-family:Georgia,'Times New Roman',serif;line-height:1.08}
      h1{font-size:clamp(34px,5vw,62px);letter-spacing:-.03em}
      h2{font-size:28px;margin-bottom:24px}
      section{display:grid;grid-template-columns:37% 1fr;gap:22px;align-items:start}
      .settings,.result{background:#fffef9;border:1px solid #cdcfc1;border-radius:14px;overflow:hidden}
      .settings,.compare,.figures{padding:clamp(20px,3vw,34px)}
      label{font-weight:650;cursor:pointer}
      .field{display:flex;align-items:center;border:1px solid #81948a;border-radius:7px;margin:7px 0 4px;padding-right:15px;background:white}
      input[type=number]{background:none;font:bold 25px system-ui;color:inherit;width:100%;border:none;padding:11px 15px}
      .field:focus-within,button:focus-visible,input[type=checkbox]:focus-visible{outline:3px solid #b3512a;outline-offset:3px}
      input[type=number]:focus{outline:none}
      .field:has([aria-invalid=true]){border-color:#b0311e}
      small{display:block;color:#526960;margin-bottom:24px;font-size:14px}
      .check{display:flex;gap:12px;padding-top:22px;border-top:1px solid #d5dacd}
      .check input{width:21px;height:21px;margin:2px 0;flex:none;accent-color:#195645}
      button{font:inherit;font-weight:650;background:#174b3e;color:white;cursor:pointer;border:none;padding:13px 20px;border-radius:7px}
      button:hover{background:#28604e}
      .top button{background:none;color:inherit;padding:5px 0}
      .top button:hover{text-decoration:underline}
      .figures{background:#123e34;color:white;align-items:start;gap:16px;justify-content:start}
      .figures>div{width:50%}
      .figures>div+div{padding-left:6%;border-left:1px solid #648579}
      .num{display:block;font-size:clamp(50px,6.6vw,80px);color:#ffd27c}
      .caption{gap:4px;flex-wrap:wrap;font-variant-numeric:tabular-nums}
      .caption span{margin-left:auto;text-align:right;font-size:14px}
      .caption b{font-size:17px}
      .gain{background:#ffdf99;box-shadow:0 0 0 3px #ffdf99;border-radius:3px}
      .track{border-radius:4px;background:#e6ebe2;margin:7px 0 16px}
      .shelf{background:#edb353;height:18px;border-radius:4px;overflow:hidden}
      .shelf>div:first-child,.books{background:#28745c}
      .reserved{background:repeating-linear-gradient(130deg,#d9ddd4 0 3px,#69776e 3px 5px)}
      .shelf>div{height:100%}
      .shelf .reserved{width:10%}
      .legend{font-size:14px;justify-content:start;flex-wrap:wrap;gap:6px 18px}
      i{display:inline-block;width:12px;height:12px;border-radius:2px;margin-right:6px}
      p{margin:20px 0 0;padding:16px 0 0;border-top:1px solid #d5dacd}
      .compare button{margin-top:16px}
      [role=alert]{padding:25px;border:1px solid #c3755f;color:#902d1b;border-radius:12px;background:#fff9f1}
      @media(max-width:780px){
        section{grid-template-columns:1fr;gap:15px}
        main{max-width:570px;padding-top:16px}
        header{margin:20px 0}
        svg{width:23%}
        .top strong{letter-spacing:1px;font-size:11px}
        .top button,.caption,.figures{font-size:14px}
        small{margin-bottom:16px}
        .check{padding-top:16px}
      }
    `}</style>
    <div className="top">
      <strong>Βιβλιοδετείο</strong>
      <button data-testid="reset" onClick={() => {
        setLength('237')
        setThickness('32')
        setReserve(false)
      }}>↺ Επαναφορά</button>
    </div>
    <header>
      <h1>Χωρητικότητα ραφιού</h1>
      <svg width="155" viewBox="0 0 155 94" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M1 92h153"/>
        <rect x="14" y="21" width="21" height="70" rx="3" fill="#edb353"/>
        <rect x="35" y="3" width="29" height="88" rx="3" fill="#24634f"/>
        <rect x="64" y="12" width="15" height="79" rx="3"/>
        <path d="M14 30h21m-21 51h21M71 21v49"/>
        <path stroke="#ffe0a2" d="M36 13h27m-27 4h27M36 79h27m-27 4h27M49 32l5 8-5 8-5-8z"/>
        <g transform="rotate(-23 109 92)">
          <rect x="109" y="19" width="24" height="73" rx="3" fill="#cb6746"/>
          <path d="M109 26h24m-24 57h24m-12-47v17"/>
        </g>
      </svg>
    </header>
    <section>
      <div className="settings">
        <h2>Διαστάσεις</h2>
        <label htmlFor="cm">Μήκος ραφιού</label>
        <div className="field">
          <input id="cm" data-testid="x" type="number" step="1" min="40" max="600" required
            aria-invalid={badX} aria-describedby="rangeX" value={length} onChange={e => setLength(e.target.value)}/>cm
        </div>
        <small id="rangeX">40 έως 600 cm</small>
        <label htmlFor="mm">Πάχος κάθε βιβλίου</label>
        <div className="field">
          <input id="mm" data-testid="y" type="number" step="1" min="5" max="120" required
            aria-invalid={badY} aria-describedby="rangeY" value={thickness} onChange={e => setThickness(e.target.value)}/>mm
        </div>
        <small id="rangeY">5 έως 120 mm</small>
        <label className="check"><input type="checkbox" data-testid="z" checked={reserve}
          onChange={e => setReserve(e.target.checked)}/>Κράτησε το 10% του ραφιού για μελλοντική χρήση</label>
      </div>
      {badX || badY ? <div data-testid="error" role="alert">
        {badX && <div>Δώσε ακέραιο μήκος από 40 έως 600 cm.</div>}
        {badY && <div>Δώσε ακέραιο πάχος από 5 έως 120 mm.</div>}
      </div> : <div className="result" aria-live="polite">
        <div className="figures">
          <div><b className="num" data-testid="main">{books}</b>βιβλία το πολύ</div>
          <div><b className="num" data-testid="secondary">{free}</b>mm που περισσεύουν στον ωφέλιμο χώρο</div>
        </div>
        <div className="compare" data-testid="extra">
          <h2>{fits ? `+${next-x} cm για ${gain} επιπλέον ${gain===1?'βιβλίο':'βιβλία'}` : 'Όριο μήκους'}</h2>
          {bar(x,'Τώρα')}
          {fits ? bar(next,'Πρόταση') : x < 600 && bar(600,'Μέγιστο')}
          <div className="legend">
            <span><i className="books"/>Βιβλία</span>
            <span><i style={{background:'#edb353'}}/>Υπόλοιπο</span>
            {reserve && <span><i className="reserved"/>Εφεδρεία</span>}
          </div>
          <p>Χρειάζεσαι ακόμη {y-free} mm για το επόμενο βιβλίο. Κάθε επιπλέον cm δίνει {factor} mm ωφέλιμου χώρου.
            {' '}Το ελάχιστο ακέραιο μήκος είναι {next} cm{fits ? '.' : ', πάνω από το όριο των 600 cm.'}</p>
          {fits && <button data-testid="apply" onClick={() => setLength(String(next))}>Δοκίμασε το μήκος →</button>}
        </div>
      </div>}
    </section>
  </main>
}
