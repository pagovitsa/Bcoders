'use client'

import { useState } from 'react'

function notes(size: number) {
  const step = Math.min(16, 136 / size)
  return <svg viewBox="0 0 144 36" aria-hidden="true">
    <path d="M0 10h144M0 15h144M0 20h144M0 25h144M0 30h144" stroke="currentColor" opacity=".23"/>
    {Array.from({ length: size }, (_, i) =>
      <g key={i} fill="currentColor" transform={`translate(${72 + step * (i - (size - 1) / 2)} ${[25,20,22.5,17.5,20,25,27.5,22.5][i % 8]}) scale(${Math.min(1, step / 10)} 1)`}>
        <ellipse rx="4.3" ry="3" transform="rotate(-25)"/>
        <path d="M3 0v-15h1v15z"/>
      </g>
    )}
  </svg>
}

function Roll({ total, capacity }: { total: number, capacity: number }) {
  const [called, setCalled] = useState<number[]>([])
  const count = Math.ceil(total / capacity)
  const big = total % count
  const small = Math.floor(total / count)
  const sizes = Array.from({ length: count }, (_, i) => small + Number(i < big))
  const done = called.reduce((sum, i) => sum + sizes[i], 0)
  return <>
    <section aria-live="polite">
      <div><strong data-testid="main">{count}</strong>Ελάχιστος αριθμός ομάδων</div>
      <div><strong data-testid="secondary">{big}</strong>Μεγαλύτερες ομάδες</div>
      <p>Μέχρι {capacity} {capacity === 1 ? 'χορωδός' : 'χορωδοί'} ανά ομάδα.
        {' '}{big ? <>{big === 1 ? 'Η πρώτη έχει' : 'Οι πρώτες ' + big + ' έχουν από'} <b>{small + 1}</b> και οι υπόλοιπες από <b>{small}</b>.</> :
          <>Όλες οι ομάδες έχουν το ίδιο μέγεθος, <b>{small}</b> {small === 1 ? 'χορωδό' : 'χορωδούς'} η καθεμία.</>}
      </p>
    </section>
    <article data-testid="extra">
      <header>
        <h2>Σειρά κλήσης</h2>
        <span role="status">Κλήθηκαν <b>{done} / {total}</b></span>
      </header>
      <p>Αρίθμησε τους χορωδούς από το 1 μέχρι το {total} με τη σειρά που στέκονται.
        Κάλεσε κάθε αριθμό μία φορά και πάτησε την κάρτα της ομάδας όταν τελειώσεις.</p>
      <div className="cards">
        {sizes.map((size, i) => {
          const first = i * small + Math.min(i, big) + 1
          const marked = called.includes(i)
          return <button key={i} className={i < big ? 'large' : ''} aria-pressed={marked}
            onClick={() => setCalled(marked ? called.filter(k => k !== i) : [...called, i])}>
            Ομάδα {i + 1} {marked && <i aria-hidden="true">✓</i>}
            <strong>{first}{size > 1 && '–' + (first + size - 1)}</strong>
            {size} {size === 1 ? 'χορωδός' : 'χορωδοί'}
            {notes(size)}
          </button>
        })}
      </div>
      <p>Κάθε νότα αντιστοιχεί σε έναν χορωδό. Τα διαστήματα είναι συνεχόμενα, χωρίς επαναλήψεις.
        {big ? ' Οι ομάδες διαφέρουν μόνο κατά ένα άτομο γιατί οι επιπλέον χορωδοί μοιράστηκαν σε διαφορετικές ομάδες.' :
          ' Ο χωρισμός είναι ισομερής γιατί ο αριθμός των χορωδών διαιρείται ακριβώς με το πλήθος των ομάδων.'}</p>
    </article>
  </>
}

