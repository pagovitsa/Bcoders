"use client";

import { useState } from "react";

const fields = [
  ["Είδος", "Ποίηση", "Κόμικς", "Πεζογραφία"],
  ["Κοινό", "Ενήλικες", "Έφηβοι", "Παιδιά"],
  ["Σήμανση", "Καμία", "Πρόταση", "Νέα έκδοση"]
] as const;
const initial = [0, 0, 0];

export function decide(_x: number[]): string {
  // Οι σημειώσεις επιστροφών δεν αλλάζουν την τοποθέτηση.
  return "Ράφι συλλογής";
}

export default function Studio() {
  const [book, setBook] = useState(initial);
  const [count, setCount] = useState(0);
  return (
    <main className="folio">
      <style>{`
        .folio,.folio *{box-sizing:border-box}
        .folio{
          background:#f7f3e8;color:#183e36;
          max-width:790px;margin:4vh auto;padding:clamp(16px,5vw,46px);
          border:1px solid #dcd7c7;border-radius:12px;
          font:16px/1.5 system-ui,sans-serif;
          box-shadow:0 12px 38px #372d1610;
        }
        .folio header,.folio footer,.folio .slot,.folio .head{
          display:flex;align-items:center;justify-content:space-between;
          gap:12px;flex-wrap:wrap
        }
        .folio .head{padding-bottom:10px;border-bottom:3px double #88866d;
          font-size:13px;font-weight:700;letter-spacing:.08em;color:#824329}
        .folio h1,.folio h2{font-family:Georgia,serif;font-weight:500;
          line-height:1.13;letter-spacing:-.03em}
        .folio h1{font-size:clamp(32px,6vw,50px);margin:0}
        .folio header{margin:24px 0}
        .folio .choices{display:grid;gap:14px;
          grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr))}
        .folio label{font-size:15px;font-weight:650}
        .folio select,.folio button{
          cursor:pointer;font:inherit;color:inherit;min-height:44px;
          border:0;background:transparent;border-radius:6px
        }
        .folio select{width:100%;display:block;background:#fffef9;
          margin-top:6px;padding:8px 10px;border:1px solid #888c7a;
          font-size:16px;font-weight:400}
        .folio button{text-decoration:underline;text-underline-offset:4px;
          font-size:14px;padding:5px;color:#764026}
        .folio button:hover{background:#e8e1d0}
        .folio :is(button,select):focus-visible{outline:3px solid #1363aa;outline-offset:3px}
        .folio .slot{margin:26px 0 16px;padding:clamp(18px,4vw,32px);
          color:#fffbee;background:#19493f;border-radius:8px}
        .folio small{font-size:14px}
        .folio .slot small{color:#f4d893}
        .folio h2{font-size:clamp(28px,5vw,40px);margin:6px 0 0}
        .folio .done{font-weight:bold;font-size:16px;color:white;background:#994424;
          text-decoration:none;padding:11px 18px}
        .folio .done:hover{background:#74321c}
        .folio .total{display:flex;align-items:center;flex-wrap:wrap;gap:8px;
          min-height:44px;font-size:15px}
        .folio .total b{font: bold 22px Georgia,serif;font-variant-numeric:tabular-nums}
        @media(max-width:540px){
          .folio{margin:0 auto}
          .folio .done{width:100%}
          .folio .slot svg{display:none}
          .folio header{margin:16px 0;gap:4px}
        }
      `}</style>
      <div className="head">
        <span>ΒΙΒΛΙΟΘΗΚΗ</span>
        <span aria-hidden="true">❦</span>
        <span>Ταξινόμηση</span>
      </div>
      <header>
        <h1>Το επόμενο ράφι</h1>
        <button type="button" data-testid="reset" onClick={() => setBook(initial)}>
          Επαναφορά επιλογών
        </button>
      </header>
      <div className="choices">
        {fields.map(([name, ...options], i) => (
          <label key={name}>
            {name}
            <select aria-label={name} data-testid={"f" + i} value={book[i]}
              onChange={event => {
                const next = Number(event.currentTarget.value);
                setBook(prev => prev.map((v, j) => i === j ? next : v));
              }}>
              {options.map((option, j) => <option key={option} value={j}>{option}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="slot">
        <div>
          <small>Θέση βιβλίου</small>
          <h2 data-testid="answer" aria-live="polite">{decide(book)}</h2>
        </div>
        <svg aria-hidden="true" width="116" height="82" viewBox="0 0 116 82">
          <rect x="10" y="13" width="18" height="60" rx="2" fill="#edb45a"/>
          <rect x="31" y="3" width="15" height="70" rx="2" fill="#e9865d"/>
          <rect x="49" y="19" width="13" height="54" rx="2" fill="#bfd0aa"/>
          <g transform="rotate(-20 98 72)">
            <rect x="80" y="9" width="18" height="63" rx="2" fill="#f3e6c6"/>
            <path d="M81 16h16M81 20h16M81 62h16" stroke="#984624" strokeWidth="2"/>
          </g>
          <path d="M13 21h12m-12 42h12M35 10h7m-7 5h7M55 29v23" stroke="#19493f" strokeWidth="2"/>
          <path d="M2 76h112" stroke="#f3e6c6" strokeWidth="4"/>
        </svg>
      </div>
      <footer>
        <button type="button" className="done" onClick={() => setCount(n => n + 1)}>
          Τοποθέτησα το βιβλίο
        </button>
        <div className="total">
          <span role="status">Βιβλία στη βάρδια <b>{count}</b></span>
          {count > 0 && <button type="button" onClick={() => setCount(n => Math.max(0, n - 1))}>
            Αναίρεση
          </button>}
        </div>
      </footer>
    </main>
  );
}
