'use client'

import { useState } from 'react'

function time(minutes: number) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return pad(Math.floor(minutes / 60) % 24) + ':' + pad(minutes % 60)
}

function duration(n: number) {
  return n === 1 ? '1 λεπτό' : n + ' λεπτά'
}

function schedule(start: number, length: number, second: boolean) {
  const count = second ? 2 : 1
  const gap = second ? 15 : 0
  const total = length * count + gap
  const finish = start + total
  const limit = Math.min(180, Math.floor((1439 - start - gap) / count))
  const delta = limit - length
  const each = second ? 'κάθε λήψη' : 'τη λήψη'
  let tip: string
  if (limit < 1) {
    tip = 'Δεν χωρά ούτε 1 λεπτό ανά λήψη' + (second ? ' μαζί με την αλλαγή των 15 λεπτών' : '') +
      '. Ξεκίνα ' + duration(finish - 1439) + ' νωρίτερα, στις ' + time(1439 - total) +
      ', για να κρατήσεις τα ίδια χρονικά διαστήματα και να τελειώσεις στις 23:59.'
  } else {
    const change = delta === 0 ? 'Δεν υπάρχει περιθώριο παράτασης. ' :
      (delta > 0 ? 'Μπορείς να παρατείνεις ' : 'Συντόμευσε ') + each + ' κατά ' + duration(Math.abs(delta)) + '. '
    const reason = limit === 180 ? 'Το ανώτατο όριο διάρκειας είναι 180 λεπτά ανά λήψη.' :
      'Με όριο τις 23:59 έχεις έως ' + duration(limit) + ' ανά λήψη.'
    tip = change + reason + ' Στη μέγιστη διάρκεια τελειώνεις στις ' + time(start + count * limit + gap) +
      (second ? ', μαζί με την αλλαγή των 15 λεπτών.' : '.')
  }
  return { total, finish, tip }
}

function Dial({ start, length, finish }: { start: number, length: number, finish: number }) {
  const arc = (at: number, minutes: number, color: string) => (
    <circle r="74" transform={`rotate(${at / 2 - 90})`} pathLength="720"
      strokeDasharray={minutes + ' 720'} strokeWidth="13" stroke={color} fill="none" />
  )
  return <svg className="dial" aria-hidden="true" viewBox="-100 -100 200 200">
    <circle r="74" fill="none" stroke="#424644" strokeWidth="13" />
    {arc(start, length, 'var(--light)')}
    {finish > start + length && <>
      {arc(start + length, 15, '#f9f5e9')}
      {arc(start + length + 15, length, 'var(--light)')}
    </>}
    {Array.from({ length: 60 }, (_, i) =>
      <path key={i} d={i % 5 ? 'M0 -87v4' : 'M0 -93v10'} transform={`rotate(${6*i})`}
        stroke={i % 5 ? '#868984' : '#fff'} strokeWidth={i % 5 ? 1 : 2} />
    )}
    <g textAnchor="middle" fill="currentColor" fontSize="16">
      <text y="-43">12</text><text x="49" y="6">3</text>
      <text y="55">6</text><text x="-49" y="6">9</text>
    </g>
    <path d="M0 0V-74" stroke="var(--light)" strokeWidth="2"
      transform={`rotate(${finish / 2})`} />
    <circle r="5" fill="var(--light)" />
  </svg>
}

export default function ShootPlanner() {
  const [offset, setOffset] = useState('1050')
  const [minutes, setMinutes] = useState('75')
  const [second, setSecond] = useState(false)
  const start = Number(offset)
  const length = Number(minutes)
  const startOk = offset !== '' && Number.isInteger(start) && start >= 0 && start <= 1439
  const lengthOk = Number.isInteger(length) && length >= 1 && length <= 180
  const result = startOk && lengthOk ? schedule(start, length, second) : null

  return <main className="shoot" lang="el">
    <style>{styles}</style>
    <div className="sheet">
      <header>
        <div className="brand">
          <svg width="30" height="30" viewBox="-15 -15 30 30" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) =>
              <path key={i} transform={`rotate(${60*i})`} d="M-11 -8Q-6 -15 4 -13L-2 -3.2Z" fill="currentColor" />
            )}
          </svg>
          Φωτογραφικό εργαστήριο
        </div>
        <button type="button" data-testid="reset" onClick={() => {
          setOffset('1050')
          setMinutes('75')
          setSecond(false)
        }}>↺ Επαναφορά</button>
      </header>
      <h1>Πλάνο λήψεων</h1>
      <div className="desk">
        <div className="controls">
          <div>
            <label htmlFor="shoot-start">Έναρξη σε λεπτά από τις 00:00</label>
            <div className="start">
              <input id="shoot-start" data-testid="x" type="number" min="0" max="1439" required value={offset}
                aria-invalid={!startOk} onChange={e => setOffset(e.target.value)} />
              {startOk && <time>{time(start)}</time>}
            </div>
          </div>
          <label>Λεπτά ανά λήψη
            <input data-testid="y" type="number" min="1" max="180" required value={minutes}
              aria-invalid={!lengthOk} onChange={e => setMinutes(e.target.value)} />
          </label>
          <label className="second">
            <input type="checkbox" data-testid="z" checked={second} onChange={e => setSecond(e.target.checked)} />
            <span>Δεύτερη λήψη<small>Με 15 λεπτά για αλλαγή</small></span>
          </label>
        </div>
        <div className="results" role="status" aria-atomic="true">
          {result ? <>
            <div className="readout">
              <div>
                <h2>Ώρα λήξης</h2>
                <strong data-testid="main">{time(result.finish)}</strong>
                <div className={result.finish >= 1440 ? 'tomorrow' : ''}>
                  {result.finish >= 1440 ? 'Επόμενη μέρα' : 'Ίδια μέρα'} · +<b data-testid="secondary">{Math.floor(result.finish / 1440)}</b>
                </div>
              </div>
              <Dial start={start} length={length} finish={result.finish} />
            </div>
            <div className="strip">
              <span>Συνολική διάρκεια</span>
              <span>{second && `2 × ${length} + 15 = `}{duration(result.total)}</span>
            </div>
            <div className="tip">
              <h2>Για λήξη έως τις 23:59</h2>
              <p data-testid="extra">{result.tip}</p>
            </div>
          </> : <div data-testid="error">
            <h2>Συμπλήρωσε ακέραιες τιμές</h2>
            {!startOk && <p>Δώσε έναρξη από 0 έως 1439 λεπτά μετά τις 00:00.</p>}
            {!lengthOk && <p>Δώσε διάρκεια από 1 έως 180 λεπτά ανά λήψη.</p>}
          </div>}
        </div>
      </div>
    </div>
  </main>
}

