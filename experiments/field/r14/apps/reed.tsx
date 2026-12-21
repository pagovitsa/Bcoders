'use client'

import { useState } from 'react'

const clock = (m: number) =>
  [Math.floor(m / 60) % 24, m % 60].map(n => String(n).padStart(2, '0')).join(':')
const minutes = (m: number) => m === 1 ? '1 λεπτό' : m + ' λεπτά'

function Schedule({ start, length, second }: { start: number, length: number, second: boolean }) {
  const duration = second ? 2 * length + 15 : length
  const end = start + duration
  const latest = 1439 - duration
  const spare = latest - start
  const next = end >= 1440
  const angle = (m: number) => `rotate(${m / 4})`

  return <>
    <div className="exposure">
      <div>
        <h2>Ώρα λήξης</h2>
        <strong data-testid="main">{clock(end)}</strong>
        <div>{next ? 'Επόμενη ημέρα' : 'Ίδια ημέρα'} · +<span data-testid="secondary">{Number(next)}</span></div>
      </div>
      <svg viewBox="-112 -112 224 224" role="img" aria-label={`Στο 24ωρο, από τις ${clock(start)} έως τις ${clock(end)}`}>
        <circle r="77" fill="none" stroke="#424644" strokeWidth="14"/>
        {Array.from({ length: 96 }, (_, i) =>
          <path key={i} transform={angle(i*15)} d={i%4 ? 'M0 -88v-4' : 'M0 -88v-10'} stroke={i%4 ? '#868c86' : '#fff'}/>)}
        <g fill="#e1e4dc" textAnchor="middle" fontSize="16">
          <text y="-47">00</text><text x="52" y="6">06</text>
          <text y="58">12</text><text x="-52" y="6">18</text>
        </g>
        <g fill="none" stroke="var(--sun)" strokeWidth="14">
          <circle r="77" pathLength="1440" transform={angle(start-360)} strokeDasharray={length+' 1440'}/>
          {second && <>
            <circle r="77" pathLength="1440" transform={angle(start+length-360)} stroke="white" strokeDasharray="15 1440"/>
            <circle r="77" pathLength="1440" transform={angle(start+length+15-360)} strokeDasharray={length+' 1440'}/>
          </>}
        </g>
        <path d="M0 0V-75" stroke="var(--sun)" strokeWidth="2" transform={angle(end)}/>
        <circle r="5" fill="var(--sun)"/>
        <circle cy="-77" r="5" fill="#222" stroke="white" strokeWidth="2" transform={angle(start)}/>
      </svg>
    </div>
    <div className="shots">
      <div><span>{second ? 'Πρώτη λήψη' : 'Λήψη'}</span>{clock(start)} – {clock(start+length)}</div>
      {second && <>
        <div><span>Αλλαγή · 15 λεπτά</span>{clock(start+length)} – {clock(start+length+15)}</div>
        <div><span>Δεύτερη λήψη</span>{clock(start+length+15)} – {clock(end)}</div>
      </>}
      <div><b>Σύνολο</b><b>{minutes(duration)}</b></div>
    </div>
    <section className="limit">
      <h2>Περιθώριο μέχρι τις 23:59</h2>
      <p data-testid="extra">{spare > 0
        ? `Έχεις ${minutes(spare)} για παράταση συνολικά. Με διάρκεια ${minutes(duration)} μπορείς να ξεκινήσεις έως τις ${clock(latest)}.`
        : spare < 0
          ? `Ξεκίνα ${minutes(-spare)} νωρίτερα, στις ${clock(latest)}, για να τελειώσεις στις 23:59 χωρίς να συντομεύσεις ${second ? 'τις δύο λήψεις' : 'τη λήψη'}.`
          : `Στις ${clock(latest)} ξεκινάς την τελευταία δυνατή στιγμή. Απομένουν 0 λεπτά παράτασης. Ακόμη 1 λεπτό φέρνει τη λήξη στις 00:00.`}</p>
    </section>
  </>
}

export default function Studio() {
  const [x, setX] = useState('1050')
  const [y, setY] = useState('75')
  const [second, setSecond] = useState(false)
  const start = Number(x), length = Number(y)
  const badStart = !x || !Number.isInteger(start) || start < 0 || start > 1439
  const badLength = !y || !Number.isInteger(length) || length < 1 || length > 180

  return <main className="studio" lang="el">
    <style>{styles}</style>
    <div className="desk">
      <header>
        <svg width="32" height="32" viewBox="-16 -16 32 32" aria-hidden="true">
          {[0,60,120,180,240,300].map(a =>
            <path key={a} transform={`rotate(${a})`} d="M-1 -15A15 15 0 0 1 12 -9L-4 -1Z" fill="currentColor"/>)}
        </svg>
        Φωτογραφικό εργαστήριο
      </header>
      <div className="layout">
        <section className="settings">
          <h1>Πρόγραμμα λήψεων</h1>
          <label>Έναρξη σε λεπτά από τις 00:00
            <span className="entry">
              <input data-testid="x" type="number" min="0" max="1439" step="1" value={x} aria-invalid={badStart} onChange={e => setX(e.target.value)}/>
              <b>{badStart ? '0–1439' : clock(start)}</b>
            </span>
          </label>
          <label>Διάρκεια κάθε λήψης
            <span className="entry">
              <input data-testid="y" type="number" min="1" max="180" step="1" value={y} aria-invalid={badLength} onChange={e => setY(e.target.value)}/>
              <b>{badLength ? '1–180' : length === 1 ? 'λεπτό' : 'λεπτά'}</b>
            </span>
          </label>
          <label className="twice">
            <input data-testid="z" type="checkbox" checked={second} onChange={e => setSecond(e.target.checked)}/>
            <span>Δεύτερη λήψη<small>Με 15 λεπτά για αλλαγή ανάμεσα στις λήψεις</small></span>
          </label>
          <button data-testid="reset" type="button" onClick={() => {setX('1050'); setY('75'); setSecond(false)}}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M3 2v6h6M3 8a7 7 0 1 1 1 7"/>
            </svg>Επαναφορά
          </button>
        </section>
        <div className="meter" aria-live="polite">
          {badStart || badLength ? <div data-testid="error" className="limit error">
            <h2>Έλεγξε τις τιμές</h2>
            {badStart && <p>Για την έναρξη γράψε ακέραιο από 0 έως 1439.</p>}
            {badLength && <p>Για τη διάρκεια γράψε ακέραιο από 1 έως 180.</p>}
          </div> : <Schedule start={start} length={length} second={second}/>}
        </div>
      </div>
    </div>
  </main>
}

