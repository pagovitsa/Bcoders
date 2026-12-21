'use client'
import {useState} from 'react'

export default function Studio() {
  const [x,setX]=useState('237')
  const [y,setY]=useState('32')
  const [z,setZ]=useState(false)
  const cm=Number(x), t=Number(y), rate=z?9:10
  const badX=!Number.isInteger(cm)||cm<40||cm>600
  const badY=!Number.isInteger(t)||t<5||t>120
  const usable=cm*rate, n=Math.floor(usable/t)
  const need=(n+1)*t, next=Math.ceil(need/rate)
  const total=Math.floor(next*rate/t), gain=total-n, missing=need-(next-1)*rate
  return <main lang="el">
    <style>{`
      body{background:#f8f5ed;color:#153932;font:17px/1.5 Arial,sans-serif}
      main{width:min(1060px,91%);margin:4vh auto}
      header,section,article,.line,.row,figcaption,.stats{display:flex;align-items:center}
      header{color:#98402a;font:bold 13px Arial;letter-spacing:2px;gap:14px}
      header:after{content:'';flex:auto;border-top:1px solid #bab9a9}
      h1,h2,.stats strong{font-family:Georgia,serif;line-height:1.13}
      h1{font-size:clamp(34px,5vw,62px);letter-spacing:-.03em;margin:24px 0 32px}
      section,article{display:grid;grid-template-columns:34% 1fr;gap:6%}
      h2{margin:0;font-size:26px}
      button,input{color:inherit;font:inherit}
      button{cursor:pointer;border:none;background:#a64028;color:white;padding:11px 20px;font-weight:bold;border-radius:6px}
      button:hover{background:#85311c}
      :focus-visible{outline:3px solid #197473;outline-offset:3px}
      .line,figcaption{justify-content:space-between;gap:8px;flex-wrap:wrap}
      .line button{background:none;color:#89331e;text-decoration:underline;text-underline-offset:4px;padding:8px 0;font-size:15px}
      label{display:block;margin-top:22px;font-weight:bold}
      small,figcaption{font-size:15px;font-weight:400}
      small{color:#53625b}
      .field{display:flex;align-items:center;margin-top:6px;border:1px solid #89978c;border-radius:6px;background:#fffef9;padding-right:15px;font-weight:400}
      input[type=number]{background:none;border:none;min-width:0;width:100%;margin-right:12px;padding:9px 14px;font:bold 24px Georgia,serif}
      .field:has([aria-invalid=true]){border-color:#ad2b07}
      .check{display:flex;align-items:start;gap:10px;font-size:16px;cursor:pointer}
      input[type=checkbox]{accent-color:#175748;width:21px;height:21px;flex:none;margin:1px 0}
      figure{margin:0;background:#133e36;color:#fff9e9;padding:30px 6%;border-radius:12px}
      .stats{align-items:stretch}
      .stats div{flex:1}
      .stats div+div{padding-left:6%;border-left:1px solid #66877d}
      .stats strong{display:block;font-size:clamp(50px,7vw,80px);font-weight:400;font-variant-numeric:lining-nums}
      .stats div+div strong{color:#ffcb83}
      figure svg{display:block;width:100%;height:100px;margin:26px 0 12px;border-bottom:5px solid #e8c89b;background:#ffffff0b}
      [role=alert]{padding:24px;color:#923219;border-left:4px solid;background:#f8e6d9}
      article{border-top:1px solid #bab9a9;margin-top:36px;padding:30px 0}
      p{margin:10px 0 18px}
      .row{gap:12px;margin:14px 0;font-variant-numeric:tabular-nums}
      .row span{width:64px}
      .row b{width:45px;text-align:right;font-size:20px}
      .row div{flex:1;display:flex;background:#e6e3d8}
      i{display:block;height:18px;background:#226557}
      i+i,.gain{background:#a64028}
      .gain{color:white;padding:7px 12px 14px;clip-path:polygon(0 0,100% 0,100% 100%,50% 84%,0 100%)}
      @media(max-width:800px){
        section,article{grid-template-columns:1fr;gap:24px}
        main{max-width:570px;margin:24px auto}
        h1{margin:14px 0 24px}
        label{margin-top:15px}
        figure{font-size:15px;padding:20px 5%}
        figure svg{height:74px;margin-top:18px}
        article{margin-top:24px;padding-top:24px}
        .stats strong{font-size:clamp(42px,12vw,63px)}
      }
    `}</style>
    <header>
      <svg width="37" height="32" viewBox="0 0 37 32" fill="currentColor" aria-hidden="true">
        <path d="M1 1h8v30H1zM11 6h7v25h-7zM20 5l8-2 8 26-8 2z"/>
        <path stroke="#f8f5ed" d="M1 6h8M1 9h8M11 27h7M21 10l10-3"/>
      </svg>ΒΙΒΛΙΟΔΕΤΕΙΟ
    </header>
    <h1>Χωρητικότητα ραφιού</h1>
    <section>
      <div>
        <div className="line"><h2>Διαστάσεις</h2>
          <button data-testid="reset" onClick={()=>{setX('237');setY('32');setZ(false)}}>Επαναφορά</button>
        </div>
        <label>
          <span className="line">Μήκος ραφιού <small>40–600 cm</small></span>
          <span className="field"><input data-testid="x" required type="number" step="1" min="40" max="600" value={x} aria-invalid={badX} onChange={e=>setX(e.target.value)}/>cm</span>
        </label>
        <label>
          <span className="line">Πάχος βιβλίου <small>5–120 mm</small></span>
          <span className="field"><input data-testid="y" required type="number" step="1" min="5" max="120" value={y} aria-invalid={badY} onChange={e=>setY(e.target.value)}/>mm</span>
        </label>
        <label className="check"><input data-testid="z" type="checkbox" checked={z} onChange={e=>setZ(e.target.checked)}/>Κράτησε 10% για μελλοντική χρήση</label>
      </div>
      {badX||badY?<div data-testid="error" role="alert">
        {badX&&'Δώσε ακέραιο μήκος από 40 έως 600 cm. '}
        {badY&&'Δώσε ακέραιο πάχος από 5 έως 120 mm.'}
      </div>:<figure aria-live="polite">
        <div className="stats">
          <div>Μέγιστος αριθμός βιβλίων<strong data-testid="main">{n}</strong></div>
          <div>Ωφέλιμο υπόλοιπο (mm)<strong data-testid="secondary">{usable%t}</strong></div>
        </div>
        <svg aria-hidden="true">
          <defs>
            <pattern id="books" width={5/n} height="1" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path fill="#ef875c" d="M0 10h18v90H0zM80 5h18v95H80z"/>
              <path fill="#f3d9a6" d="M20 18h18v82H20z"/>
              <path fill="#86bfa7" d="M40 1h18v99H40z"/>
              <path fill="#eab14c" d="M60 23h18v77H60z"/>
              <path stroke="#17332c" strokeWidth="3" d="M0 19h18M0 25h18M20 90h18M40 13h18M60 34h18M80 81h18M80 87h18"/>
            </pattern>
            <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse">
              <path stroke="#98b9ad" d="M0 9L9 0"/>
            </pattern>
          </defs>
          <rect width={n*t/(cm*10)*100+'%'} height="100%" fill="url(#books)"/>
          {z&&<rect x="90%" width="10%" height="100%" fill="url(#hatch)"/>}
        </svg>
        <figcaption><span>Βιβλία σε {n*t} από {usable} ωφέλιμα mm</span>{z&&<span>Εφεδρεία {cm} mm</span>}</figcaption>
      </figure>}
    </section>
    {!badX&&!badY&&<article data-testid="extra" aria-live="polite">
      {next>600?<div style={{gridColumn:'1/-1'}}>
        <h2>Όριο μήκους</h2>
        <p>Για ένα ακόμη βιβλίο χρειάζονται τουλάχιστον {next} cm. Το μέγιστο μήκος είναι 600 cm.</p>
      </div>:<>
        <div>
          <h2>Στα {next} cm {gain===1?'χωρά 1 ακόμη βιβλίο':'χωρούν '+gain+' ακόμη βιβλία'}</h2>
          <p>Στα {next-1} cm {missing===1?'λείπει':'λείπουν'} {missing} mm για το επόμενο βιβλίο.</p>
          <button onClick={()=>setX(String(next))}>Δοκίμασε το μήκος</button>
        </div>
        <div>
          <div className="line"><strong>Βιβλία ανά μήκος ραφιού</strong>
            <b className="gain">+{gain} {gain===1?'βιβλίο':'βιβλία'}</b>
          </div>
          {[[cm,n],[next,total]].map(([length,count])=><div key={length} className="row">
            <span>{length} cm</span>
            <div><i style={{width:100*n/total+'%'}}/>{count>n&&<i style={{flex:1}}/>}</div>
            <b>{count}</b>
          </div>)}
        </div>
      </>}
    </article>}
  </main>
}
