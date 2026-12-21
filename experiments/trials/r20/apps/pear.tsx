'use client'
import { useState } from 'react'

function strip(books: number, used: number, limit: number, total: number) {
  return <div aria-hidden="true">
    <div className="shelf">
      <svg width={`${100*used/total}%`} height="100%" viewBox={`0 0 ${books} 100`} preserveAspectRatio="none">
        <defs>
          <pattern id="bindings" patternUnits="userSpaceOnUse" width="6" height="100">
            {['#f5c773','#88b6a2','#f9e3b4','#ed906a','#a7c7bc','#f9e3b4'].map((fill,i) =>
              <g key={i} transform={`translate(${i},${[7,0,10,5,14,3][i]})`}>
                <rect width=".94" height="100" fill={fill}/>
                <path d="M0 8H.94 M0 12H.94 M0 78H.94" stroke="#193e36" strokeWidth="1.5"/>
                {i%2===0 && <rect x=".27" y="24" width=".4" height="22" fill="#193e36"/>}
              </g>)}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={books>160?'#f5c773':'url(#bindings)'}/>
      </svg>
      <div className="gap" style={{width:`${100*(limit-used)/total}%`}}/>
      {limit<total && <div className="reserve"/>}
    </div>
    <div className="ruler">
      <i className="books" style={{left:`${100*used/total}%`}}/>
      <i style={{left:`${100*limit/total}%`}}/>
    </div>
    <div className="axis"><span>0 mm</span><span>{total} mm</span></div>
  </div>
}

