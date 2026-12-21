'use client'

import { useState } from 'react'

export default function Studio() {
  const [present, setPresent] = useState('37')
  const [limit, setLimit] = useState('8')
  const [teacher, setTeacher] = useState(false)
  const x = Number(present)
  const y = Number(limit)
  const badX = !Number.isInteger(x) || x < 3 || x > 240
  const badY = !Number.isInteger(y) || y < 2 || y > 24
  const invalid = badX || badY
  const capacity = y - Number(teacher)
  const groups = invalid ? 0 : Math.ceil(x / capacity)
  const larger = invalid ? 0 : x % groups
  const base = invalid ? 0 : Math.floor(x / groups)

  function reset() {
    setPresent('37')
    setLimit('8')
    setTeacher(false)
  }

  return <main lang="el">
    <style>{css}</style>
    <header>
      <div>
        <h1>Ομάδες χορωδίας</h1>
        <p>Μοίρασε δίκαια τους χορωδούς σε όσο το δυνατόν λιγότερες ομάδες.</p>
      </div>
      <svg viewBox="0 0 310 104" aria-hidden="true">
        {[0,1,2,3,4].map(i => <path key={i} d={`M2 ${20+i*10}c128 98 180 -68 306 0`} fill="none" stroke="#958d7e" />)}
        {[[42,70],[114,57],[183,66],[216,50],[276,30]].map(([a,b],i) =>
          <g key={a} transform={`translate(${a} ${b})`} fill={i===2 || i===3 ? '#c94726' : 'currentColor'}>
            <ellipse rx="11" ry="7.5" transform="rotate(-24)" />
            <path d="M7 0v-44h3V-2z"/>
          </g>)}
        <path d="M190 22l36 -16v9l-36 16z" fill="#c94726"/>
      </svg>
    </header>
    <div className="board">
      <section aria-label="Στοιχεία πρόβας">
        <div className="pair">
          <label>Παρόντες χορωδοί
            <input data-testid="x" type="number" required min={3} max={240} step={1} value={present}
              aria-invalid={badX} onChange={e => setPresent(e.target.value)}/>
          </label>
          <label>Όριο ατόμων ανά ομάδα
            <input data-testid="y" type="number" required min={2} max={24} step={1} value={limit}
              aria-invalid={badY} onChange={e => setLimit(e.target.value)}/>
          </label>
        </div>
        <div className="actions">
          <label>
            <input data-testid="z" type="checkbox" checked={teacher} onChange={e => setTeacher(e.target.checked)}/>
            Μία θέση για δάσκαλο ανά ομάδα
          </label>
          <button type="button" data-testid="reset" onClick={reset}><span aria-hidden="true">↺</span> Επαναφορά</button>
        </div>
      </section>
      <section className="summary" aria-label="Αποτελέσματα" aria-live="polite" aria-atomic="true">
        {invalid ? <div data-testid="error" role="alert">
          {badX && <p>Χορωδοί — δώσε ακέραιο από 3 έως 240.</p>}
          {badY && <p>Όριο ατόμων — δώσε ακέραιο από 2 έως 24.</p>}
        </div> : <>
          <div>Ελάχιστες ομάδες
            <strong data-testid="main">{groups}</strong>
            <small>Έως {capacity} {capacity === 1 ? 'χορωδός' : 'χορωδοί'} ανά ομάδα</small>
          </div>
          <div>Μεγαλύτερες ομάδες
            <strong data-testid="secondary">{larger}</strong>
            <small>{larger ? `${base+1} αντί για ${base} ανά ομάδα` : 'Όλες έχουν ίδιο μέγεθος'}</small>
          </div>
        </>}
      </section>
    </div>
    {!invalid && <section data-testid="extra">
      <h2>Σειρά εκφώνησης</h2>
      {capacity === 1 ? <p>Κάλεσε τους χορωδούς με τη σειρά που στέκονται, από το 1 έως το {x}.
        Με μία θέση για δάσκαλο μένει μόνο μία για χορωδό. Κάθε χορωδός μπαίνει στην ομάδα με τον ίδιο αριθμό.</p> : <>
        <p>Αρίθμησε τους χορωδούς από το 1 έως το {x} με τη σειρά που στέκονται. Κάλεσε κάθε αριθμό μία φορά.</p>
        <p>{larger
          ? 'Οι τονισμένες ομάδες παίρνουν από έναν επιπλέον χορωδό, ώστε η διαφορά να μένει στο ένα άτομο.'
          : `Ο χωρισμός είναι ακριβής, με ${base} χορωδούς σε κάθε ομάδα.`}</p>
      </>}
      <ol>
        {Array.from({ length: groups }, (_, i) => {
          const big = i < larger
          const size = base + Number(big)
          const first = 1 + i * base + Math.min(i, larger)
          return <li key={i} className={big ? 'big' : ''}>
            <b>Ομάδα {i+1}</b>
            <div className="range">{first}{size > 1 && `–${first+size-1}`}</div>
            <div className="voices" aria-hidden="true">
              {Array.from({ length: size }, (_, j) => <i key={j}/>)}
            </div>
            {size} {size === 1 ? 'χορωδός' : 'χορωδοί'}
          </li>
        })}
      </ol>
    </section>}
  </main>
}