const styles = `
.shoot {
  --paper:#f4f3ec; --ink:#212524; --light:#ffb16d; --line:#b8bbb2;
  background:var(--paper); color:var(--ink); min-height:100svh;
  font:16px/1.45 Arial,sans-serif; font-variant-numeric:tabular-nums;
  padding:clamp(16px,5vw,72px); display:grid; align-items:center;
}
.shoot .sheet {width:min(100%,1000px);min-width:0;margin:auto}
.shoot :is(header,.brand,.readout,.strip,.second) {display:flex;align-items:center;justify-content:space-between;gap:12px}
.shoot header {border-bottom:1px solid var(--ink);padding-bottom:12px;flex-wrap:wrap}
.shoot .brand {font-size:14px;font-weight:bold}
.shoot button {font:inherit;background:none;border:1px solid var(--line);border-radius:4px;padding:8px 14px;cursor:pointer;min-height:44px}
.shoot button:hover {background:var(--ink);color:var(--paper)}
.shoot h1 {font:normal clamp(38px,6vw,72px)/1.08 Georgia,serif;letter-spacing:-.045em;margin:28px 0}
.shoot .desk {display:grid;grid-template-columns:34% 1fr;gap:5%}
.shoot .controls {display:grid;gap:24px;align-content:start;padding-top:12px}
.shoot .controls > * {min-width:0}
.shoot .start {display:flex;align-items:center;gap:12px}
.shoot .start input {min-width:0}
.shoot time {margin-top:8px;font-size:23px;font-weight:bold}
.shoot .tomorrow {color:var(--light);font-weight:bold;font-size:15px}
.shoot label {font-weight:bold;display:block}
.shoot input[type=number] {display:block;width:100%;margin-top:8px;padding:12px;font:26px monospace;background:#fff;color:inherit;border:1px solid #878a83;border-radius:4px}
.shoot input[aria-invalid=true] {border:2px solid #ac301a}
.shoot :focus-visible {outline:3px solid #136a93;outline-offset:3px}
.shoot .second {justify-content:start;cursor:pointer;border-top:1px solid var(--line);padding-top:20px}
.shoot input[type=checkbox] {width:24px;height:24px;accent-color:var(--ink);margin:0;cursor:pointer}
.shoot small {display:block;font-weight:normal;color:#505450;font-size:15px}
.shoot .results {--pad:clamp(16px,3vw,36px);background:var(--ink);color:var(--paper);border-radius:6px;overflow:hidden}
.shoot .readout {padding:var(--pad);gap:4px}
.shoot .dial {width:40%;max-width:210px}
.shoot h2 {font-size:18px;margin:0;line-height:1.3}
.shoot strong {display:block;font:normal clamp(52px,7vw,92px)/1.25 Arial,sans-serif;letter-spacing:-.055em;color:var(--light)}
.shoot .strip {border-top:1px solid #545856;margin:0 var(--pad);padding:16px 0;flex-wrap:wrap;font-size:15px}
.shoot .tip {background:var(--light);color:var(--ink);padding:24px var(--pad)}
.shoot p {margin:8px 0 0;line-height:1.55}
.shoot [data-testid=error] {padding:var(--pad)}
.shoot [data-testid=error] h2 {color:var(--light)}
@media(max-width:740px) {
  .shoot .brand {flex:1;justify-content:start;gap:8px;font-size:13px}
  .shoot .brand svg {flex:none}
  .shoot button {font-size:14px;padding:8px}
  .shoot .desk {grid-template-columns:100%;gap:20px}
  .shoot .controls {gap:16px;padding:0}
  .shoot h1 {margin:20px 0}
  .shoot .second {padding-top:12px}
  .shoot strong {font-size:clamp(48px,14vw,80px)}
  .shoot .dial {max-width:144px}
  .shoot .strip {gap:6px}
  .shoot .tip {padding-block:18px}
}
`
