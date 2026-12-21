"use client";

import { useState } from "react";

const fields = [
  ["Μορφή έργου", "Μονή λήψη", "Δίπτυχο", "Σειρά"],
  ["Κατάσταση λεζάντας", "Έτοιμη", "Πρόχειρη", "Απούσα"],
  ["Υλικό υποβολής", "Ψηφιακό αρχείο", "Εκτύπωση", "Και τα δύο"]
] as const;

export function decide(x: number[]): string {
  if (x[1] === 2) return "Αίτημα λεζάντας";
  if (x[1] === 1) return "Επιμέλεια κειμένου";
  return "Αρχείο έκθεσης";
}

function alternative(x: number[]) {
  const current = decide(x);
  for (const [i, [, ...options]] of fields.entries()) {
    for (const [j, name] of options.entries()) {
      if (x[i] === j) continue;
      const next = [...x];
      next[i] = j;
      const answer = decide(next);
      if (answer !== current) return { next, name, answer };
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0]);
  const [mono, setMono] = useState(false);
  const alt = alternative(x);
  return (
    <main className="darkroom">
      <style>{`
        .darkroom,.darkroom *{box-sizing:border-box}
        .darkroom{background:#f5f2ea;color:#1b2826;min-height:100svh;display:grid;place-items:center;padding:clamp(16px,5vw,70px);font:16px/1.45 Arial,sans-serif}
        .darkroom article{width:min(100%,920px);min-width:0}
        .darkroom small{font-size:12px;letter-spacing:.13em;font-weight:700}
        .darkroom header small:before{content:"";display:inline-block;width:12px;height:12px;background:#d04b28;border-radius:50%;margin-right:10px}
        .darkroom h1{font:normal clamp(34px,6.6vw,74px)/1.07 Georgia,serif;letter-spacing:-.04em;margin:12px 0 28px}
        .darkroom .bench{display:grid;grid-template-columns:5fr 6fr;gap:clamp(24px,5vw,64px);border-top:1px solid #9a9d92;padding-top:28px}
        .darkroom section{min-width:0}
        .darkroom label{display:block;font-weight:bold;margin:0 0 20px}
        .darkroom select,.darkroom button{font:inherit;color:inherit;cursor:pointer;min-height:44px}
        .darkroom select{display:block;background:#fffef9;border:1px solid #838a7e;border-radius:5px;width:100%;margin-top:7px;padding:12px;font-weight:400}
        .darkroom button{border:0;background:none;text-decoration:underline;text-underline-offset:4px;padding:4px 0}
        .darkroom button:hover{text-decoration-thickness:2px}
        .darkroom :focus-visible{outline:3px solid #dd602a;outline-offset:3px}
        .darkroom .proof{padding:clamp(16px,3vw,30px);color:#fffdf4;background:#172b29;border-radius:6px;overflow-wrap:anywhere}
        .darkroom .frame{position:relative;border:7px solid #fffdf4}
        .darkroom svg{display:block;width:100%}
        .darkroom i{position:absolute;inset:0;display:flex}
        .darkroom i span{flex:1}
        .darkroom i span+span{border-left:6px solid #fffdf4}
        .darkroom .mono{display:block;margin:0 0 14px auto;font-size:14px}
        .darkroom .mono[aria-pressed=true]{color:#ffb395}
        .darkroom .proof small{color:#ffb395}
        .darkroom h2{font:normal clamp(26px,3.3vw,35px)/1.2 Georgia,serif;margin:6px 0 18px}
        .darkroom .try{border:1px solid #8eaaa4;border-radius:4px;padding:10px 14px;width:100%;text-decoration:none;font-size:15px}
        .darkroom .try:hover{background:#29433f}
        @media(max-width:700px){.darkroom .bench{grid-template-columns:minmax(0,1fr);gap:10px;padding-top:18px}.darkroom label{margin-bottom:10px}.darkroom h1{margin-bottom:18px}}
      `}</style>
      <article>
        <header>
          <small>ΦΩΤΟΓΡΑΦΙΚΗ ΕΚΘΕΣΗ</small>
          <h1>Πριν από το κάδρο</h1>
        </header>
        <div className="bench">
          <section aria-label="Νέα συμμετοχή">
            {fields.map(([label, ...options], i) => (
              <label key={label}>
                {label}
                <select data-testid={`f${i}`} value={x[i]} onChange={e => {
                  const next = [...x];
                  next[i] = Number(e.target.value);
                  setX(next);
                }}>
                  {options.map((name, j) => <option value={j} key={name}>{name}</option>)}
                </select>
              </label>
            ))}
            <button data-testid="reset" onClick={() => { setX([0,0,0]); setMono(false); }}>
              Επαναφορά επιλογών
            </button>
          </section>
          <section className="proof" aria-label="Διαλογή">
            <div className="frame" aria-hidden="true">
              <svg viewBox="0 0 400 142" style={{filter:mono ? "grayscale(1)" : "none"}}>
                <path fill="#f3d9b1" d="M0 0h400v142H0z"/>
                <circle fill="#e5542e" cx="288" cy="48" r="32"/>
                <path fill="#b69574" d="M0 85L96 26l78 42 39-11 110 36 77-46v95H0Z"/>
                <path fill="#4a7473" d="M0 70l67-17 72 26 70 14 67-22 60-10 64-35v116H0Z"/>
                <path fill="#aec5b9" d="M0 91h400v51H0z"/>
                <path fill="#fff0c8" d="M243 96h89l-70 3 48 4-31 2 17 4-34-5 19-4Z"/>
                <path fill="#163632" d="M0 58l37 28 44 14 114 33 60 9H0ZM400 83l-59 27-83 8 142 6Z"/>
              </svg>
              <i>{Array.from({length:(x[0] ?? 0)+1}, (_,i) => <span key={i}/>)}</i>
            </div>
            <button className="mono" aria-pressed={mono} onClick={() => setMono(!mono)}>
              Ασπρόμαυρη προβολή
            </button>
            <small>ΠΡΟΟΡΙΣΜΟΣ</small>
            <h2 data-testid="answer" aria-live="polite">{decide(x)}</h2>
            {alt && <button className="try" data-testid="alternative" onClick={() => setX(alt.next)}>
              Δοκιμή με «{alt.name}» → {alt.answer}
            </button>}
          </section>
        </div>
      </article>
    </main>
  );
}
