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
  const capacity = y - Number(teacher)
  const groups = Math.ceil(x / capacity)
  const larger = x % groups
  const smaller = groups - larger
  const base = Math.floor(x / groups)

  function field(id: string, label: string, min: number, max: number, value: string,
    change: (s: string) => void, invalid: boolean) {
    const num = Number(value)
    return <div className="field">
      <label htmlFor={id}>{label}<small>{min}–{max}</small></label>
      <div className="step">
        <button aria-label={'Μείωση · ' + label} disabled={invalid || num === min}
          onClick={() => change(String(num - 1))}>−</button>
        <input id={id} data-testid={id} type="number" step={1} required min={min} max={max}
          value={value} onChange={e => change(e.target.value)} aria-invalid={invalid}/>
        <button aria-label={'Αύξηση · ' + label} disabled={invalid || num === max}
          onClick={() => change(String(num + 1))}>+</button>
      </div>
    </div>
  }

  return <main lang="el">
    <style>{css}</style>
    <header>
      <svg viewBox="0 0 64 58" width="64" aria-hidden="true">
        <g fill="#402c68">
          <circle cx="11" cy="21" r="7"/><path d="M0 49V37a11 11 0 0 1 22 0v12Z"/>
          <circle cx="53" cy="21" r="7"/><path d="M42 49V37a11 11 0 0 1 22 0v12Z"/>
        </g>
        <g fill="#dc5837" stroke="#f8f6f1" strokeWidth="3">
          <circle cx="32" cy="11" r="10"/><path d="M17 51V36a15 15 0 0 1 30 0v15Z"/>
        </g>
        <path fill="#f8f6f1" d="M22 33l9 3v15l-9-3Zm20 0-9 3v15l9-3Z"/>
      </svg>
      <h1>Ομάδες χορωδίας</h1>
      <button data-testid="reset" onClick={() => {
        setPresent('37')
        setLimit('8')
        setTeacher(false)
      }}><span aria-hidden="true">↺</span> Επαναφορά</button>
    </header>
    <div className="layout">
      <section>
        <h2>Στοιχεία πρόβας</h2>
        {field('x', 'Παρόντες χορωδοί', 3, 240, present, setPresent, badX)}
        {field('y', 'Όριο ατόμων ανά ομάδα', 2, 24, limit, setLimit, badY)}
        <label className="teacher">
          <input type="checkbox" data-testid="z" checked={teacher} onChange={e => setTeacher(e.target.checked)}/>
          Δάσκαλος σε κάθε ομάδα
        </label>
        <p>Ο δάσκαλος καταλαμβάνει μία θέση από το όριο κάθε ομάδας.</p>
        {badX || badY ? <p data-testid="error" role="alert">
          {badX && 'Χορωδοί από 3 έως 240. '}{badY && 'Όριο από 2 έως 24. '}Συμπλήρωσε όλα τα πεδία με ακέραιους αριθμούς.
        </p> : null}
      </section>
      {!badX && !badY && <section className="sheet">
        <div className="totals" aria-live="polite">
          <div><strong data-testid="main">{groups}</strong>Ελάχιστος αριθμός ομάδων</div>
          <div><strong data-testid="secondary">{larger}</strong>Μεγαλύτερες ομάδες</div>
        </div>
        <div data-testid="extra">
          <h2>Σειρά εκφώνησης</h2>
          <p>{groups === 1 ? 'Όλοι χωρούν σε μία ομάδα, οπότε δεν υπάρχει μεγαλύτερη ομάδα.'
            : larger ? <>
              {larger === 1 ? 'Η πρώτη ομάδα έχει' : `Οι πρώτες ${larger} ομάδες έχουν από`} {base + 1} χορωδούς
              και {smaller === 1 ? 'η τελευταία' : `οι επόμενες ${smaller} από`} {base}. Η διαφορά είναι μόνο ένα άτομο.
            </> : `Κάθε ομάδα έχει ${base} ${base === 1 ? 'χορωδό' : 'χορωδούς'}, επομένως καμία δεν είναι μεγαλύτερη.`}
            {teacher && ' Ο δάσκαλος προστίθεται χωριστά σε κάθε ομάδα.'}
          </p>
          <p>Αρίθμησε μόνο τους παρόντες χορωδούς από το 1 έως το {x}. Κάλεσέ τους με τη σειρά του πίνακα.</p>
          <table>
            <thead><tr><th>Ομάδα</th><th>Αριθμοί</th><th aria-hidden="true"/><th>Χορωδοί</th></tr></thead>
            <tbody>{Array.from({ length: groups }, (_, i) => {
              const count = base + Number(i < larger)
              const first = i * base + Math.min(i, larger) + 1
              return <tr key={i}>
                <th scope="row"><b>{i + 1}</b></th>
                <td>{count === 1 ? first : first + '–' + (first + count - 1)}</td>
                <td aria-hidden="true">
                  <div className="voices">
                    {Array.from({ length: count }, (_, j) =>
                      <svg key={j} viewBox="0 0 16 22" width="19" fill="currentColor">
                        <circle cx="8" cy="6" r="4.3"/>
                        <path d="M1 21v-3a7 7 0 0 1 14 0v3Z"/>
                      </svg>)}
                  </div>
                </td>
                <td>{count}</td>
              </tr>
            })}</tbody>
          </table>
        </div>
      </section>}
    </div>
  </main>
}

