'use client'

import { useState } from 'react'

const pages = (n: number) => n === 1 ? '1 σελίδα' : n + ' σελίδες'
const sheets = (n: number) => n === 1 ? '1 φύλλο' : n + ' φύλλα'
const invalid = (n: number, max: number) => !Number.isInteger(n) || n < 1 || n > max

export default function PrintDesk() {
  const [content, setContent] = useState('14')
  const [copies, setCopies] = useState('8')
  const [large, setLarge] = useState(false)
  const x = Number(content)
  const y = Number(copies)
  const hasError = invalid(x,64) || invalid(y,40)
  const capacity = large ? 8 : 4
  const count = Math.ceil(x / capacity)
  const total = count * capacity
  const blank = total - x
  const previous = total - capacity

  function reset() {
    setContent('14')
    setCopies('8')
    setLarge(false)
  }

  return (
    <main className="press" lang="el">
      <style>{`
        .press {
          --ink:#24211f; --paper:#f8f5ec; --red:#b42e19; --rule:#b6b1a6;
          background:var(--paper); color:var(--ink); min-height:100svh;
          padding:clamp(16px,5vw,64px) 5vw; font:16px/1.45 Arial,sans-serif;
          font-variant-numeric:tabular-nums;
        }
        .press article {max-width:1000px;margin:auto}
        .press p,.press h1,.press h2,.press figure {margin:0}
        .press header,.press label,.press figcaption,.press aside {
          display:flex;align-items:center;justify-content:space-between;gap:12px
        }
        .press header {border-top:5px solid;padding:8px 0;border-bottom:1px solid;flex-wrap:wrap}
        .press header b,.press button {display:flex;align-items:center;gap:8px;font:bold 15px Arial,sans-serif}
        .press button {color:inherit;cursor:pointer;background:none;padding:0 4px;min-height:44px;border:0}
        .press button:hover {text-decoration:underline;color:var(--red)}
        .press :focus-visible {outline:3px solid #0064ac;outline-offset:4px}
        .press h1 {font:normal clamp(34px,6.6vw,80px)/1.1 Georgia,serif;letter-spacing:-.045em;margin:28px 0;text-wrap:balance}
        .press h2 {font:700 14px/1.4 Arial,sans-serif;letter-spacing:.07em}
        .press section {border-top:2px solid;padding:20px 0}
        .press .controls h2 {margin-bottom:8px}
        .press label {padding:12px 0;border-bottom:1px solid var(--rule);font-weight:bold;cursor:pointer}
        .press label:focus-within {border-color:var(--ink)}
        .press input {flex:none}
        .press small {display:block;font:normal 14px/1.5 Arial,sans-serif;color:#595650}
        .press input[type=number] {
          width:88px;padding:8px 4px 8px 12px;color:inherit;background:#fffef9;
          border:1px solid #777268;border-radius:2px;font:700 22px/1.3 Arial,sans-serif
        }
        .press input[aria-invalid=true] {border:2px solid var(--red)}
        .press input[type=checkbox] {width:24px;height:24px;margin:0 4px;accent-color:var(--red);cursor:pointer}
        .press .figures {display:grid;grid-template-columns:1fr 1fr;align-items:baseline;gap:12px;margin:16px 0}
        .press .figures p {font-weight:bold}
        .press .figures strong {
          display:block;font:normal clamp(48px,12vw,92px)/1 Georgia,serif;letter-spacing:-.055em;
          font-variant-numeric:lining-nums tabular-nums;margin-bottom:4px
        }
        .press .figures p+p {border-left:1px solid var(--rule);padding-left:12px}
        .press .figures p+p strong {font-size:clamp(36px,8vw,60px)}
        .press .figures p:first-child,.press .error {color:var(--red)}
        .press .math {color:#514e48}
        .press figure {margin-top:20px;padding-top:16px;border-top:1px solid var(--rule)}
        .press figcaption {align-items:baseline;flex-wrap:wrap;gap:4px;font-size:14px}
        .press .proof {display:flex;gap:4px;margin-top:12px}
        .press .proof span {
          flex:1;min-width:0;height:72px;color:white;background:var(--red);padding:4px;
          display:flex;flex-direction:column;justify-content:space-between;font:bold 14px Georgia,serif;
          font-variant-numeric:lining-nums
        }
        .press .proof span:nth-child(even):not(:last-child) {margin-right:4px}
        .press .proof span:not(.empty):after {
          content:"";height:16px;width:75%;
          background:repeating-linear-gradient(#fff9 0 1px,transparent 1px 5px)
        }
        .press .proof .empty {
          border:1px dashed #817a6e;
          background:repeating-linear-gradient(135deg,transparent 0 6px,#ddd8cb 6px 7px)
        }
        .press aside {background:var(--ink);color:var(--paper);padding:24px;align-items:stretch;gap:20px;flex-direction:column}
        .press aside div {flex:1;text-wrap:pretty;line-height:1.55}
        .press aside b {display:block;margin-bottom:8px;color:#ffad90;font:normal 24px/1.15 Georgia,serif}
        .press aside div+div {border-top:1px solid #837e76;padding-top:20px}
        .press .error {font-weight:bold;margin-top:16px}
        @media(max-width:480px) {
          .press header,.press header b,.press button {gap:4px}
          .press header b,.press button {font-size:14px}
          .press h1 {margin-block:20px}
          .press section {padding-block:16px}
          .press .proof span {height:56px}
          .press aside {padding:20px}
        }
        @media(min-width:740px) {
          .press .layout {display:grid;grid-template-columns:34% 1fr;gap:5%;margin-bottom:16px}
          .press label {padding:16px 0}
          .press aside {flex-direction:row;padding:32px;gap:32px}
          .press aside div+div {border-top:0;border-left:1px solid #837e76;padding:0 0 0 32px}
        }
      `}</style>
      <article>
        <header>
          <b>
            <svg width="32" height="28" viewBox="0 0 32 28" aria-hidden="true">
              <path d="M0 5 10 0V23L0 28ZM11 0 21 5V28L11 23Z" fill="currentColor"/>
              <path d="M22 5 32 0V23L22 28Z" fill="var(--red)"/>
            </svg>
            Μικρό τυπογραφείο
          </b>
          <button type="button" onClick={reset} data-testid="reset">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M3 9a7 7 0 1 1 1 5M3 3v6h6"/>
            </svg>
            Επαναφορά
          </button>
        </header>
        <h1>Διπλωμένο έντυπο</h1>
        <div className="layout">
          <section className="controls">
            <h2>ΣΤΟΙΧΕΙΑ ΕΚΔΟΣΗΣ</h2>
            <label>
              <span>Σελίδες ανά αντίτυπο<small>Από 1 έως 64</small></span>
              <input data-testid="x" type="number" min={1} max={64} required value={content}
                aria-invalid={invalid(x,64)} onChange={e => setContent(e.target.value)}/>
            </label>
            <label>
              <span>Αντίτυπα<small>Από 1 έως 40</small></span>
              <input data-testid="y" type="number" min={1} max={40} required value={copies}
                aria-invalid={invalid(y,40)} onChange={e => setCopies(e.target.value)}/>
            </label>
            <label>
              <span>Μεγάλο φύλλο<small>{capacity} σελίδες ανά φύλλο</small></span>
              <input data-testid="z" type="checkbox" checked={large} onChange={e => setLarge(e.target.checked)}/>
            </label>
          </section>
          <section aria-live="polite" aria-atomic="true">
            <h2>ΣΥΝΟΛΟ ΕΚΤΥΠΩΣΗΣ</h2>
            {hasError ? (
              <p data-testid="error" className="error">Συμπλήρωσε ακέραιους αριθμούς από 1 έως 64 για τις σελίδες και από 1 έως 40 για τα αντίτυπα.</p>
            ) : (
              <>
                <div className="figures">
                  <p><strong data-testid="main">{count*y}</strong>{count*y === 1 ? 'φύλλο' : 'φύλλα'}</p>
                  <p><strong data-testid="secondary">{blank*y}</strong>{blank*y === 1 ? 'λευκή σελίδα' : 'λευκές σελίδες'}</p>
                </div>
                <p className="math">{sheets(count)} ανά αντίτυπο × {y} {y === 1 ? 'αντίτυπο' : 'αντίτυπα'}</p>
                <figure>
                  <figcaption>
                    <b>Τελευταίες {capacity} θέσεις ανά αντίτυπο</b>
                    <span>{x} από {total} σελίδες</span>
                  </figcaption>
                  <div className="proof" aria-hidden="true">
                    {Array.from({ length: capacity }, (_, i) => {
                      const page = previous + i + 1
                      return page <= x ? <span key={page}>{page}</span> : <span className="empty" key={page}/>
                    })}
                  </div>
                </figure>
              </>
            )}
          </section>
        </div>
        {!hasError && (
          <aside data-testid="extra" aria-label="Εκδοτικές επιλογές" aria-live="polite" aria-atomic="true">
            {blank ? (
              <div><b>Συμπλήρωση</b>Πρόσθεσε {pages(blank)} ανά αντίτυπο για να φτάσεις τις {total} σελίδες χωρίς επιπλέον φύλλα.</div>
            ) : (
              <div>
                <b>Ακριβής εφαρμογή</b>
                Οι {x} σελίδες γεμίζουν ακριβώς {sheets(count)} ανά αντίτυπο.{' '}
                {x < 64 ? `Η ${x+1}η σελίδα θα κοστίσει ${sheets(y)} επιπλέον συνολικά.` : 'Έφτασες το όριο των 64 σελίδων.'}
              </div>
            )}
            {count > 1 && (
              <div><b>Σύμπτυξη</b>Αφαίρεσε {pages(x-previous)} ανά αντίτυπο για να μείνεις στις {previous} σελίδες και να εξοικονομήσεις {sheets(y)} συνολικά.</div>
            )}
          </aside>
        )}
      </article>
    </main>
  )
}
