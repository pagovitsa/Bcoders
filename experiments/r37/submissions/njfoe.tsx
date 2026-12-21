"use client";

import { useState } from "react";

const fields = [
  { label: "Τιράζ", options: ["Μικρό", "Μεσαίο", "Μεγάλο"] },
  { label: "Εργασία", options: ["Δίπλωμα", "Κοπή", "Διάτρηση"] },
  { label: "Υλικό", options: ["Χαρτόνι", "Χαρτί γραφής", "Ιλουστρασιόν"] }
];

export function decide(x: number[]): string {
  return x[0] === 0 ? "Πάγκος χειρός" : "Αυτόματη γραμμή";
}

function replace(x: number[], field: number, value: number) {
  return x.map((v, i) => i === field ? value : v);
}

function alternative(x: number[]) {
  const current = decide(x);
  for (const [i, field] of fields.entries()) {
    for (const [j, option] of field.options.entries()) {
      if (x[i] === j) continue;
      const next = replace(x, i, j);
      const result = decide(next);
      if (current !== result) return { next, label: field.label, option, result };
    }
  }
}

export default function Studio() {
  const [job, setJob] = useState([0, 0, 0]);
  const [saved, setSaved] = useState<number[] | null>(null);
  const alt = alternative(job);

  return (
    <main className="press" lang="el">
      <style>{`
        .press,.press *{box-sizing:border-box}
        .press{color:#152331;background:#e6e5df;min-height:100svh;display:grid;place-items:center;
          padding:clamp(10px,4vw,48px);font:16px/1.45 Arial,sans-serif}
        .press article{width:min(100%,790px);min-width:0;background:#fffdf6;padding:clamp(16px,4.5vw,44px);
          box-shadow:0 2px 3px #15233122,0 16px 40px #15233112;overflow-wrap:anywhere}
        .press header,.press footer,.press .line{display:flex;align-items:center;gap:12px;
          justify-content:space-between;flex-wrap:wrap}
        .press header{border-bottom:2px solid;padding-bottom:14px}
        .press small{font:bold 12px/1.5 monospace;letter-spacing:1.6px}
        .press .inks{height:16px;width:72px;background:linear-gradient(90deg,#00abd8 25%,#e80360 25% 50%,#ffda00 50% 75%,#152331 75%)}
        .press h1{font:800 clamp(26px,5vw,49px)/1.08 Arial,sans-serif;letter-spacing:-.045em;
          margin:28px 0 10px}
        .press p{margin:0 0 26px;color:#42505b}
        .press .settings{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
        .press label{font-weight:bold;font-size:15px}
        .press select,.press button{border:1px solid #59616a;background:transparent;
          font:inherit;color:inherit;cursor:pointer;min-height:44px;border-radius:4px;
          padding:9px 12px;max-width:100%}
        .press select{display:block;width:100%;margin-top:6px;background:#fff;font:16px Arial,sans-serif}
        .press :is(select,button):focus-visible{outline:3px solid #006cb1;outline-offset:3px}
        .press .station{background:#152331;color:white;padding:22px;margin-top:26px;
          border-left:7px solid #ffda00}
        .press .station small{color:#ffda00}
        .press .station strong{display:block;font-size:clamp(22px,4vw,34px);line-height:1.2;margin-top:6px}
        .press .switch{display:block;text-align:left;width:100%;margin-top:12px;
          font-weight:bold;background:#fff4bb;border-color:#967519}
        .press footer{margin-top:28px;border-top:2px dashed #aaada9;padding-top:18px;font-size:15px}
        .press .reset{border-color:transparent;text-decoration:underline;text-underline-offset:4px}
        .press button:hover{background:#152331;color:white}
        .press .line{width:100%;color:#364553}
        @media(max-width:650px){.press .settings{grid-template-columns:minmax(0,1fr);gap:10px}
          .press h1{margin-top:18px}.press p{margin-bottom:16px}.press .station{padding:16px;margin-top:18px}}
      `}</style>
      <article>
        <header><small>ΤΥΠΟΓΡΑΦΕΙΟ / ΦΙΝΙΡΙΣΜΑ</small><span className="inks" aria-hidden="true" /></header>
        <h1>Μετά το πιεστήριο</h1>
        <p>Διάλεξε τα στοιχεία της εκτύπωσης για να δεις πού θα πάνε τα φύλλα.</p>
        <div className="settings">
          {fields.map(({ label, options }, i) => (
            <label key={label}>{label}
              <select aria-label={label} data-testid={`f${i}`} value={job[i]}
                onChange={e => setJob(replace(job, i, Number(e.target.value)))}>
                {options.map((name, j) => <option key={name} value={j}>{name}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className="station">
          <small>ΣΤΑΘΜΟΣ ΦΙΝΙΡΙΣΜΑΤΟΣ</small>
          <strong data-testid="answer" aria-live="polite">{decide(job)}</strong>
        </div>
        {alt && <button type="button" className="switch" data-testid="alternative"
          onClick={() => setJob(alt.next)}>
          Αλλαγή σε «{alt.option}» ({alt.label}) → {alt.result}
        </button>}
        <footer>
          <button type="button" onClick={() => setSaved(job)}>Κράτησε τη ρύθμιση</button>
          <button type="button" className="reset" data-testid="reset"
            onClick={() => setJob([0, 0, 0])}>Επαναφορά αρχικών τιμών</button>
          {saved && <div className="line">
            <span>{fields.map((f, i) => f.options[saved[i]!]).join(" · ")}</span>
            <button type="button" onClick={() => setJob(saved)}>Ανάκληση ρύθμισης</button>
          </div>}
        </footer>
      </article>
    </main>
  );
}
