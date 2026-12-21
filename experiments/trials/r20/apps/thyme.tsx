'use client'

import { useState } from 'react'

function Choir() {
  return <svg viewBox="0 0 310 160" aria-hidden="true">
    <path d="M2 91Q130 -4 307 44M2 102Q130 7 307 55M2 113Q130 18 307 66M2 124Q130 29 307 77M2 135Q130 40 307 88" fill="none" stroke="#516277"/>
    <path fill="#ffc15c" d="M32 46v-24l31-8v29a8 6 -20 1 1-3-6V23l-25 6v23a8 6 -20 1 1-3-6M278 81V55q17 6 11 19 0-7-8-9v20a8 6 -20 1 1-3-4"/>
    {['#f5aa7d','#cd754e','#ffd6ab'].map((skin,i) =>
      <g key={skin} transform={`translate(${84+i*75} ${[83,54,93][i]})`}>
        <path fill={['#8fbdba','#ff714b','#ffc15c'][i]} d="M-51 108V80a51 51 0 0 1 102 0v28"/>
        <g transform={`rotate(${i===2?14:-13})`}>
          <circle r="35" cy="-2" fill="#0b1528"/>
          <rect x="-24" y="-25" width="48" height="62" rx="23" fill={skin}/>
          <path d="M-29 -2Q-8 -4 0 -21Q5 -8 29 -6A30 30 0 0 0-29 -2" fill="#0b1528"/>
          <path stroke="#18283b" strokeWidth="2.5" fill="none" d="M-17 3q5 -7 10 0M5 3q5 -7 10 0"/>
          <ellipse cy="18" rx="6" ry="9" fill="#541e25"/>
        </g>
        <path fill="#fff9e8" stroke="#142438" strokeWidth="2" d="M0 113l-36-13-7-42L0 71l43-13-7 42zM0 71v42"/>
      </g>)}
  </svg>
}

export default function Studio() {
  const [present, setPresent] = useState('37')
  const [limit, setLimit] = useState('8')
  const [teacher, setTeacher] = useState(false)
  const x = Number(present), y = Number(limit)
  const badX = !Number.isInteger(x) || x < 3 || x > 240
  const badY = !Number.isInteger(y) || y < 2 || y > 24
  const capacity = y - Number(teacher)
  const n = badX || badY ? 0 : Math.ceil(x / capacity)
  const base = Math.floor(x / n), large = x % n

  return <main lang="el">
    <style>{styles}</style>
    <header>
      <h1>Ομάδες χορωδίας</h1>
      <button type="button" data-testid="reset" onClick={() => {
        setPresent('37')
        setLimit('8')
        setTeacher(false)
      }}><span aria-hidden="true">↺ </span>Επαναφορά</button>
    </header>
    <div className="fields">
      <label>Παρόντες χορωδοί <small>3–240</small>
        <input data-testid="x" required type="number" step="1" min="3" max="240"
          value={present} aria-invalid={badX} onChange={e => setPresent(e.target.value)}/>
      </label>
      <label>Άτομα ανά ομάδα, έως <small>2–24</small>
        <input data-testid="y" required type="number" step="1" min="2" max="24"
          value={limit} aria-invalid={badY} onChange={e => setLimit(e.target.value)}/>
      </label>
      <label className="teacher">
        <input data-testid="z" type="checkbox" checked={teacher} onChange={e => setTeacher(e.target.checked)}/>
        Μία θέση για δάσκαλο σε κάθε ομάδα
      </label>
    </div>
    {!n ? <p data-testid="error" role="alert">
      Συμπλήρωσε με ακέραιους αριθμούς. {badX && 'Χορωδοί από 3 έως 240.'} {badY && 'Όριο ομάδας από 2 έως 24.'}
    </p> : <>
      <section aria-live="polite" aria-atomic="true">
        <div><strong data-testid="main">{n}</strong>Ελάχιστος αριθμός ομάδων</div>
        <div><strong data-testid="secondary">{large}</strong>Ομάδες με έναν επιπλέον χορωδό</div>
        <Choir/>
      </section>
      <article data-testid="extra">
        <h2>Σειρά κλήσης</h2>
        {capacity === 1 ? <>
          <p>Κάλεσε έναν χορωδό κάθε φορά, με τη σειρά 1–{x}. Ο αριθμός του είναι και ο αριθμός της ομάδας του.</p>
          <p>Με τη θέση του δασκάλου μένει χώρος για <em>1 χορωδό ανά ομάδα</em>.</p>
          <ol className="solo" aria-label="Αριθμός χορωδού και ομάδας">
            {Array.from({length:x}, (_,i) => <li key={i}>{i+1}</li>)}
          </ol>
        </> : <>
        <p>Αρίθμησε τους χορωδούς από το 1 έως το {x}. Κάλεσε μαζί τους αριθμούς κάθε ομάδας.</p>
        <p>{large
          ? `Ξεκίνα με ${base+1} χορωδούς ανά ομάδα και συνέχισε με ${base}, ώστε η διαφορά να είναι μόνο ένα άτομο.`
          : n === 1 ? 'Όλοι χωρούν στην ίδια ομάδα.' : `Το ${x} διαιρείται ακριβώς με το ${n}, οπότε όλες οι ομάδες είναι ίσες.`}
          {teacher && ' Ο δάσκαλος έχει ξεχωριστή θέση μέσα στο όριο.'}</p>
        <ol>
          {Array.from({length:n}, (_,i) => {
            const size = base + Number(i < large)
            const start = 1 + base*i + Math.min(i,large)
            return <li key={i}>
              Ομάδα {i+1}
              <b>{start}{size>1 && `–${start+size-1}`}</b>
              {size} {size===1 ? 'χορωδός' : 'χορωδοί'}
              <div className="voices" aria-hidden="true">
                {Array.from({length:capacity}, (_,j) => <i key={j} className={j<size?'full':''}/>)}
              </div>
            </li>
          })}
        </ol>
        </>}
      </article>
    </>}
  </main>
}

