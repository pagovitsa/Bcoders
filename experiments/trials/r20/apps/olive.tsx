'use client'

import { useState } from 'react'

function Shelf({ count, thickness, length, reserve }: {
  count: number, thickness: number, length: number, reserve: boolean
}) {
  const group = Math.ceil(count / 90)
  const width = 1000 * thickness / length
  const gap = length-(reserve ? length/10 : 0)-count*thickness
  const inks = ['#245854','#bf4c34','#d5963a','#243c43','#40746a','#932f28','#243c43']
  return <figure>
    <svg aria-hidden="true" viewBox="0 0 1000 193" width="100%" display="block">
      <defs>
        <pattern id="lines" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 12L12 0" stroke="#68827a" strokeWidth="2"/>
        </pattern>
      </defs>
      <rect x={count*width} y="14" width={1000*gap/length} height="150" fill="#eed4ad"/>
      {reserve && <rect x="900" y="14" width="100" height="150" fill="url(#lines)"/>}
      {Array.from({ length: Math.ceil(count / group) }, (_, i) => {
        const w = Math.min(group, count-i*group) * width
        const top = [14,29,25,4,36,19,9,24,32][i%9]
        return <g key={i} transform={`translate(${i*group*width} 0)`}>
          <rect y={top} width={w} height={164-top} rx="2" fill={inks[(i+Math.floor(i/5))%7]}/>
          <path d={`M1 ${top+3}V162`} stroke="#fff" opacity=".34"/>
          <path d={`M1 ${top+14}h${w-2} M1 143h${w-2} M1 149h${w-2}`} stroke="#fdd897" strokeWidth="2"/>
          {i%3===0 && <circle cx={w/2} cy={top+33} r={Math.min(w/4,6)} fill="#f3ce96"/>}
        </g>
      })}
      <path d="M0 167H1000" stroke="currentColor" strokeWidth="6"/>
      <path d="M0 170H1000" stroke="currentColor" strokeWidth="18" strokeDasharray="2 8"/>
      <path d="M0 170H1000" stroke="currentColor" strokeWidth="36" strokeDasharray="2 98"/>
    </svg>
    <figcaption>
      <span>Βιβλία {count*thickness} mm</span>
      <span>Ωφέλιμο κενό {gap} mm</span>
      {reserve && <span>Εφεδρεία {length/10} mm</span>}
      {group>1 && <div>Κάθε ράχη αντιστοιχεί σε {group} βιβλία{count%group ? ` και η τελευταία σε ${count%group}` : ''}.</div>}
    </figcaption>
  </figure>
}

