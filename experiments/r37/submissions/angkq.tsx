"use client";
import {useState} from "react";

const fields = [
  ["Ημέρα παραλαβής", ["Πέμπτη","Παρασκευή","Σάββατο"]],
  ["Προέλευση", ["Μέλη","Μαθήματα","Συνεργάτες"]],
  ["Παρτίδα", ["Μικρή","Μεσαία","Μεγάλη"]]
] as const;

function rules([day,source,size]: number[]) {
  return {
    lesson: source === 1 && (size === 1 || size === 2),
    late: (day === 1 || day === 2) && (size === 0 || size === 1)
  };
}

export function decide(x: number[]): string {
  const {lesson,late} = rules(x);
  return lesson ? "Τρίτη πρωί" : late ? "Τρίτη βράδυ" : "Δευτέρα βράδυ";
}

function change(x:number[], i:number, value:number) {
  return x.map((n,j) => i === j ? value : n);
}

function alternative(x:number[]) {
  for (const [i,[field,options]] of fields.entries()) {
    for (const [value,name] of options.entries()) {
      if (value === x[i]) continue;
      const next = change(x,i,value);
      const slot = decide(next);
      if (slot !== decide(x)) return {field,name,next,slot};
    }
  }
}

export default function Studio() {
  const [x,setX] = useState([0,0,0]);
  const {lesson,late} = rules(x);
  const alt = alternative(x);
  return <main className="kiln" lang="el">
    <style>{`
      .kiln,.kiln *{box-sizing:border-box}
      .kiln{margin:4vh auto;width:100%;max-width:760px;background:#fbf6ed;color:#30251e;border:1px solid #dfcfbb;border-radius:22px;font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere;box-shadow:0 12px 35px #58391f10;--p:clamp(16px,4vw,36px);padding:var(--p)}
      .kiln header,.kiln .row{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .kiln header{border-bottom:1px solid #dfcfbb;margin-bottom:20px}
      .kiln header svg{width:26%;flex:none;align-self:end}
      .kiln small{font-weight:bold;font-size:12px;letter-spacing:.1em;color:#903e28}
      .kiln h1{font:normal clamp(30px,5vw,47px)/1.07 Georgia,serif;margin:9px 0 24px;letter-spacing:-.03em}
      .kiln button,.kiln select,.kiln summary{font:inherit;color:inherit;cursor:pointer;min-height:44px}
      .kiln button{padding:0;background:none;color:#883a24;border:none;text-decoration:underline;text-underline-offset:4px}
      .kiln button:hover,.kiln summary:hover{text-decoration-thickness:2px}
      .kiln .row{font-size:14px;flex-wrap:wrap;gap:4px}
      .kiln .inputs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:16px;margin:12px 0 24px}
      .kiln label{font-size:14px;font-weight:600;min-width:0}
      .kiln select{display:block;width:100%;background:#fffdf9;border:1px solid #917763;border-radius:9px;padding:10px;font:normal 16px system-ui;margin-top:6px}
      .kiln section{background:#193f3c;color:#fff8e9;border-radius:15px;padding:20px var(--p) 10px}
      .kiln section strong{display:block;font:normal clamp(26px,5vw,41px)/1.2 Georgia,serif;margin:5px 0 18px}
      .kiln summary{padding:10px 0;color:#ffdcad;font-size:15px;border-top:1px solid #ffffff40;text-decoration:underline;text-underline-offset:4px}
      .kiln p{margin:2px 0 12px}
      .kiln .alt{width:100%;margin-top:14px;padding:12px;border-radius:10px;text-decoration:none;background:#f3e2d3;text-align:left;color:#713119;font-size:15px}
      .kiln .alt:hover{background:#eed4c1}
      .kiln :focus-visible{outline:3px solid #1770b0;outline-offset:3px}
      .kiln summary:focus-visible{outline-color:#ffc990}
    `}</style>
    <header>
      <div>
        <small>ΕΡΓΑΣΤΗΡΙ ΚΕΡΑΜΙΚΗΣ</small>
        <h1>Η βάρδια του πηλού</h1>
      </div>
      <svg viewBox="0 0 180 128" aria-hidden="true">
        <circle cx="97" cy="68" r="59" fill="#f3d9b6"/>
        <path d="M66 8h42l-4 21q0 8 17 20 33 25-6 79H57Q20 78 52 49q18-12 18-20Z" fill="#b95132"/>
        <path d="M67 16h40M47 58h79M40 77h94M42 68l11-7 11 11 11-11 11 11 11-11 11 11 11-11 11 7" stroke="#f8d2ae" strokeWidth="3" fill="none"/>
        <path d="M0 85h78q-4 29-25 34v9H25v-9Q4 114 0 85" fill="#315953"/>
        <path d="M112 83q0-12 9-17V55h26v11q10 6 10 17v45h-45Z" fill="#db9151"/>
        <path d="M157 85q32-6 5 19l-5 5" fill="none" stroke="#db9151" strokeWidth="7"/>
      </svg>
    </header>
    <div className="row">
      <b>Στοιχεία παραλαβής</b>
      <button type="button" data-testid="reset" onClick={()=>setX([0,0,0])}>Επαναφορά</button>
    </div>
    <div className="inputs">
      {fields.map(([label,options],i)=><label key={label}>{label}
        <select aria-label={label} data-testid={"f"+i} value={x[i]}
          onChange={e=>setX(change(x,i,Number(e.target.value)))}>
          {options.map((name,j)=><option value={j} key={name}>{name}</option>)}
        </select>
      </label>)}
    </div>
    <section>
      Ψήσιμο επόμενης εβδομάδας
      <strong data-testid="answer" aria-live="polite">{decide(x)}</strong>
      <details>
        <summary>Γιατί αυτή η βάρδια;</summary>
        <p>{lesson ? "Οι μεσαίες και μεγάλες παρτίδες μαθημάτων έχουν προτεραιότητα."
          : late ? "Η παραλαβή έγινε Παρασκευή ή Σάββατο και η παρτίδα είναι μικρή ή μεσαία."
          : "Δεν ισχύει ειδικός κανόνας. Εφαρμόζεται το κανονικό πρόγραμμα."}
          {lesson && late && " Ο κανόνας των μαθημάτων υπερισχύει της ημέρας παραλαβής."}</p>
      </details>
    </section>
    {alt && <button className="alt" type="button" data-testid="alternative" onClick={()=>setX(alt.next)}>
      Δοκίμασε «{alt.name}» στο πεδίο «{alt.field}» → <b>{alt.slot}</b>
    </button>}
  </main>;
}