const styles = `
body{background:#f7f5eb;color:#17283b;font:16px/1.45 Arial,sans-serif;--red:#af3b20;--line:#c8c9bd}
main{width:min(92%,1096px);margin:clamp(20px,4vw,60px) auto}
header,.teacher,section{display:flex;align-items:center}
header{justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:2px solid;padding-bottom:16px}
h1,h2,b{font:normal clamp(32px,5vw,60px)/1.1 Georgia,serif;letter-spacing:-.04em;margin:0}
h1:after{content:'♪';color:var(--red);font-size:.72em;margin-left:.28em}
button{font:inherit;background:none;border:1px solid #79818a;border-radius:6px;padding:8px 16px;color:inherit;cursor:pointer}
button:hover{background:#17283b;color:white}
:focus-visible{outline:3px solid #11736c;outline-offset:3px}
.fields{display:grid;grid-template-columns:1fr 1fr 1.15fr;align-items:end;gap:24px;margin:28px 0}
label{font-weight:bold}
small{float:right;color:#555e65;font-weight:400}
[type=number]{display:block;width:100%;margin-top:8px;padding:10px 16px;font:bold 24px Arial;border:1px solid #79818a;border-radius:6px;color:inherit}
.teacher{cursor:pointer;gap:12px;max-width:284px;min-height:52px}
[type=checkbox]{flex:none;width:24px;height:24px;accent-color:var(--red);cursor:pointer}
[aria-invalid=true],[role=alert]{border:2px solid var(--red);color:var(--red)}
[role=alert]{padding:16px}
section{background:#17283b;color:white;border-radius:8px;overflow:hidden;padding-left:4%;gap:4%}
section div{flex:1;padding:20px 0}
section div+div{padding-left:4%;border-left:1px solid #516277}
strong{display:block;color:#ffbe61;font:normal clamp(48px,6vw,80px)/1 Georgia;margin-bottom:8px}
section svg{width:34%;align-self:end}
h2{font-size:34px;margin:32px 0 12px}
p{margin:4px 0;color:#3a4958}
ol{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px;list-style:none;padding:0;margin:20px 0}
li{background:#fffefa;text-align:center;padding:16px 8px;color:#42505d;border:1px solid var(--line);border-top:3px solid #17283b}
b{display:block;font-size:32px;margin:8px 0;color:#17283b}
.voices{margin:12px auto 0;max-width:120px;display:flex;justify-content:center;flex-wrap:wrap;gap:2px}
i{width:8px;height:10px;border:1px solid #99a2ad;border-radius:8px}
.full{background:var(--red);border:none}
.solo{grid-template-columns:repeat(10,1fr);gap:4px 1px;max-width:680px}
.solo li{padding:6px 0;font-size:clamp(14px,4vw,18px);border:0}
.solo li:nth-child(10n+1){background:#17283b;color:white}
.solo li:nth-child(10n){background:#ffbe61;color:#17283b}
@media(max-width:900px){
.fields{grid-template-columns:1fr 1fr;gap:16px}
.teacher{grid-column:1/-1;max-width:none;min-height:36px}
section svg{width:28%}
}
@media(max-width:680px){
section{padding-right:4%;font-size:15px}
section svg{display:none}
ol{grid-template-columns:repeat(2,1fr);gap:8px}
.voices{max-width:100px}
b{font-size:28px}
}
@media(max-width:520px){
.fields{grid-template-columns:1fr;margin:20px 0}
}
`
