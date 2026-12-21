'use client'

import { useState } from 'react'

const sheets = (n: number) => n === 1 ? 'φύλλο' : 'φύλλα'
const pages = (n: number) => n === 1 ? 'σελίδα' : 'σελίδες'

export default function PrintRun() {
  const [content, setContent] = useState('14')
  const [copies, setCopies] = useState('8')
  const [large, setLarge] = useState(false)
  const x = Number(content)
  const y = Number(copies)
  const badPages = !Number.isInteger(x) || x < 1 || x > 64
  const badCopies = !Number.isInteger(y) || y < 1 || y > 40
  const capacity = large ? 8 : 4
  const perCopy = Math.ceil(x / capacity)
  const total = perCopy * y
  const space = perCopy * capacity
  const blank = space - x
  const shorter = space - capacity
  const cut = x - shorter

  function reset() {
    setContent('14')
    setCopies('8')
    setLarge(false)
  }

  return (
    <main className="press" lang="el">
      <style>{`
        .press {
          --paper:#f8f5e9; --ink:#143d34; --rust:#a83015; --lime:#e0f58a;
          background:var(--paper); color:var(--ink); min-height:100vh;
          padding:clamp(16px,5vw,64px) max(16px,calc((100% - 980px)/2));
          font:16px/1.45 Arial,sans-serif; font-variant-numeric:tabular-nums;
        }
        .press header,.press label,.press .spread {
          display:flex; align-items:center; justify-content:space-between; gap:12px;
        }
        .press header {
          font:bold 13px/1.3 Arial,sans-serif; letter-spacing:.1em;
          border-bottom:3px solid; padding-bottom:12px;
        }
        .press header span {display:flex; align-items:center; gap:12px}
        .press h1 {font:normal clamp(36px,6vw,72px)/1.07 Georgia,serif; letter-spacing:-.04em; margin:28px 0 36px}
        .press h1 span,.press .tip strong {color:var(--rust)}
        .press h2 {font:bold 23px/1.2 Georgia,serif; margin:0}
        .press .desk {display:grid; grid-template-columns: 35% minmax(0,1fr); gap:5%}
        .press label {padding:20px 0; border-bottom:1px solid #aeb8a9; font-weight:bold}
        .press small {display:block; font-size:14px; font-weight:normal; margin-top:4px}
        .press input[type=number] {
          width:96px; padding:8px; border:1px solid #637c70;
          border-radius:3px; font:bold 24px/1.3 Arial,sans-serif; background:white;
          color:inherit; text-align:center;
        }
        .press input[aria-invalid=true] {border:2px solid var(--rust)}
        .press label:last-of-type {cursor:pointer}
        .press input[type=checkbox] {width:26px; height:26px; margin:0 35px; accent-color:var(--ink)}
        .press button {
          background:none; border:none; font:inherit; font-weight:bold; color:inherit;
          cursor:pointer; padding:12px 0; margin-top:8px;
        }
        .press button:hover {text-decoration:underline}
        .press :focus-visible {outline:3px solid var(--rust); outline-offset:4px}
        .press .proof {background:var(--ink); color:var(--paper); padding:clamp(16px,3vw,32px)}
        .press .numbers {display:grid; grid-template-columns:1fr 1fr; gap:12px; align-items:baseline}
        .press .numbers div+div {border-left:1px solid #709084; padding-left:clamp(12px,2vw,24px)}
        .press .numbers b {display:block; line-height:1; margin-bottom:8px; font-size:clamp(42px,6vw,64px); letter-spacing:-.05em}
        .press .numbers div:first-child b {color:var(--lime); font-size:clamp(56px,8vw,88px)}
        .press .spread {border-top:1px solid #709084; margin:24px 0 16px; padding-top:16px; font-size:14px; flex-wrap:wrap}
        .press .folios {display:grid; gap:8px; grid-template-columns:repeat(8,1fr)}
        .press .folios small {grid-column:1/-1; margin:4px 0 0}
        @media(min-width:521px) {
          .press .folios small:nth-child(5) {grid-column:span 4; align-self:center; padding-left:12px; margin:0}
        }
        .press .folios span {
          display:grid; align-content:space-between; aspect-ratio:3/4; padding:12%;
          background:var(--paper); color:var(--ink); font:bold 12px Arial,sans-serif;
        }
        .press .folios span::before {
          content:""; border-top:4px solid var(--rust); height:16px;
          background:repeating-linear-gradient(transparent 0 4px,var(--ink) 4px 5px);
        }
        .press .folios i {border:1px dashed var(--paper); display:grid; place-items:center; aspect-ratio:3/4}
        .press .tip {padding:20px 0; border-bottom:3px double var(--ink)}
        .press .tip h3 {margin:16px 0 4px; font-size:17px}
        .press .tip h3:not(:first-child) {border-top:1px solid #aeb8a9; padding-top:12px}
        .press .tip p {margin:0}
        .press .error {color:var(--rust); border-block:2px solid; padding:20px 0; margin:0}
        @media(max-width:1000px) {.press .desk {gap:4%}}
        @media(max-width:760px) {
          .press .desk {grid-template-columns:1fr; gap:12px}
          .press h1 {margin:20px 0 24px}
          .press label {padding:12px 0}
          .press button {margin:0}
        }
        @media(max-width:520px) {
          .press .folios {grid-template-columns:repeat(4,1fr)}
          .press .numbers {font-size:14px}
          .press .spread {gap:4px}
          .press header {font-size:11px}
        }
      `}</style>
      <header>
        <span>
          <svg width="32" height="28" viewBox="0 0 32 28" aria-hidden="true">
            <path fill="currentColor" d="M0 5 15 9v19L0 24zM17 9l15-4v19l-15 4z"/>
            <path fill="var(--rust)" d="M4 0l11 6L4 3zM28 0 17 6l11-3z"/>
          </svg>
          ΜΙΚΡΟ ΤΥΠΟΓΡΑΦΕΙΟ
        </span>
        <svg width="72" height="16" viewBox="0 0 72 16" aria-hidden="true">
          {['#009bad','#ce2961','#ffca21','currentColor'].map((color,i) =>
            <rect key={color} x={i*19} width="15" height="15" fill={color}/>)}
        </svg>
      </header>
      <h1>Πόσα φύλλα χρειάζονται<span>;</span></h1>
      <div className="desk">
        <section>
          <h2>Το έντυπο</h2>
          <label>
            <span>Σελίδες περιεχομένου<small>Ανά αντίτυπο · 1–64</small></span>
            <input data-testid="x" type="number" min="1" max="64" value={content}
              aria-invalid={badPages} onChange={e => setContent(e.target.value)}/>
          </label>
          <label>
            <span>Αντίτυπα<small>Από 1 έως 40</small></span>
            <input data-testid="y" type="number" min="1" max="40" value={copies}
              aria-invalid={badCopies} onChange={e => setCopies(e.target.value)}/>
          </label>
          <label>
            <span>Μεγάλο φύλλο<small>8 σελίδες αντί για 4</small></span>
            <input data-testid="z" type="checkbox" checked={large} onChange={e => setLarge(e.target.checked)}/>
          </label>
          <button type="button" data-testid="reset" onClick={reset}>↺ Επαναφορά</button>
        </section>
        <section aria-live="polite" aria-atomic="true">
          {badPages || badCopies ? (
            <p className="error" data-testid="error">Συμπλήρωσε ακέραιους αριθμούς. Οι σελίδες πρέπει να είναι από 1 έως 64 και τα αντίτυπα από 1 έως 40.</p>
          ) : <>
            <div className="proof">
              <div className="numbers">
                <div><b data-testid="main">{total}</b>{sheets(total)} συνολικά</div>
                <div><b data-testid="secondary">{blank*y}</b>{blank*y === 1 ? 'λευκή σελίδα' : 'λευκές σελίδες'} συνολικά</div>
              </div>
              <div className="spread">
                <strong>Ανά αντίτυπο</strong>
                <span>{perCopy} {sheets(perCopy)} × {capacity} σελίδες = {space}</span>
              </div>
              <div className="folios">
                {Array.from({ length: capacity }, (_, i) => shorter+i+1 <= x
                  ? <span aria-hidden="true" key={i}>{shorter+i+1}</span> : <i aria-hidden="true" key={i}>–</i>)}
                <small><strong>Τελευταίο φύλλο ανά αντίτυπο</strong><br/>{cut} {pages(cut)} με περιεχόμενο, {blank} {blank === 1 ? 'λευκή σελίδα' : 'λευκές σελίδες'}</small>
              </div>
            </div>
            <div className="tip">
              <h2>Πριν την εκτύπωση</h2>
              <div data-testid="extra">
                {x === 64 ? <h3>Έφτασες το όριο των 64 σελίδων ανά αντίτυπο.</h3> :
                  blank ? <>
                    <h3>{space} σελίδες ανά αντίτυπο · {total} {sheets(total)} συνολικά</h3>
                    <p>Πρόσθεσε <strong>{blank} {pages(blank)}</strong> ανά αντίτυπο χωρίς επιπλέον χαρτί.</p>
                  </> : <>
                    <h3>{x+1} σελίδες ανά αντίτυπο · {total+y} φύλλα συνολικά</h3>
                    <p>Το τελευταίο φύλλο είναι γεμάτο. Η {x+1}η σελίδα θα χρειαστεί <strong>{y} επιπλέον {sheets(y)}</strong> συνολικά.</p>
                  </>}
                {perCopy > 1 && <>
                  <h3>{shorter} σελίδες ανά αντίτυπο · {total-y} {sheets(total-y)} αντί για {total}</h3>
                  <p>Αν αφαιρέσεις {cut} {pages(cut)} ανά αντίτυπο, γλιτώνεις <strong>{y} {sheets(y)}</strong> συνολικά.</p>
                </>}
              </div>
            </div>
          </>}
        </section>
      </div>
    </main>
  )
}