const css = `
body{background:#f8f6f1;color:#292139;font:16px/1.45 Arial,sans-serif}
main{max-width:1120px;padding:0 4% 44px;margin:auto;--ink:#402c68;--line:#e6e1de;--pad:clamp(18px,2.4vw,32px);font-variant-numeric:tabular-nums}
header,.step,label,.totals,.voices,button{display:flex;align-items:center}
header{gap:16px;padding:48px 0 32px}
h1,h2{margin:0;line-height:1.15;letter-spacing:-.03em}
h1{font: bold clamp(32px,4vw,52px)/1.1 Georgia,serif}
h2{font-size:23px}
button{cursor:pointer;background:transparent;color:var(--ink);border:0;font:inherit;justify-content:center;min-height:44px}
header button{margin-left:auto;gap:7px;font-size:15px;font-weight:bold}
header span{font-size:25px}
.layout{display:grid;grid-template-columns:34% 1fr;align-items:start;gap:24px}
section{padding:var(--pad);background:white;border:1px solid var(--line);border-radius:18px;box-shadow:0 5px 16px #39265106;min-width:0}
.field{margin-top:24px}
label{font-weight:bold;gap:8px}
small{margin-left:auto;color:#736c79;font-weight:400;white-space:nowrap}
.step{border:1px solid #c5bfcc;border-radius:10px;padding:4px;margin-top:8px}
.step:has(:invalid){border-color:#b42b20}
.step button{font-size:24px;min-width:44px;background:#f0edf7;border-radius:6px}
button:hover:enabled{color:#b63d23}
button:disabled{opacity:.42;cursor:default}
:focus-visible{outline:3px solid #ba4b26;outline-offset:1px}
input[type=number]{min-width:0;width:100%;border:0;color:inherit;font:bold 24px Arial;text-align:center;appearance:textfield}
input::-webkit-inner-spin-button{appearance:none}
.teacher{border-top:1px solid var(--line);padding-top:22px;margin-top:26px;cursor:pointer}
input[type=checkbox]{width:21px;height:21px;accent-color:var(--ink);margin:0;flex:none}
p{margin:9px 0 0;color:#625b6c;font-size:15px}
[role=alert]{color:#a72413}
.sheet{padding:0;overflow:hidden}
.totals{background:var(--ink);color:white;padding:24px 0;align-items:stretch}
.totals div{flex:1;padding:0 var(--pad);font-size:15px}
.totals div+div{border-left:1px solid #ffffff50}
strong{display:block;color:#ffcb98;font-size:48px;line-height:1.15}
[data-testid=extra]{padding:var(--pad)}
table{width:100%;border-collapse:collapse;text-align:left;table-layout:fixed;margin-top:18px}
th,td{border-bottom:1px solid var(--line);padding:10px 0}
tbody tr:nth-child(5n)>*{border-bottom:3px double #c2b5dc}
td:nth-child(2){color:var(--ink);font-family:Consolas,monospace}
thead{font-size:14px;color:#625b6c}
th:first-child{width:19%}
th:nth-child(2){width:25%}
tr>:last-child{text-align:right;width:20%}
td{font-size:20px;font-weight:bold}
b{display:inline-block;text-align:center;background:#f1eef7;color:var(--ink);border-radius:50%;width:36px;line-height:36px}
.voices{gap:2px;color:#c35033}
.voices svg{min-width:0}
@media(max-width:850px){
.layout{grid-template-columns:1fr;gap:16px}
header{padding:24px 0;flex-wrap:wrap;gap:8px}
header svg{width:42px}
.field{margin-top:16px}
}
@media(max-width:500px){
header svg{width:32px}
h1{font-size:26px}
header button{font-size:14px}
.totals div{font-size:14px;overflow-wrap:anywhere}
strong{font-size:38px}
th:first-child{width:25%}
th:nth-child(2){width:42%}
tr>:nth-child(3){display:none}
tr>:last-child{width:33%}
td{font-size:18px}
}
`
