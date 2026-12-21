'use client'
import { useState } from 'react'

export default function Studio() {
  const [x, setX] = useState('237')
  const [y, setY] = useState('32')
  const [reserve, setReserve] = useState(false)
  const length = Number(x), spine = Number(y)
  const badX = !Number.isInteger(length) || length < 40 || length > 600
  const badY = !Number.isInteger(spine) || spine < 5 || spine > 120
  const scale = reserve ? 9 : 10
  const usable = length * scale
  const count = Math.floor(usable / spine)
  const free = usable % spine
  const start = Math.floor(free / 2)
  const next = Math.ceil((count + 1) * spine / scale)
  const full = length * 10
  const step = length <= 100 ? 10 : length <= 300 ? 50 : 100
  const middle = Math.round(full / (10 * step)) * 5 * step
  const colors = ['#ea9a69','#e9d7af','#88b7ae','#d3795e','#efbb61','#b1c8b3','#e4c69f']

  return <main lang="el">
    <style>{`
      body{background:#f5f1e7;color:#123f3b;font:16px/1.5 Arial,sans-serif}
      main{max-width:1140px;margin:auto;padding:clamp(16px,5vw,64px) 5%}
      header,button,label,.line,.scale{display:flex;align-items:center;gap:12px}
      header{font:bold 12px Arial;letter-spacing:2px}
      header:after{content:'';flex:1;height:1px;background:#a6afa2}
      button{order:1;font:bold 15px Arial;background:none;color:inherit;padding:10px 0;border:none;cursor:pointer;letter-spacing:0}
      button:hover{text-decoration:underline}
      :focus-visible{outline:3px solid #ad4627;outline-offset:3px}
      h1{font:normal clamp(34px,5vw,64px)/1.1 Georgia,serif;letter-spacing:-.03em;margin:28px 0 36px}
      article{display:grid;grid-template-columns:29% 1fr;gap:5%}
      label{font-weight:bold;flex-wrap:wrap;gap:6px;margin:12px 0 24px}
      small{font:14px Arial;margin-left:auto;color:#53655e}
      label span{width:100%;display:flex;align-items:center;gap:8px;background:#fffdf7;border:1px solid #82918a;border-radius:4px;padding-right:16px}
      input[type=number]{background:none;border:none;min-width:0;width:100%;padding:12px;color:inherit;font:26px Arial}
      span:has(:invalid){border-color:#9c381c}
      label:last-child{flex-wrap:nowrap;font-weight:400;gap:12px;cursor:pointer}
      input[type=checkbox]{width:22px;height:22px;margin:0;accent-color:#123f3b;flex:none}
      section{background:#123f3b;color:#fff9e9;padding:clamp(20px,3vw,40px);border-radius:5px}
      .line{align-items:flex-start}
      .line>div{flex:1}
      .line>div+div{padding-left:6%;border-left:1px solid #66877d}
      strong{display:block;font:normal clamp(38px,5vw,68px)/1.1 Georgia,serif;margin-top:6px}
      strong:last-child{white-space:nowrap}
      em{font:18px Arial}
      figure{margin:28px 0 20px}
      figure svg{display:block;width:100%;height:124px}
      figcaption{font-size:14px;color:#ffbe88;font-weight:bold}
      figcaption:before{content:'▼';display:inline-block;margin-left:-7px;width:14px}
      .scale{font-size:14px;position:relative;justify-content:space-between}
      .scale span{position:absolute;transform:translateX(-50%)}
      p{margin:12px 0 0}
      p:last-child{padding-top:16px;margin-top:16px;border-top:1px solid #66877d;color:#ffcd98}
      [role=alert]{color:#ffcca7}
      @media(max-width:800px){
        article{display:block}
        aside{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px}
        label{margin:0;align-content:space-between}
        label:last-child{grid-column:1/-1}
        h1{margin:16px 0 24px}
      }
      @media(max-width:500px){
        header{letter-spacing:1px;gap:6px;font-size:10px}
        button{font-size:14px;gap:4px}
        aside{gap:12px}
        label,.line{font-size:14px}
        small{margin:0;width:100%}
        label span{padding-right:8px;gap:2px}
        input[type=number]{font-size:21px;padding:10px 4px 10px 8px}
        .line>div+div{padding-left:4%}
        figure svg{height:94px}
      }
    `}</style>
    <header>
      <svg width="32" height="30" aria-hidden="true" fill="currentColor" viewBox="0 0 32 30">
        <path d="M1 3h6v24H1zm8-2h6v26H9zm7 5 6-2 8 21-6 2z"/>
        <path stroke="#f5f1e7" d="M1 8h6m2 0h6m-14 14h6m2 0h6m3-11 6-2m-2 13 6-2"/>
      </svg>
      ΒΙΒΛΙΟΔΕΤΕΙΟ
      <button data-testid="reset" onClick={()=>{setX('237');setY('32');setReserve(false)}}>
        <span aria-hidden="true">↺</span> Επαναφορά
      </button>
    </header>
    <h1>Χωρητικότητα ραφιού</h1>
    <article>
      <aside>
        <label>Μήκος ραφιού <small>40–600 cm</small>
          <span><input data-testid="x" type="number" required min={40} max={600} step={1}
            value={x} aria-invalid={badX} onChange={e=>setX(e.target.value)}/>cm</span>
        </label>
        <label>Πάχος βιβλίου <small>5–120 mm</small>
          <span><input data-testid="y" type="number" required min={5} max={120} step={1}
            value={y} aria-invalid={badY} onChange={e=>setY(e.target.value)}/>mm</span>
        </label>
        <label><input data-testid="z" type="checkbox" checked={reserve} onChange={e=>setReserve(e.target.checked)}/>
          Κράτησε 10% για μελλοντική χρήση</label>
      </aside>
      <section aria-live="polite">
        {badX || badY ? <div data-testid="error" role="alert">
          Συμπλήρωσε ακέραιες τιμές. {badX && 'Μήκος ραφιού από 40 έως 600 cm. '}
          {badY && 'Πάχος βιβλίου από 5 έως 120 mm.'}
        </div> : <>
          <div className="line">
            <div>Μέγιστος αριθμός βιβλίων<strong data-testid="main">{count}</strong></div>
            <div>Υπόλοιπο ωφέλιμου μήκους<strong><span data-testid="secondary">{free}</span> <em>mm</em></strong></div>
          </div>
          <figure aria-hidden="true">
            <figcaption style={{marginLeft:start/full*100+'%'}}> Πρώτο βιβλίο · {start} mm</figcaption>
            <svg viewBox={`0 0 ${full} 124`} preserveAspectRatio="none">
              <defs>
                <pattern id="reserve" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform={`scale(${full/500} 1)`}>
                  <path d="M0 8L8 0" stroke="#adcdc6" strokeWidth="2"/>
                </pattern>
              </defs>
              {reserve && <rect x={usable} width={length} height="100" fill="url(#reserve)"/>}
              {count>120 ? <rect x={start} y="6" width={count*spine} height="94" fill="#e9d7af"/> :
                Array.from({length:count},(_,i)=>{
                  const top = [7,11,5,4,9][i%5]
                  return <g key={i} transform={`translate(${start+i*spine} ${top})`}>
                    <rect width={spine} height={100-top} fill={colors[i%7]} shapeRendering="crispEdges"/>
                    <path d={`M0 9h${spine}M0 13h${spine}M0 ${88-top}h${spine}`} stroke="#123f3b" opacity=".6" strokeWidth="2"/>
                  </g>
                })}
              <path d={`M0 101H${full}`} stroke="#fff9e9" strokeWidth="3"/>
              {Array.from({length:Math.floor(full/step)+1},(_,i)=>
                <line key={i} x1={i*step} x2={i*step} y1="102" y2={i%5?109:118} stroke="#fff9e9" vectorEffect="non-scaling-stroke"/>)}
              <line x1={start} x2={start} y2="104" stroke="#ffbe88" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
            </svg>
            <div className="scale">0<span style={{left:middle/full*100+'%'}}>{middle/10}</span>{length} cm</div>
          </figure>
          <div data-testid="extra">
            {reserve && <p>Διαγραμμισμένη εφεδρεία δεξιά · {length} mm</p>}
            <p>{free ? <>Για κεντραρισμένη σειρά άφησε <b>{start} mm αριστερά</b> και <b>{free-start} mm</b> {reserve?'πριν από την εφεδρεία':'δεξιά'}.</> :
              'Ξεκίνα από την αριστερή άκρη. Η σειρά καλύπτει ακριβώς το ωφέλιμο μήκος.'}</p>
            <p>Για <b>{count+1} βιβλία</b> {reserve && 'με εφεδρεία 10% '}χρειάζεσαι τουλάχιστον <b>{next} cm</b>{next>600?' — πάνω από το όριο των 600 cm.':'.'}</p>
          </div>
        </>}
      </section>
    </article>
  </main>
}