export default function Studio() {
  const [x,setX] = useState('237')
  const [y,setY] = useState('32')
  const [z,setZ] = useState(false)
  const badX = !Number.isInteger(+x) || +x<40 || +x>600
  const badY = !Number.isInteger(+y) || +y<5 || +y>120
  const limit = +x*(z?9:10)
  const books = Math.floor(limit/+y)
  const used = books*(+y)
  const gap = limit-used
  return <main lang="el">
    <style>{`
      main{--ink:#153d34;--gold:#ffce77;--line:#c8ccbf;background:#f7f5ec;color:var(--ink);font:16px/1.45 Arial,sans-serif;min-height:100vh;padding:0 5vw 40px;font-variant-numeric:tabular-nums}
      article{max-width:1090px;margin:auto}
      header,header b,.axis,.marks div,.field{display:flex;align-items:center;justify-content:space-between}
      header{padding:20px 0;border-bottom:1px solid var(--ink)}
      header b{gap:12px;letter-spacing:2px;font-size:13px}
      button{cursor:pointer;background:none;font:inherit;color:inherit;padding:8px 14px;border:1px solid var(--line);border-radius:5px}
      button:hover{border-color:var(--ink);background:#fff}
      :focus-visible{outline:3px solid #ad451c;outline-offset:3px}
      h1,h2{font-family:Georgia,serif;font-weight:400;margin:0}
      h1{font-size:clamp(34px,5.5vw,68px);line-height:1.13;letter-spacing:-.04em;margin:clamp(24px,4vw,48px) 0}
      .layout{display:grid;grid-template-columns:32% 1fr;gap:6%}
      label{display:block;font-weight:bold}
      .field{margin:8px 0 4px;position:relative}
      .field span{position:absolute;right:36px;font-weight:normal;color:#50635d;pointer-events:none}
      input{accent-color:var(--ink)}
      input[type=number]{background:#fffef9;color:inherit;font:26px Arial;width:100%;padding:12px;border:1px solid #83908a;border-radius:4px}
      input[aria-invalid=true]{border:2px solid #b53915}
      small{display:block;font-size:14px;color:#51655c;margin-bottom:24px}
      .check{display:flex;align-items:center;gap:12px;padding:20px 0;border-top:1px solid var(--line);cursor:pointer}
      .check input{margin:0;width:22px;height:22px;flex:none}
      section{padding:clamp(20px,3vw,40px);background:var(--ink);color:#fffdf1;border-radius:8px}
      .counts{display:grid;grid-template-columns:1fr 1fr;margin-bottom:28px;gap:16px}
      .counts div+div{padding-left:12%;border-left:1px solid #66877d}
      .counts b{display:block;font:clamp(48px,6vw,80px)/1 Georgia,serif;margin-bottom:10px;letter-spacing:-.035em}
      .counts div:first-child b{color:var(--gold)}
      .shelf{display:flex;height:88px}
      .gap{background:#fffdf1}
      .reserve{width:10%;background:repeating-linear-gradient(130deg,transparent 0 5px,#9ab9ac 5px 7px)}
      .ruler{position:relative;height:14px;border-top:1px solid}
      .ruler i{position:absolute;transform:translateX(-50%)}
      .ruler .books{bottom:102px}
      .axis{font-size:13px;color:#d0dfd6;margin:4px 0 24px}
      h2{font-size:24px;line-height:1.2}
      .marks div{gap:12px;padding:10px 0;border-bottom:1px solid #507267}
      .marks b{white-space:nowrap;color:var(--gold)}
      i{display:inline-block;width:2px;height:13px;margin:0 15px 0 6px;background:currentColor;vertical-align:middle}
      .books{width:14px;margin:0 9px 0 0;background:var(--gold);clip-path:polygon(0 0,100% 0,50% 100%)}
      .ruler i{margin:0}
      p{margin:16px 0 0;line-height:1.55}
      [role=alert]{color:#ffdc9e;font-size:19px}
      @media(max-width:780px){
        .layout{display:block}
        .inputs{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}
        .inputs label{min-width:0}
        small{margin-bottom:16px}
        .check{grid-column:1/-1}
        header b{font-size:11px;letter-spacing:1px;gap:6px}
        button{font-size:14px;padding:8px}
      }
      @media(max-width:450px){
        main{font-size:15px}
        header b svg{width:24px}
        .field span{right:25px;font-size:14px}
        input[type=number]{padding:10px 5px;font-size:22px}
        .counts{gap:8px}
        .counts b{font-size:40px}
        h2{font-size:21px}
      }
    `}</style>
    <article>
      <header>
        <b><svg aria-hidden="true" width="36" height="32" viewBox="0 0 36 32" fill="currentColor">
          <path d="M1 0h8v28H1zm10 6h6v22h-6zm7-2 8-3 9 24-8 3zM0 30h36v2H0z"/>
        </svg>ΒΙΒΛΙΟΔΕΤΕΙΟ</b>
        <button type="button" data-testid="reset" onClick={()=>{setX('237');setY('32');setZ(false)}}>↺ Επαναφορά</button>
      </header>
      <h1>Χωρητικότητα ραφιού</h1>
      <div className="layout">
        <div className="inputs">
          <label>Μήκος ραφιού
            <span className="field">
              <input data-testid="x" type="number" step="1" min="40" max="600" required value={x} aria-invalid={badX} onChange={e=>setX(e.target.value)}/>
              <span>cm</span>
            </span>
            <small>40–600 cm</small>
          </label>
          <label>Πάχος βιβλίου
            <span className="field">
              <input data-testid="y" type="number" step="1" min="5" max="120" required value={y} aria-invalid={badY} onChange={e=>setY(e.target.value)}/>
              <span>mm</span>
            </span>
            <small>5–120 mm</small>
          </label>
          <label className="check"><input type="checkbox" data-testid="z" checked={z} onChange={e=>setZ(e.target.checked)}/>Κράτησε 10% για νέα βιβλία</label>
        </div>
        <section aria-label="Αποτέλεσμα" aria-live="polite">
          {badX||badY ? <div data-testid="error" role="alert">
            {badX && <p>Δώσε ακέραιο μήκος από 40 έως 600 cm.</p>}
            {badY && <p>Δώσε ακέραιο πάχος από 5 έως 120 mm.</p>}
          </div> : <>
            <div className="counts">
              <div><b data-testid="main">{books}</b>Βιβλία που χωρούν</div>
              <div><b data-testid="secondary">{gap}</b>Υπόλοιπο σε mm</div>
            </div>
            {strip(books,used,limit,+x*10)}
            <div className="marks" data-testid="extra">
              <h2>Σημάδια από το αριστερό άκρο</h2>
              <div><span><i className="books"/>Τέλος βιβλίων</span><b>{used} mm</b></div>
              <div><span><i/>{z?'Αρχή εφεδρείας':'Τέλος ραφιού'}</span><b>{limit} mm</b></div>
              <p>{gap ? `Άφησε κενό ${gap} mm ανάμεσα στα σημάδια. Ένα ακόμη βιβλίο χρειάζεται ${y} mm.` : `Βάλε ένα σημάδι στα ${used} mm. Τα όρια συμπίπτουν, αφού τα βιβλία καλύπτουν ακριβώς το ωφέλιμο μήκος.`}</p>
            </div>
          </>}
        </section>
      </div>
    </article>
  </main>
}
