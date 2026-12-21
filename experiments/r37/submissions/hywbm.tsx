"use client"

import * as React from "react"

const fields = [
  ["Μορφή έργου", ["Μονή λήψη", "Δίπτυχο", "Σειρά"]],
  ["Κατάσταση λεζάντας", ["Έτοιμη", "Πρόχειρη", "Απούσα"]],
  ["Υλικό υποβολής", ["Ψηφιακό αρχείο", "Εκτύπωση", "Και τα δύο"]]
] as const

const routes = [
  ["Αρχείο έκθεσης", "Η λεζάντα είναι έτοιμη και δεν απαιτείται έλεγχος της διάταξης."],
  ["Έλεγχος διάταξης", "Η υποβολή περιλαμβάνει εκτύπωση με πολλές εικόνες. Η διάταξη προηγείται της διόρθωσης πρόχειρης λεζάντας."],
  ["Επιμέλεια κειμένου", "Η λεζάντα χρειάζεται διόρθωση και δεν εκκρεμεί έλεγχος διάταξης."],
  ["Αίτημα λεζάντας", "Λείπει η λεζάντα. Ζητήστε την από τον φωτογράφο πριν από κάθε άλλο έλεγχο."]
] as const

function route([form, caption, material]: number[]) {
  if (caption === 2) return 3
  if (form && material) return 1
  return caption === 1 ? 2 : 0
}

export function decide(x: number[]): string {
  return routes[route(x)][0]
}

function alternative(x: number[]) {
  const current = decide(x)
  for (const [i, [field, options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (result !== current) return { field, option, next, result }
    }
  }
}

export default function Studio() {
  const [values, setValues] = React.useState([0, 0, 0])
  const alt = alternative(values)
  return <main className="kadro" lang="el">
    <style>{`
      .kadro{max-width:860px;margin:4vh auto;padding:clamp(16px,4vw,46px);background:#f6f3eb;color:#192f30;font:16px/1.45 Arial,sans-serif;overflow-wrap:anywhere}
      .kadro *{box-sizing:border-box}
      .kadro small{display:block;font:bold 12px/1.5 Arial;letter-spacing:.11em}
      .kadro h1{font:normal clamp(31px,6vw,58px)/1.1 Georgia,serif;margin:10px 0 26px;letter-spacing:-.03em}
      .kadro section{display:grid;grid-template-columns:1fr 1.1fr;border-top:1px solid;padding-top:24px;gap:clamp(20px,4vw,44px)}
      .kadro section>*{min-width:0}
      .kadro label{display:block;font-weight:bold;margin-bottom:18px}
      .kadro select,.kadro button,.kadro summary{font:inherit;cursor:pointer;color:inherit;min-height:44px}
      .kadro select{display:block;font-weight:400;background:#fffefa;width:100%;margin-top:5px;border:1px solid #687977;border-radius:4px;padding:10px}
      .kadro button{background:none;border:0;text-align:left;padding:0;text-decoration:underline;text-underline-offset:4px}
      .kadro :focus-visible{outline:3px solid #1972c1;outline-offset:3px}
      .kadro article{background:#192f30;color:#fffefa;padding:clamp(16px,3vw,26px)}
      .kadro article :focus-visible{outline-color:#ffdc95}
      .kadro svg{display:block;width:100%;margin-bottom:20px}
      .kadro article small{color:#ffce94}
      .kadro h2{font:normal 28px/1.2 Georgia,serif;margin:6px 0}
      .kadro summary{padding:10px 0;text-decoration:underline;text-underline-offset:4px}
      .kadro details{margin-bottom:14px}
      .kadro .try{display:block;background:#ffce94;color:#192f30;padding:12px 14px;text-decoration:none;width:100%;border-radius:4px}
      .kadro strong{display:block;margin-top:3px}
      .kadro .try:hover{background:#ffe5bd}
      @media(max-width:650px){.kadro section{grid-template-columns:minmax(0,1fr);gap:10px}.kadro label{margin-bottom:10px}.kadro{margin:0 auto}}
    `}</style>
    <small>ΦΩΤΟΓΡΑΦΙΚΗ ΕΚΘΕΣΗ · ΠΑΡΑΛΑΒΗ</small>
    <h1>Πριν από το κάδρο</h1>
    <section aria-label="Διαλογή συμμετοχής">
      <div>
        {fields.map(([label, options], i) =>
          <label key={label}>{label}
            <select aria-label={label} data-testid={"f" + i} value={values[i]}
              onChange={event => {
                const next = [...values]
                next[i] = Number(event.currentTarget.value)
                setValues(next)
              }}>
              {options.map((option, j) => <option key={option} value={j}>{option}</option>)}
            </select>
          </label>
        )}
        <button type="button" data-testid="reset" onClick={() => setValues([0, 0, 0])}>
          Επαναφορά επιλογών
        </button>
      </div>
      <article>
        <svg aria-hidden="true" viewBox="0 0 300 86">
          <path fill="#ef986d" d="M0 0h300v86H0z"/>
          <circle fill="#ffebba" cx="241" cy="31" r="20"/>
          <path fill="#a24d39" d="M0 40L68 11l85 39 39-12 108 31v17H0Z"/>
          <path fill="#477674" d="M0 56h300v30H0z"/>
          <path fill="#112427" d="M0 27l91 37 37 4 54 18H0ZM190 86l110-40v40Z"/>
          {(values[0] === 1 ? [150] : values[0] === 2 ? [100, 200] : []).map(x =>
            <rect key={x} x={x-3} width="6" height="86" fill="#192f30"/>
          )}
        </svg>
        <small>ΠΡΟΟΡΙΣΜΟΣ</small>
        <h2 data-testid="answer" aria-live="polite">{decide(values)}</h2>
        <details>
          <summary>Γιατί αυτή η επιλογή;</summary>
          {routes[route(values)][1]}
        </details>
        {alt && <button className="try" type="button" data-testid="alternative"
          onClick={() => setValues(alt.next)}>
          Δοκιμή με «{alt.option}»
          <strong>→ {alt.result}</strong>
        </button>}
      </article>
    </section>
  </main>
}