const styles = `
.studio{--ink:#1d211f;--sun:#ffb459;--line:#c8c8bc;background:#f5f4ec;color:var(--ink);font:16px/1.45 Arial,sans-serif;min-height:100vh;padding:clamp(16px,5vw,80px);font-variant-numeric:tabular-nums}
.studio .desk{max-width:1060px;margin:auto}
.studio header,.studio button,.studio .twice,.studio .exposure,.studio .shots div{display:flex;align-items:center;gap:12px}
.studio header{font-weight:bold;letter-spacing:-.02em;border-bottom:1px solid var(--ink);padding-bottom:16px}
.studio .layout{display:grid;grid-template-columns:4fr 6fr;gap:clamp(24px,6vw,80px);margin-top:clamp(20px,4vw,56px);align-items:start}
.studio h1{font-size:clamp(30px,3.8vw,48px);line-height:1.04;letter-spacing:-.045em;margin:0 0 32px;text-wrap:balance}
.studio h2{margin:0;font-size:18px;line-height:1.3}
.studio label{display:block;font-weight:600;margin-bottom:20px;cursor:pointer}
.studio .entry{display:flex;align-items:center;position:relative;margin-top:8px}
.studio input[type=number]{background:#fffefa;width:100%;min-width:0;padding:12px 104px 12px 16px;font:bold 22px Arial;font-variant-numeric:tabular-nums;color:inherit;border:1px solid #71766e;border-radius:6px}
.studio input[aria-invalid=true]{border:2px solid #a13217}
.studio .entry b{position:absolute;right:16px;font-weight:600;pointer-events:none}
.studio input[aria-invalid=true]+b{color:#963015}
.studio .twice{align-items:flex-start;padding:20px 0;border-block:1px solid var(--line);margin-bottom:12px}
.studio small{display:block;font-size:14px;color:#50564e;font-weight:400;margin-top:4px}
.studio input[type=checkbox]{width:22px;height:22px;accent-color:var(--ink);cursor:pointer;flex:none;margin:0}
.studio button{border:0;background:none;color:inherit;cursor:pointer;font:inherit;min-height:44px;padding:0 8px}
.studio button:hover{text-decoration:underline}
.studio :focus-visible{outline:3px solid #006e9d;outline-offset:3px}
.studio .meter{--pad:clamp(16px,3vw,40px);background:var(--ink);color:#fffefa;border-radius:12px;overflow:hidden}
.studio .exposure,.studio .shots div{justify-content:space-between}
.studio .exposure{padding:var(--pad);gap:4px}
.studio .exposure svg{width:42%;max-width:210px;min-width:0}
.studio .exposure h2{color:#d8dbd5;font-size:16px}
.studio .exposure strong{color:var(--sun);display:block;font-size:clamp(56px,6vw,84px);line-height:1.1;margin-block:4px;letter-spacing:-.05em}
.studio .shots{padding:0 var(--pad) var(--pad)}
.studio .shots div{padding:10px 0;border-top:1px solid #50564f;flex-wrap:wrap;gap:4px 12px}
.studio .shots div:last-child{padding-bottom:0;border-color:#92998f;color:var(--sun)}
.studio .shots span{color:#d8dbd5}
.studio .limit{background:var(--sun);color:var(--ink);padding:24px var(--pad)}
.studio .limit p{margin:8px 0 0;line-height:1.5;text-wrap:pretty}
.studio .error{background:#ffe5d4;color:#752911}
@media(max-width:820px){
  .studio .layout{grid-template-columns:100%;gap:16px}
  .studio .desk{max-width:560px}
  .studio h1{margin-bottom:20px}
  .studio label{margin-bottom:12px}
  .studio .twice{padding:12px 0;margin:0}
  .studio .exposure strong{font-size:clamp(44px,14vw,76px)}
  .studio .shots,.studio .exposure{font-size:14px}
}
@media(max-width:400px){
  .studio header{padding-bottom:12px}
  .studio .exposure{flex-wrap:wrap}
  .studio .exposure svg{width:40%}
  .studio .limit{padding-block:16px}
  .studio .shots div{padding-block:8px}
}
`