export default function Studio() {
  const [x, setX] = useState('237')
  const [y, setY] = useState('32')
  const [reserve, setReserve] = useState(false)
  const cm = Number(x), mm = Number(y)
  const badX = !Number.isInteger(cm) || cm<40 || cm>600
  const badY = !Number.isInteger(mm) || mm<5 || mm>120
  const rate = reserve ? 9 : 10
  const useful = cm*rate
  const count = Math.floor(useful/mm)
  const next = Math.ceil((count+1)*mm/rate)
  const gain = Math.floor(next*rate/mm)-count

  return <main lang="el">
    <style>{`
      body{background:#f8f5eb;color:#193e3d;font:16px/1.5 Arial,sans-serif}
      main{width:min(1060px,91%);margin:auto;padding:5vh 0;font-variant-numeric:tabular-nums}
      header,label,figcaption,.values{display:flex;align-items:center;gap:12px}
      header{color:#993923;font:bold 13px Arial;letter-spacing:2px}
      header:after{content:'';flex:1;border-top:1px solid #bac2b4}
      h1,h2,.values b{font:normal clamp(32px,5.5vw,62px)/1.1 Georgia,serif;letter-spacing:-.035em;margin:24px 0 36px}
      article{display:grid;grid-template-columns:30% 1fr;gap:6%}
      section{border-top:3px solid;padding-top:24px;min-width:0}
      label{font-weight:bold;flex-wrap:wrap;justify-content:space-between;gap:6px;margin-bottom:20px}
      small,figcaption{font-size:14px;color:#51625b;font-weight:400}
      input[type=number]{width:100%;border:1px solid #81948a;border-radius:4px;padding:10px 12px;color:inherit;background:#fffef9;font:24px Arial}
      input[aria-invalid=true]{border:2px solid #a13218}
      .check{justify-content:start;flex-wrap:nowrap;gap:10px;cursor:pointer;min-height:44px}
      .check input{width:22px;height:22px;flex:none;margin:0;accent-color:#195852}
      button{color:inherit;background:none;border:1px solid;border-radius:4px;cursor:pointer;padding:12px 20px;font:bold 16px Arial}
      button:hover{background:#193e3d;color:#fff}
      :focus-visible{outline:3px solid #ab411e;outline-offset:3px}
      .values{gap:9%;align-items:start}
      .values b{display:block;font-size:clamp(48px,6vw,80px);margin:0}
      .values div:nth-child(2),[role=alert]{color:#993923}
      figure{margin:24px 0}
      figcaption{flex-wrap:wrap;gap:6px 16px;margin-top:8px}
      figcaption div{flex-basis:100%}
      figcaption span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
      figcaption span:before{content:'';width:14px;height:14px;background:#eed4ad;border:1px solid}
      figcaption span:first-child:before{background:linear-gradient(90deg,#245854 33%,#bf4c34 33% 66%,#d5963a 66%)}
      figcaption span:nth-child(3):before{background:repeating-linear-gradient(135deg,#68827a 0 1px,transparent 1px 5px)}
      aside{padding:20px 24px;background:#e6ecdf;border-left:4px solid}
      h2{font-size:26px;margin:0;letter-spacing:-.02em}
      p{margin:8px 0}
      table{border-collapse:collapse;width:100%;text-align:right}
      th,td{padding:6px 0;border-bottom:1px solid #b8c5b3}
      th{font-size:14px}
      tr>:first-child{text-align:left}
      tbody tr:last-child{font-weight:bold}
      @media(max-width:760px){
        main{padding:24px 0}
        h1{margin:16px 0 20px}
        article{display:block}
        section{padding:16px 0}
        section:first-child{display:grid;grid-template-columns:1fr 1fr;gap:12px}
        label{margin:0;display:grid;grid-template-rows:1fr auto auto;grid-template-columns:100%;min-width:0}
        input{min-width:0}
        .check{display:flex;grid-column:1/-1}
        button{grid-column:1/-1}
        aside{padding:16px 12px}
        .values{justify-content:space-between;gap:12px;font-size:15px}
        table{font-size:15px}
      }
    `}</style>
    <header>
      <svg width="40" height="32" viewBox="0 0 40 32" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
        <path d="M3 28V5h7v23m5 0V2h7v26M26 6l6-2 6 22-6 2zM0 30h40"/>
      </svg>ΒΙΒΛΙΟΔΕΤΕΙΟ
    </header>
    <h1>Χωρητικότητα ραφιού</h1>
    <article>
      <section aria-label="Διαστάσεις">
        <label>Μήκος ραφιού <small>40–600 cm</small>
          <input type="number" data-testid="x" required min={40} max={600} step={1} value={x} aria-invalid={badX} onChange={e=>setX(e.target.value)}/>
        </label>
        <label>Πάχος βιβλίου <small>5–120 mm</small>
          <input type="number" data-testid="y" required min={5} max={120} step={1} value={y} aria-invalid={badY} onChange={e=>setY(e.target.value)}/>
        </label>
        <label className="check"><input type="checkbox" data-testid="z" checked={reserve} onChange={e=>setReserve(e.target.checked)}/>Κράτησε 10% για αργότερα</label>
        <button data-testid="reset" onClick={()=>{setX('237');setY('32');setReserve(false)}}>↺ Επαναφορά</button>
      </section>
      <section aria-label="Αποτελέσματα" aria-live="polite">
        {badX || badY ? <div role="alert" data-testid="error">
          {badX && <p>Δώσε ακέραιο μήκος από 40 έως 600 cm.</p>}
          {badY && <p>Δώσε ακέραιο πάχος από 5 έως 120 mm.</p>}
        </div> : <>
          <div className="values">
            <div><b data-testid="main">{count}</b>βιβλία το πολύ</div>
            <div><b data-testid="secondary">{useful%mm}</b>mm ωφέλιμου χώρου μένουν</div>
          </div>
          <Shelf count={count} thickness={mm} length={cm*10} reserve={reserve}/>
          <aside data-testid="extra">
            {next<=600 ? <>
              <h2>+{next-cm} cm για {gain===1?'ένα ακόμη βιβλίο':'δύο ακόμη βιβλία'}</h2>
              <p>Λείπουν {mm-useful%mm} mm για το επόμενο βιβλίο. Κάθε ολόκληρο cm προσθέτει {rate} ωφέλιμα mm{reserve?' με την ίδια εφεδρεία':''}.</p>
              <table aria-label="Σύγκριση με το ελάχιστο μεγαλύτερο ράφι που χωρά επιπλέον βιβλίο">
                <thead><tr><th>Μήκος</th><th>Βιβλία</th><th>Ωφέλιμο κενό</th></tr></thead>
                <tbody>
                  <tr><td>{cm} cm</td><td>{count}</td><td>{useful%mm} mm</td></tr>
                  <tr><td>{next} cm</td><td>{count+gain}</td><td>{next*rate%mm} mm</td></tr>
                </tbody>
              </table>
            </> : <>
              <h2>Το επόμενο βιβλίο ξεπερνά το όριο</h2>
              <p>Στα 600 cm διατίθενται {600*rate} ωφέλιμα mm. Για {count+1} βιβλία χρειάζονται {(count+1)*mm} mm. Για το επόμενο βιβλίο χρησιμοποίησε άλλο ράφι.</p>
            </>}
          </aside>
        </>}
      </section>
    </article>
  </main>
}