const css = `
body{background:#f8f6ef;color:#162f38;font:16px/1.5 Arial,sans-serif}
main{width:min(1112px,92%);margin:clamp(24px,6vh,72px) auto}
header,.actions,.summary,.actions label,.pair{display:flex;align-items:center}
header,.actions{justify-content:space-between;gap:12px}
header svg{width:28%;flex:none;overflow:visible}
h1,h2,.range{font:normal clamp(31px,5.3vw,64px)/1.14 Georgia,serif;letter-spacing:-.035em;margin:0 0 8px}
h2{font-size:clamp(26px,3vw,36px)}
p{margin:0;color:#465956}
.board{display:grid;grid-template-columns:1.15fr 1fr;border-radius:12px;overflow:hidden;background:white;box-shadow:0 2px 6px #172f3814;margin:32px 0 40px}
.board section{padding:32px}
.pair{gap:20px;align-items:end}
.pair label{flex:1;min-width:0;font-weight:bold}
input[type=number]{display:block;border:1px solid #859593;border-radius:6px;padding:8px 12px;width:100%;margin-top:8px;font:bold 26px Arial;color:inherit}
input[aria-invalid=true]{border:2px solid #be4024}
.actions{margin-top:20px;flex-wrap:wrap;font-size:15px}
.actions label{gap:10px;cursor:pointer;min-height:40px}
input[type=checkbox]{width:22px;height:22px;margin:0;accent-color:#b23918;flex:none}
button{cursor:pointer;border:none;background:none;color:inherit;font:inherit;font-weight:bold;padding:4px}
button:hover{text-decoration:underline}
button span{font-size:22px;vertical-align:middle}
:focus-visible{outline:3px solid #14799a;outline-offset:3px}
.summary{background:#163943;color:white;text-align:center;font-weight:bold}
.summary>div{flex:1}
.summary>div+div{border-left:1px solid #72888a}
.summary p,strong[data-testid=secondary]{color:#ffb48e}
strong{display:block;font:normal 68px/1.15 Georgia,serif}
small{font-size:14px;color:#d9e8e4;font-weight:normal}
ol{padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:16px;margin:24px 0;list-style:none}
li{container-type:inline-size;background:white;border:1px solid #d5dad4;border-top:4px solid #aebdb9;border-radius:6px;padding:20px;font-size:15px;break-inside:avoid}
.big{background:#ffeadc;color:#943318;border-color:#e7b6a3;border-top-color:#c94726}
.big b:after{content:' +1';float:right}
.range{margin:8px 0 16px;font-size:min(24cqw,42px)}
.voices{display:flex;flex-wrap:wrap;gap:6px 4px;margin-bottom:8px;max-width:126px}
i,i:before{display:block;background:currentColor}
i{width:12px;height:7px;border-radius:8px 8px 1px 1px;margin-top:9px}
i:before{content:'';width:7px;height:7px;transform:translate(2.5px,-9px);border-radius:50%}
@media(max-width:980px){
.board{grid-template-columns:1fr}
.board section{padding:20px}
.summary{align-items:stretch}
}
@media(max-width:580px){
header svg{display:none}
.board{margin:20px 0 28px}
.board section{padding:16px}
.pair{gap:12px;font-size:15px}
.summary{font-size:15px}
.summary>div{padding:0 6px}
strong{font-size:48px}
ol{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
li{padding:12px;font-size:14px}
.voices{gap:4px 2px}
}
@media(max-width:359px){.big b:after{float:none}}
`
