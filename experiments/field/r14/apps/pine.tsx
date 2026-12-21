'use client'

import { useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')
const time = (m: number) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`
const minutes = (m: number) => `${m} ${m === 1 ? 'λεπτό' : 'λεπτά'}`

function Dial({ start, length, double }: { start: number, length: number, double: boolean }) {
  const end = start + (double ? 2 * length + 15 : length)
  const rotate = (m: number) => `rotate(${m / 2} 100 100)`
  return <svg viewBox="0 0 200 200" aria-hidden="true">
    {Array.from({ length: 60 }, (_, i) =>
      <path key={i} transform={rotate(i * 12)} d={i % 5 ? 'M100 6v5' : 'M100 4v11'}
        stroke={i % 5 ? '#85817c' : '#fff5e3'} strokeWidth={i % 5 ? 1 : 2} />)}
    <g fill="#e8e2d6" fontSize="16" textAnchor="middle">
      <text x="100" y="52">12</text><text x="155" y="106">3</text>
      <text x="100" y="162">6</text><text x="45" y="106">9</text>
    </g>
    <g fill="none" strokeWidth="9">
      <circle cx="100" cy="100" r="74" stroke="#42413e" />
      {double && <circle cx="100" cy="100" r="74" stroke="white" pathLength="720"
        transform={rotate(start + length - 180)} strokeDasharray="15 720" />}
      {(double ? [start, start + length + 15] : [start]).map(m =>
        <circle key={m} cx="100" cy="100" r="74" stroke="var(--sun)" pathLength="720"
          transform={rotate(m - 180)} strokeDasharray={`${length} 720`} />)}
    </g>
    <path d="M100 100V26" transform={rotate(start)} stroke="#fff" strokeDasharray="3 4" />
    <path d="M100 100V26" transform={rotate(end)} stroke="var(--sun)" strokeWidth="2" />
    <circle cx="100" cy="26" r="6" transform={rotate(end)} fill="var(--sun)" stroke="#191918" strokeWidth="2"/>
    <circle cx="100" cy="100" r="5" fill="#fff" />
  </svg>
}

export default function Studio() {
  const [start, setStart] = useState('1050')
  const [duration, setDuration] = useState('75')
  const [double, setDouble] = useState(false)
  const x = Number(start), y = Number(duration)
  const badStart = !start || !Number.isInteger(x) || x < 0 || x > 1439
  const badDuration = !Number.isInteger(y) || y < 1 || y > 180
  const count = double ? 2 : 1
  const gap = double ? 15 : 0
  const total = count * y + gap
  const end = x + total
  const remaining = 1439 - x
  const limit = Math.min(180, Math.floor((remaining - gap) / count))
  const delta = limit - y
  const action = delta > 0 ? 'Παράτεινε' : 'Μείωσε'
  const shot = double ? 'κάθε λήψη' : 'τη λήψη'

  return <main className="studio" lang="el">
    <style>{`
      .studio{--ink:#1e1e1b;--sun:#ff9b54;--muted:#615e57;--rule:#c9c4b8;
        background:#f4f1e8;color:var(--ink);font:16px/1.45 Arial,sans-serif;
        font-variant-numeric:tabular-nums;min-height:100svh;padding:clamp(16px,6vw,88px) 12px}
      .studio article{max-width:980px;margin:auto}
      .studio header,.studio label,.studio .face,.studio .line{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .studio header{border-bottom:2px solid;padding-bottom:12px;font-weight:bold;flex-wrap:wrap}
      .studio header span,.studio .toggle{display:flex;gap:12px;align-items:center;justify-content:start}
      .studio header svg{width:36px;flex-shrink:0}
      .studio button{font:inherit;font-size:14px;border:1px solid;border-radius:4px;
        color:inherit;background:none;cursor:pointer;padding:10px 12px;margin-left:auto;min-height:44px}
      .studio button:hover{background:#e2ded1}
      .studio :focus-visible{outline:3px solid #1853bb;outline-offset:3px}
      .studio h1{margin:28px 0;font-size:clamp(30px,5vw,52px);letter-spacing:-.045em;line-height:1.1;text-wrap:balance}
      .studio .layout{display:grid;gap:24px;grid-template-columns:minmax(0,1fr)}
      .studio label{font-weight:bold;font-size:17px}
      .studio label[for=start] span{font:700 19px/1.2 monospace}
      .studio small{display:block;color:var(--muted);font:14px/1.45 Arial,sans-serif;margin:4px 0 12px}
      .studio input[type=number]{background:#fffcf5;color:inherit;width:100%;border:1px solid #837e73;
        padding:8px 12px;border-radius:4px;font:bold 24px/1.3 monospace;margin-bottom:20px}
      .studio input[aria-invalid=true]{border:2px solid #ab2d10}
      .studio .toggle{cursor:pointer;border-top:1px solid var(--rule);padding-top:16px}
      .studio .toggle small{margin-bottom:0}
      .studio input[type=checkbox]{width:24px;height:24px;flex:none;margin:0;accent-color:var(--ink)}
      .studio .screen{background:var(--ink);color:#fffaf0;padding:clamp(16px,3vw,32px);border-radius:8px 8px 0 0}
      .studio .face svg{width:42%;max-width:200px;min-width:0}
      .studio .face strong{display:block;font:bold clamp(44px,12vw,80px)/1.15 Arial;letter-spacing:-.04em;color:var(--sun);
        font-variant-numeric:tabular-nums;margin:4px 0}
      .studio .line{border-top:1px solid #595850;margin-top:16px;padding-top:16px;flex-wrap:wrap;font-size:15px;gap:4px 16px}
      .studio .line b{color:var(--sun);font-size:18px}
      .studio .advice{background:var(--sun);border-radius:0 0 8px 8px;padding:20px clamp(16px,3vw,32px)}
      .studio h2{font-size:20px;margin:0 0 8px}
      .studio p{margin:0;text-wrap:pretty;line-height:1.5}
      .studio .reason{margin-top:12px;font-size:14px;border-top:1px solid #1e1e1b66;padding-top:12px}
      .studio .error{border-left:4px solid #a43515;padding:20px;color:#802408;background:#ffe4d2}
      @media(max-width:480px){
        .studio{padding-top:16px}
        .studio header,.studio header span{gap:8px}
        .studio header span{font-size:14px;flex:1}
        .studio button{padding-inline:8px}
        .studio h1{margin:20px 0}
        .studio small{margin-bottom:8px}
        .studio input[type=number]{margin-bottom:16px}
        .studio .layout{gap:16px}
      }
      @media(min-width:740px){
        .studio{padding-inline:32px}
        .studio .layout{grid-template-columns:33% 1fr;gap:5%}
        .studio .face strong{font-size:clamp(56px,7vw,80px)}
      }
    `}</style>
    <article>
      <header>
        <span><svg viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="18" fill="var(--sun)" />
          {[0,60,120,180,240,300].map(a =>
            <path key={a} transform={`rotate(${a} 18 18)`} d="M18 11L31 11A15 15 0 0 0 14 3.6Z" fill="currentColor"/>)}
        </svg>Φωτογραφικό εργαστήριο</span>
        <button data-testid="reset" onClick={() => {
          setStart('1050')
          setDuration('75')
          setDouble(false)
        }}>Επαναφορά</button>
      </header>
      <h1>Πρόγραμμα λήψεων</h1>
      <div className="layout">
        <div>
          <label htmlFor="start">Έναρξη <span>{badStart ? '—' : time(x)}</span></label>
          <small id="startHint">Λεπτά μετά τις 00:00 · 0 έως 1439</small>
          <input id="start" type="number" data-testid="x" min={0} max={1439} value={start}
            aria-describedby="startHint" aria-invalid={badStart} onChange={e => setStart(e.target.value)} />
          <label htmlFor="length">Διάρκεια ανά λήψη</label>
          <small id="lengthHint">Από 1 έως 180 λεπτά</small>
          <input id="length" type="number" data-testid="y" min={1} max={180} value={duration}
            aria-describedby="lengthHint" aria-invalid={badDuration} onChange={e => setDuration(e.target.value)} />
          <label className="toggle">
            <input type="checkbox" data-testid="z" checked={double} onChange={e => setDouble(e.target.checked)} />
            <span>Δεύτερη λήψη<small>Ίδια διάρκεια μετά από 15 λεπτά αλλαγής</small></span>
          </label>
        </div>
        <section aria-live="polite" aria-atomic="true">
          {badStart || badDuration ? <p data-testid="error" className="error">
            {badStart && 'Για την έναρξη γράψε ακέραιο από 0 έως 1439. '}
            {badDuration && 'Για τη διάρκεια γράψε ακέραιο από 1 έως 180.'}
          </p> : <>
            <div className="screen">
              <div className="face">
                <div>Ώρα λήξης<strong data-testid="main">{time(end)}</strong>
                  {end >= 1440 ? 'Επόμενη ημέρα' : 'Ίδια ημέρα'}
                </div>
                <Dial start={x} length={y} double={double} />
              </div>
              <div className="line">
                <span>{double && `${y} + 15 + ${y} = `}{minutes(total)} συνολικά</span>
                <span>Αλλαγή ημέρας <b data-testid="secondary">{Number(end >= 1440)}</b></span>
              </div>
            </div>
            <div className="advice">
              <h2>Για λήξη έως τις 23:59</h2>
              <p data-testid="extra">
                {limit < 1 ? <>
                  Δεν χωρά ούτε 1 λεπτό ανά λήψη. Ξεκίνα {minutes(end - 1439)} νωρίτερα,
                  στις {time(1439 - total)}, για να κρατήσεις {minutes(y)} ανά λήψη και να τελειώσεις στις 23:59.
                </> : <>
                  {delta ? `${action} ${shot} κατά ${minutes(Math.abs(delta))}. ` : 'Είσαι ήδη στο όριο. '}
                  Με τη μέγιστη διάρκεια, <b>{minutes(limit)} ανά λήψη</b>, τελειώνεις στις <b>{time(x + count * limit + gap)}</b>.
                </>}
              </p>
              <p className="reason">
                Διαθέσιμος χρόνος έως τις 23:59 · {minutes(remaining)}.
                {double && (limit < 1
                  ? ' Χρειάζεσαι τουλάχιστον 17 λεπτά, 15 για την αλλαγή και 1 για κάθε λήψη.'
                  : ` Μετά την αλλαγή των 15 λεπτών απομένουν ${remaining - gap} λεπτά για δύο ίσες λήψεις.`)}
                {double && limit > 0 && limit < 180 && (remaining - gap) % 2 === 1 && ' Το 1 λεπτό που περισσεύει δεν μοιράζεται.'}
                {limit === 180 && ' Το ανώτατο όριο είναι 180 λεπτά ανά λήψη.'}
              </p>
            </div>
          </>}
        </section>
      </div>
    </article>
  </main>
}