export default function Studio() {
  const [x, setX] = useState('37')
  const [y, setY] = useState('8')
  const [z, setZ] = useState(false)
  const [reset, setReset] = useState(0)
  const badX = !Number.isInteger(+x) || +x < 3 || +x > 240
  const badY = !Number.isInteger(+y) || +y < 2 || +y > 24
  return <main lang="el">
    <style>{`
      body{margin:0;background:#f8f6ef;color:#143d38;font:16px/1.45 Arial,sans-serif}
      main{width:min(1090px,92%);margin:clamp(20px,5vw,68px) auto}
      header,label>span{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      h1,h2{font:normal clamp(27px,5vw,58px)/1.15 Georgia,serif;letter-spacing:-.04em;margin:0}
      h1{display:flex;align-items:center;gap:.32em}
      h1 svg{width:1.04em;flex:none;color:#b74523}
      h2{font-size:clamp(25px,3vw,36px)}
      button,input{color:inherit;font:inherit;cursor:pointer}
      header button{border:1px solid #81948a;border-radius:30px;padding:10px 18px;background:transparent}
      button:hover{background:#e2eadf}
      :focus-visible{outline:3px solid #115cba;outline-offset:3px}
      form{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;align-items:center;border-top:1px solid;margin:24px 0;padding-top:24px}
      label{font-weight:bold;cursor:pointer}
      small{font-weight:normal;color:#4f625a;display:block;font-size:14px}
      input[type=number]{cursor:text;padding:10px 14px;width:100%;margin-top:7px;background:#fffefa;border:1px solid #82968b;border-radius:6px;font-size:24px}
      input[aria-invalid=true]{border:2px solid #ad2c09}
      label:last-child{display:flex;align-items:center;gap:12px}
      input[type=checkbox]{width:24px;height:24px;accent-color:#143d38;margin:0;flex:none}
      [role=alert]{color:#90280c}
      section{display:grid;grid-template-columns:1fr 1fr 1.4fr;align-items:center;background:#143d38;color:#fffefa;border-radius:12px;padding:25px 0}
      section>*{padding:0 clamp(16px,3vw,36px)}
      section div+div{border-left:1px solid #66877f}
      strong{display:block;font:normal clamp(52px,6vw,78px)/1 Georgia,serif;margin-bottom:8px;color:#ffda8b}
      section p{margin:0;font-size:18px}
      article{margin-top:36px}
      article header{position:sticky;top:0;z-index:1;background:#f8f6ef;padding:8px 0;border-bottom:1px solid #81948a}
      article p{max-width:76ch;color:#425853;margin:12px 0 20px}
      article b{padding-left:6px}
      .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(172px,1fr));gap:14px}
      .cards button{scroll-margin-top:7rem;text-align:left;padding:16px;border:1px solid #ccd3c8;border-top:5px solid currentColor;border-radius:7px;background:#fffefa;font-size:15px}
      .cards button.large{color:#a53a1a}
      .cards button:hover{border-color:currentColor}
      .cards button[aria-pressed=true]{background:#e2ece3}
      i{float:right;width:22px;height:22px;border-radius:50%;text-align:center;font-style:normal;background:#143d38;color:white}
      .cards strong{color:inherit;font:bold clamp(28px,3.2vw,40px)/1.15 Arial,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.02em;white-space:nowrap;margin:17px 0 2px}
      .cards svg{display:block;width:100%;margin-top:14px}
      @media(max-width:850px){
        form,section{grid-template-columns:1fr 1fr}
        label:last-child,section p{grid-column:1/-1}
        section p{margin-top:16px;font-size:16px}
      }
      @media(max-width:530px){
        form{grid-template-columns:1fr;gap:14px;margin:14px 0;padding-top:14px}
        header button{font-size:14px;padding:8px 14px;margin-left:auto}
        .cards{grid-template-columns:1fr 1fr;gap:8px}
        .cards button{padding:10px;font-size:14px}
        section{font-size:14px;padding:18px 0}
        section>*{padding:0 12px}
        article{margin-top:24px}
      }
    `}</style>
    <header>
      <h1>{notes(5)}Χωρισμός χορωδίας</h1>
      <button data-testid="reset" onClick={() => {
        setX('37')
        setY('8')
        setZ(false)
        setReset(reset + 1)
      }}>↺ Επαναφορά</button>
    </header>
    <form key={reset} onSubmit={e => e.preventDefault()}>
      <label><span>Χορωδοί <small>3–240</small></span>
        <input data-testid="x" type="number" required min={3} max={240} step={1} value={x}
          aria-invalid={badX} onChange={e => setX(e.target.value)}/>
      </label>
      <label><span>Όριο ατόμων ανά ομάδα <small>2–24</small></span>
        <input data-testid="y" type="number" required min={2} max={24} step={1} value={y}
          aria-invalid={badY} onChange={e => setY(e.target.value)}/>
      </label>
      <label>
        <input data-testid="z" type="checkbox" checked={z} onChange={e => setZ(e.target.checked)}/>
        <div>Θέση για δάσκαλο<small>Δέσμευσε μία θέση σε κάθε ομάδα</small></div>
      </label>
    </form>
    {badX || badY ? <p role="alert" data-testid="error">
      {badX && 'Δώσε ακέραιο αριθμό χορωδών από 3 έως 240. '}
      {badY && 'Δώσε ακέραιο όριο ατόμων από 2 έως 24.'}
    </p> : <Roll key={[x, y, z, reset].join('-')} total={+x} capacity={+y - Number(z)}/>}
  </main>
}
