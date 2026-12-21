'use client'

import { useState } from 'react'

const sheets = (n: number) => n === 1 ? '1 φύλλο' : `${n} φύλλα`
const pages = (n: number) => n === 1 ? '1 σελίδα' : `${n} σελίδες`

export default function PrintRun() {
  const [content, setContent] = useState('14')
  const [copies, setCopies] = useState('8')
  const [large, setLarge] = useState(false)
  const x = Number(content)
  const y = Number(copies)
  const badPages = !Number.isInteger(x) || x < 1 || x > 64
  const badCopies = !Number.isInteger(y) || y < 1 || y > 40
  const capacity = large ? 8 : 4
  const count = Math.ceil(x / capacity)
  const total = count * capacity
  const blank = total - x
  const previous = total - capacity

  return (
    <main className="press" lang="el">
      <style>{`
        .press {
          --paper:#f8f6ee; --ink:#142928; --accent:#ae321e; --rule:#bbbdb2;
          min-height:100vh; padding:clamp(16px,5vw,64px) 5%;
          background:var(--paper); color:var(--ink);
          font:16px/1.45 Arial,sans-serif; font-variant-numeric:tabular-nums;
          overflow-wrap:anywhere; color-scheme:light
        }
        .press article {max-width:980px;margin:auto}
        .press header,.press .line {display:flex;align-items:center;justify-content:space-between;gap:12px}
        .press header {padding-bottom:12px;border-bottom:3px solid}
        .press .rubric {font:bold 13px/1.4 Arial,sans-serif;letter-spacing:.1em}
        .press h1 {font:normal clamp(34px,6.6vw,76px)/1.07 Georgia,serif;letter-spacing:-.04em;margin:24px 0 32px}
        .press .desk {display:grid;grid-template-columns:32% 1fr;gap:5%}
        .press .settings {border-top:1px solid;padding:16px 0}
        .press h2,.press p,.press figure {margin:0}
        .press h2 {font:bold 21px/1.3 Georgia,serif}
        .press .field {display:block;margin:20px 0 0;font-weight:bold}
        .press small {font-size:14px;font-weight:400}
        .press .line small,.press figcaption span {white-space:nowrap}
        .press input[type=number] {display:block;width:100%;margin-top:8px;
          border:1px solid #737d78;background:white;padding:8px 12px;color:inherit;
          font:24px Arial,sans-serif;border-radius:2px}
        .press input[aria-invalid=true] {border:2px solid var(--accent)}
        .press .size {display:flex;align-items:center;gap:12px;cursor:pointer;margin:20px 0}
        .press .size small {display:block}
        .press input[type=checkbox] {flex:none;width:24px;height:24px;margin:0;accent-color:var(--ink);cursor:pointer}
        .press .size:has(:checked) b {color:var(--accent)}
        .press button {border:1px solid #737d78;background:transparent;color:inherit;
          font: bold 15px Arial,sans-serif;cursor:pointer;width:100%;min-height:44px}
        .press button:hover {background:#e8e6db}
        .press :focus-visible {outline:3px solid #006cb1;outline-offset:3px}
        .press .plate {background:var(--ink);color:var(--paper);padding:clamp(16px,3vw,32px)}
        .press .numbers {display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:baseline;margin:12px 0 20px}
        .press .numbers b {display:block;font-size:clamp(48px,8vw,88px);line-height:1.04;letter-spacing:-.05em;color:#ffad84}
        .press .numbers div+div {border-left:1px solid #647470;padding-left:12px}
        .press .numbers div+div b {color:inherit;font-size:clamp(34px,5vw,52px)}
        .press figure {border-top:1px solid #647470;padding-top:16px;container-type:inline-size}
        .press figcaption {display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:14px}
        .press figcaption span {color:#ffad84;font-weight:bold}
        .press .strip {display:grid;grid-template-columns:repeat(4,1fr);margin:12px 0;gap:2px}
        @container (min-width:460px) {
          .press .strip:has(.leaf:nth-child(8)) {grid-template-columns:repeat(8,1fr)}
        }
        .press .leaf {display:flex;align-items:end;justify-content:space-between;color:var(--ink);
          background:var(--paper);padding:8px;font:bold 20px Georgia,serif;height:64px}
        .press .leaf:after {content:"";align-self:start;width:40%;height:18px;
          background:repeating-linear-gradient(#838c85 0 2px,transparent 2px 6px)}
        .press .empty {background:repeating-linear-gradient(135deg,#ffbf9e 0 7px,#f49d72 7px 9px)}
        .press .empty:after {display:none}
        .press .advice {padding:20px 0 0}
        .press .advice p {margin-top:12px;max-width:62ch;line-height:1.55;text-wrap:pretty}
        .press .advice p+p {border-top:1px solid var(--rule);padding-top:12px}
        .press .advice b,.press .error {color:var(--accent)}
        .press .error {padding:24px;background:#ffe4d7;border-top:3px solid;font-weight:bold}
        @media(max-width:740px) {
          .press .desk {display:block}
          .press .settings {padding:12px 0 20px}
          .press .field {margin-top:12px}
          .press h1 {margin:16px 0 20px}
          .press .size {margin:16px 0}
        }
        @media(max-width:420px) {
          .press .numbers {font-size:14px}
          .press .leaf {height:52px;padding:6px}
          .press .advice {padding-top:16px}
        }
      `}</style>
      <article>
        <header className="rubric">
          ΜΙΚΡΟ ΤΥΠΟΓΡΑΦΕΙΟ
          <svg width="86" height="22" viewBox="0 0 86 22" aria-hidden="true">
            <circle cx="10" cy="11" r="7" stroke="currentColor" fill="none"/>
            <path d="M0 11h20M10 1v20" stroke="currentColor"/>
            {['#0096ac','#d52658','#ffcd37','#142928'].map((color,i) =>
              <rect key={color} x={30+14*i} y="4" width="14" height="14" fill={color}/>)}
          </svg>
        </header>
        <h1>Φύλλα εκτύπωσης</h1>
        <div className="desk">
          <section className="settings">
            <h2>Διπλωμένο έντυπο</h2>
            <label className="field">
              <span className="line">Σελίδες ανά αντίτυπο <small>1–64</small></span>
              <input data-testid="x" type="number" min="1" max="64" required
                aria-invalid={badPages} value={content} onChange={e => setContent(e.target.value)}/>
            </label>
            <label className="field">
              <span className="line">Αντίτυπα <small>1–40</small></span>
              <input data-testid="y" type="number" min="1" max="40" required
                aria-invalid={badCopies} value={copies} onChange={e => setCopies(e.target.value)}/>
            </label>
            <label className="size">
              <input data-testid="z" type="checkbox" checked={large} onChange={e => setLarge(e.target.checked)}/>
              <span><b>Μεγάλο φύλλο</b><small>{capacity} σελίδες ανά φύλλο</small></span>
            </label>
            <button type="button" data-testid="reset" onClick={() => {
              setContent('14')
              setCopies('8')
              setLarge(false)
            }}>↺ Επαναφορά</button>
          </section>
          <div aria-live="polite">
            {badPages || badCopies ? (
              <p className="error" data-testid="error">
                Χρησιμοποίησε ακέραιους αριθμούς.
                {badPages && ' Δώσε από 1 έως 64 σελίδες ανά αντίτυπο.'}
                {badCopies && ' Δώσε από 1 έως 40 αντίτυπα.'}
              </p>
            ) : <>
              <section className="plate">
                <h2 className="rubric">ΣΥΝΟΛΟ ΕΚΤΥΠΩΣΗΣ</h2>
                <div className="numbers">
                  <div><b data-testid="main">{count*y}</b>{count*y === 1 ? 'φύλλο' : 'φύλλα'}</div>
                  <div><b data-testid="secondary">{blank*y}</b>{blank*y === 1 ? 'λευκή σελίδα' : 'λευκές σελίδες'}</div>
                </div>
                <figure>
                  <figcaption>
                    <strong>Τελευταίο φύλλο ανά αντίτυπο</strong>
                    <span>Με ύλη · {capacity-blank} από {capacity}</span>
                  </figcaption>
                  <div className="strip" aria-hidden="true">
                    {Array.from({length:capacity}, (_,i) => (
                      <span key={i} className={previous+i < x ? 'leaf' : 'leaf empty'}>{previous+i+1}</span>
                    ))}
                  </div>
                  <small>{sheets(count)} ανά αντίτυπο · {blank === 0 ? 'Καμία λευκή σελίδα' :
                    blank === 1 ? `Λευκή η σελίδα ${total}` : `Λευκές οι σελίδες ${x+1}–${total}`}</small>
                </figure>
              </section>
              <section className="advice">
                <h2>Πριν κλείσεις την ύλη</h2>
                <div data-testid="extra">
                  <p>{blank > 0 ? <>
                    <b>Πρόσθεσε {pages(blank)}</b> ανά αντίτυπο για να γεμίσεις και τις {total} χωρίς επιπλέον χαρτί.
                  </> : x === 64 ? <>
                    <b>Έφτασες το όριο των 64 σελίδων.</b> Όλα τα φύλλα είναι γεμάτα.
                  </> : <>
                    Οι {x} σελίδες γεμίζουν ακριβώς {sheets(count)} ανά αντίτυπο.
                    Η {x+1}η σελίδα θα απαιτήσει <b>{sheets(y)} επιπλέον</b> συνολικά.
                  </>}</p>
                  {count > 1 && <p><b>Αφαίρεσε {pages(x-previous)}</b> ανά αντίτυπο.
                    Στις {previous} σελίδες γλιτώνεις {sheets(y)} συνολικά.</p>}
                </div>
              </section>
            </>}
          </div>
        </div>
      </article>
    </main>
  )
}
