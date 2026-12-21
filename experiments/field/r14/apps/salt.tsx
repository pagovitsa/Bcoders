'use client'

import { useState } from 'react'

const pages = (n: number) => n + (n === 1 ? ' σελίδα' : ' σελίδες')
const sheets = (n: number) => n + (n === 1 ? ' φύλλο' : ' φύλλα')

export default function Booklet() {
  const [content, setContent] = useState('14')
  const [copies, setCopies] = useState('8')
  const [large, setLarge] = useState(false)
  const count = Number(content)
  const run = Number(copies)
  const badCount = !Number.isInteger(count) || count < 1 || count > 64
  const badRun = !Number.isInteger(run) || run < 1 || run > 40
  const size = large ? 8 : 4
  const perCopy = Math.ceil(count / size)
  const capacity = perCopy * size
  const previous = capacity - size
  const spare = capacity - count

  function reset() {
    setContent('14')
    setCopies('8')
    setLarge(false)
  }

  return (
    <main className="press" lang="el">
      <style>{`
        .press {
          --paper:#f8f6ee; --ink:#192334; --blue:#183db1; --line:#b8bdc6; --red:#a83518;
          min-height:100vh; padding:clamp(16px,5vw,72px) 5%;
          background:var(--paper); color:var(--ink);
          font:16px/1.45 Arial,sans-serif; font-variant-numeric:tabular-nums;
        }
        .press article {max-width:1000px; margin:auto}
        .press header,.press .mast,.press .check,.press figcaption {
          display:flex; align-items:center; gap:12px;
        }
        .press header,.press figcaption {justify-content:space-between; flex-wrap:wrap}
        .press header {border-top:5px solid var(--ink); padding-top:12px}
        .press .mast {font:bold 13px/1.4 monospace; letter-spacing:.12em; color:var(--blue)}
        .press button {
          background:none; color:var(--ink); border:1px solid; font:inherit;
          min-height:44px; padding:0 12px; cursor:pointer;
        }
        .press button:hover {background:var(--ink);color:var(--paper)}
        .press :focus-visible {outline:3px solid var(--blue); outline-offset:4px}
        .press h1,.press h2 {text-wrap:balance}
        .press h1 {font:normal clamp(32px,6vw,72px)/1.07 Georgia,serif; letter-spacing:-.04em;
          margin:24px 0 0; padding-bottom:24px; border-bottom:1px solid}
        .press .layout {display:grid; gap:28px; padding-top:28px}
        .press .controls {display:grid; align-content:start; gap:20px}
        .press label {font-weight:bold; cursor:pointer}
        .press small {font:normal 14px/1.5 Arial,sans-serif; color:#485261}
        .press .controls>label:not(.check) {display:grid; grid-template-columns:1fr auto;
          column-gap:8px; align-items:end}
        .press input[type=number] {
          grid-column:1/-1; margin-top:8px; width:100%; min-width:0; background:white;
          color:var(--ink); border:1px solid #838894; border-radius:0;
          padding:12px; font:bold 24px/1.2 Arial,sans-serif;
        }
        .press input[aria-invalid=true] {border-color:var(--red)}
        .press .check {border-top:1px dashed var(--line); padding-top:16px}
        .press .check input {flex:none; accent-color:var(--blue); width:24px; height:24px; margin:0}
        .press .check small {display:block}
        .press .totals {display:grid; grid-template-columns:1fr 1fr; gap:12px; font-weight:bold}
        .press .totals strong {display:block; font-size:clamp(52px,8vw,92px); letter-spacing:-.06em;
          line-height:1; margin-bottom:8px}
        .press .total {color:var(--blue)}
        .press .blanks {padding-left:16px; border-left:1px solid var(--line)}
        .press .blanks strong {font-size:clamp(39px,6vw,69px); padding-top:clamp(13px,2vw,23px)}
        .press figure {margin:24px 0; border-top:1px solid var(--line); padding-top:16px}
        .press figcaption {font-size:15px; gap:4px}
        .press .strip {display:grid; grid-auto-flow:column; grid-auto-columns:1fr;
          gap:clamp(3px,.6vw,8px); margin:12px 0}
        .press .strip span {
          display:grid; align-content:space-between; height:clamp(64px,9vw,100px);
          background:var(--blue); color:white; padding:8px 12%; font:bold 14px monospace;
        }
        .press .strip span:not(.empty):before {content:''; height:20px;
          background:repeating-linear-gradient(#ffffffce 0 2px,transparent 2px 6px)}
        .press .strip .empty {align-content:end; border:1px dashed var(--ink); color:var(--ink);
          background:repeating-linear-gradient(135deg,transparent 0 6px,#d8dce2 6px 7px)}
        .press aside,.press .error {border-top:3px solid var(--red); padding:16px; background:#f6e8d9}
        .press h2 {margin:0; font: bold 22px/1.2 Georgia,serif; color:var(--red)}
        .press aside p {margin:8px 0 0; text-wrap:pretty; line-height:1.55}
        .press aside b {color:var(--red)}
        .press .error {color:var(--red); font-weight:bold; margin:0}
        @media(min-width:760px) {
          .press .layout {grid-template-columns:32% 1fr; gap:4%}
          .press .controls {padding-right:10%; border-right:1px solid var(--line)}
        }
        @media(max-width:480px) {
          .press .mast {font-size:11px; gap:6px; letter-spacing:.04em}
          .press button {font-size:14px; padding:0 8px}
          .press h1 {margin-top:16px; padding-bottom:16px}
          .press .controls,.press .layout {gap:16px}
          .press .layout {padding-top:16px}
          .press .totals {font-size:15px}
          .press .blanks {padding-left:12px}
          .press figure {margin:16px 0}
          .press .strip span {font-size:12px; padding-inline:3px}
        }
      `}</style>
      <article>
        <header>
          <div className="mast">
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
              <circle cx="14" cy="14" r="10" stroke="currentColor" fill="none" strokeWidth="2"/>
              <path d="M14 0v28M0 14h28" stroke="currentColor"/>
              <path d="M14 14V4a10 10 0 0 1 10 10ZM14 14v10A10 10 0 0 1 4 14Z" fill="currentColor"/>
            </svg>
            ΜΙΚΡΟ ΤΥΠΟΓΡΑΦΕΙΟ
          </div>
          <button type="button" data-testid="reset" onClick={reset}>↺ Επαναφορά</button>
        </header>
        <h1>Δίπλωμα εντύπου</h1>
        <div className="layout">
          <div className="controls">
            <label>Σελίδες ανά αντίτυπο <small>1–64</small>
              <input type="number" min="1" max="64" data-testid="x" value={content}
                aria-invalid={badCount} onChange={e => setContent(e.target.value)}/>
            </label>
            <label>Αντίτυπα <small>1–40</small>
              <input type="number" min="1" max="40" data-testid="y" value={copies}
                aria-invalid={badRun} onChange={e => setCopies(e.target.value)}/>
            </label>
            <label className="check">
              <input type="checkbox" data-testid="z" checked={large} onChange={e => setLarge(e.target.checked)}/>
              <span>Μεγάλο φύλλο<small>{size} σελίδες ανά φύλλο</small></span>
            </label>
          </div>
          <section aria-live="polite">
            {badCount || badRun ? (
              <p className="error" data-testid="error">
                Συμπλήρωσε ακέραιους αριθμούς. {badCount && 'Βάλε 1 έως 64 σελίδες ανά αντίτυπο. '}
                {badRun && 'Βάλε 1 έως 40 αντίτυπα.'}
              </p>
            ) : <>
              <div className="totals">
                <div className="total">
                  <strong data-testid="main">{perCopy * run}</strong>
                  {perCopy * run === 1 ? 'φύλλο' : 'φύλλα'} συνολικά
                </div>
                <div className="blanks">
                  <strong data-testid="secondary">{spare * run}</strong>
                  {spare * run === 1 ? 'λευκή σελίδα' : 'λευκές σελίδες'} συνολικά
                </div>
              </div>
              <figure>
                <figcaption>
                  <b>Χωρητικότητα τελευταίου φύλλου</b>
                  <span>{count - previous} από {size} σελίδες με περιεχόμενο</span>
                </figcaption>
                <div className="strip" aria-hidden="true">
                  {Array.from({ length: size }, (_, i) => previous + i + 1).map(page =>
                    <span key={page} className={page > count ? 'empty' : ''}>{page}</span>
                  )}
                </div>
                {sheets(perCopy)} ανά αντίτυπο × {run} {run === 1 ? 'αντίτυπο' : 'αντίτυπα'} = {sheets(perCopy * run)}
              </figure>
              <aside>
                <h2>Πριν την εκτύπωση</h2>
                <div data-testid="extra">
                  {spare > 0 ? (
                    <p>Πρόσθεσε <b>{pages(spare)} ανά αντίτυπο</b> για να γεμίσεις τις {capacity} χωρίς επιπλέον χαρτί.</p>
                  ) : count === 64 ? (
                    <p>Έφτασες το όριο των 64 σελίδων. Όλα τα φύλλα είναι γεμάτα.</p>
                  ) : (
                    <p>Οι {count} σελίδες γεμίζουν ακριβώς {sheets(perCopy)} ανά αντίτυπο.
                      Η {count + 1}η σελίδα θα απαιτήσει <b>{sheets(run)} επιπλέον</b> συνολικά.</p>
                  )}
                  {perCopy > 1 && <p>Αν αφαιρέσεις {pages(count - previous)} και μείνουν {previous} ανά αντίτυπο,
                    <b> γλιτώνεις {sheets(run)}</b> συνολικά.</p>}
                </div>
              </aside>
            </>}
          </section>
        </div>
      </article>
    </main>
  )
}
