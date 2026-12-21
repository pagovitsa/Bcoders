"use client"

import { useState } from "react"

const fields = [
  ["Μέγεθος παρέας", ["Δυάδα", "Τριάδα", "Τετράδα"]],
  ["Υλικά", ["Κάρτες", "Ταμπλό", "Μινιατούρες"]],
  ["Ύφος παιχνιδιού", ["Ήσυχο", "Με συζήτηση", "Με κινήσεις"]]
] as const

export function decide(x: number[]): string {
  return x[0] && x[1] ? "Μεγάλος πάγκος" : "Κεντρικό τραπέζι"
}

function change(x: number[], field: number, option: number) {
  return x.map((v, i) => i === field ? option : v)
}

function alternative(x: number[]) {
  for (const [i, [name, options]] of fields.entries()) {
    for (const [j, label] of options.entries()) {
      if (j === x[i]) continue
      const next = change(x, i, j)
      const result = decide(next)
      if (result !== decide(x)) return { next, name, label, result }
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const alt = alternative(x)
  const seats = 2 + (x[0] ?? 0)
  const wide = Boolean(x[0] && x[1])
  return <main className="cafe">
    <style>{`
      .cafe,.cafe *{box-sizing:border-box}
      .cafe{margin:4vh auto;max-width:860px;background:#faf5e8;color:#173f34;padding:clamp(16px,4vw,40px);border:1px solid #e6decb;border-radius:26px;font:16px/1.45 system-ui,sans-serif}
      .cafe header,.cafe strong{display:flex;align-items:center;gap:10px}
      .cafe header{justify-content:space-between;font-size:14px;flex-wrap:wrap}
      .cafe i{display:block;width:30px;height:30px;transform:rotate(-12deg);background:#bb472c;border-radius:8px;position:relative}
      .cafe i:before{content:"";position:absolute;inset:12px;background:white;border-radius:50%;box-shadow:-7px -7px white,7px 7px white}
      .cafe button,.cafe select{font:inherit;color:inherit;cursor:pointer;background:transparent;border:1px solid #8e9c8b;border-radius:12px;padding:10px 14px;min-height:44px}
      .cafe button:hover,.cafe summary:hover{background:#ffdf9b}
      .cafe :focus-visible{outline:3px solid #99432a;outline-offset:3px}
      .cafe h1{font:bold clamp(32px,6vw,56px)/1.1 Georgia,serif;letter-spacing:-.04em;margin:28px 0}
      .cafe article{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,274px),1fr));gap:26px}
      .cafe label{display:block;font-weight:650;font-size:14px}
      .cafe label+label{margin-top:17px}
      .cafe select{display:block;width:100%;margin-top:6px;background:#fffdf7;font:500 17px/1.4 system-ui;padding:12px}
      .cafe section{display:grid;place-items:center;align-content:center;background:#124337;color:white;text-align:center;padding:20px 10px;border-radius:20px}
      .cafe svg{width:min(230px,100%);display:block}
      .cafe small{color:#fdd58b;font-weight:650;letter-spacing:.06em}
      .cafe h2{margin:5px 0 0;font:700 clamp(22px,3vw,29px)/1.2 Georgia,serif}
      .cafe .swap{display:block;width:100%;text-align:left;background:#ffe7b7;border-color:#e4bf79;margin-top:22px}
      .cafe .swap:hover{background:#ffda8b}
      .cafe summary{cursor:pointer;width:fit-content;font-weight:650;padding:10px 0}
      .cafe details{margin-top:16px;font-size:15px}
    `}</style>
    <header>
      <strong><i aria-hidden="true"/>Καφέ επιτραπέζιων</strong>
      <button data-testid="reset" onClick={() => setX([0,0,0])}>Νέα παρέα</button>
    </header>
    <h1>Πού παίζουμε;</h1>
    <article>
      <div>
        {fields.map(([name, options], i) =>
          <label key={name}>{name}
            <select data-testid={"f"+i} value={x[i]}
              onChange={e => setX(change(x, i, Number(e.target.value)))}>
              {options.map((label,j) => <option key={label} value={j}>{label}</option>)}
            </select>
          </label>
        )}
      </div>
      <section>
        <small>{seats} παίκτες</small>
        <svg viewBox="0 0 240 162" aria-hidden="true">
          {[0,180,90,270].slice(0,seats).map(a =>
            <rect key={a} transform={`rotate(${a} 120 81)`} x="97" y={a%180 ? wide ? -32 : -2 : 8}
              width="46" height="27" rx="11" fill="#9ad5b2"/>
          )}
          <rect x={wide?35:65} y="30" width={wide?170:110} height="102" rx={wide?21:51}
            fill="#f3b75b" stroke="#124337" strokeWidth="5"/>
          <g transform="rotate(-16 120 81)">
            <rect x="95" y="58" width="31" height="45" rx="5" fill="#bd4126" stroke="#fff9dc" strokeWidth="3"/>
            <rect x="115" y="63" width="32" height="45" rx="5" fill="#fff9dc" transform="rotate(32 131 85)"/>
            <path fill="#bd4126" d="M131 73l8 12-8 12-8-12z"/>
          </g>
        </svg>
        <h2 data-testid="answer" aria-live="polite">{decide(x)}</h2>
      </section>
    </article>
    {alt && <button className="swap" data-testid="alternative" onClick={() => setX(alt.next)}>
      Αλλαγή στο πεδίο «{alt.name}»<br/><b>{alt.label} → {alt.result}</b>
    </button>}
    <details>
      <summary>Πότε χρειάζεται πάγκος;</summary>
      Για τρεις ή τέσσερις παίκτες με ταμπλό ή μινιατούρες. Το ύφος του παιχνιδιού δεν αλλάζει την επιλογή.
    </details>
  </main>
}
