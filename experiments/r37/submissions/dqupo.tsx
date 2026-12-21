"use client"

import { useState } from "react"

const fields = [
  ["Είδος", "Ποίηση", "Κόμικς", "Πεζογραφία"],
  ["Κοινό", "Ενήλικες", "Έφηβοι", "Παιδιά"],
  ["Σήμανση", "Καμία", "Πρόταση", "Νέα έκδοση"]
] as const

// Η σημείωση επιστροφής για ένθετο χάρτη δεν αφορά την τοποθέτηση.
export function decide(_x: number[]): string {
  return "Ράφι συλλογής"
}

export default function Studio() {
  const [book, setBook] = useState([0, 0, 0])
  const [total, setTotal] = useState(0)
  return (
    <main className="library">
      <style>{`
        .library,.library *{box-sizing:border-box}
        .library{background:#f4efe4;color:#173b35;padding:clamp(16px,5vw,72px);min-height:100svh;font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
        .library article{max-width:880px;margin:auto}
        .library small{font-size:.77rem;letter-spacing:.14em;font-weight:750}
        .library header{border-top:3px double #56756b;padding-top:16px}
        .library h1,.library h2{font:normal clamp(2.2rem,6vw,4rem)/1.14 Georgia,serif;margin:12px 0}
        .library p{margin:0 0 24px}
        .library .sheet{display:grid;grid-template-columns:1fr 1fr;box-shadow:0 14px 36px #46361612;border-radius:16px;overflow:hidden}
        .library section{padding:clamp(18px,4vw,36px);background:#fffdf8;min-width:0}
        .library label{display:block;font-weight:650;margin-bottom:6px}
        .library select,.library button{font:inherit;color:inherit;min-height:46px;cursor:pointer;max-width:100%}
        .library select{width:100%;background:#fffdf8;border:1px solid #71857e;border-radius:7px;padding:8px;margin-bottom:18px}
        .library button{padding:4px 0;background:none;border:0;text-decoration:underline;text-underline-offset:4px}
        .library button:hover{opacity:.85}
        .library :focus-visible{outline:3px solid #c8591a;outline-offset:3px}
        .library .shelf{background:#153f38;color:#fffdf8;display:flex;flex-direction:column;align-items:flex-start}
        .library .shelf :focus-visible{outline-color:#ffdc95}
        .library svg{width:116px;max-width:100%;margin-bottom:20px}
        .library .shelf small{color:#ffd69c}
        .library h2{font-size:clamp(1.9rem,4vw,2.6rem)}
        .library .count{margin-top:auto;width:100%;padding:10px;background:#ffda99;color:#173b35;font-weight:700;border-radius:7px;text-decoration:none}
        .library footer{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;min-height:48px;width:100%;margin-top:8px;font-size:.92rem}
        @media(max-width:680px){.library .sheet{grid-template-columns:minmax(0,1fr)}.library svg{width:72px;margin-bottom:12px}.library select{margin-bottom:10px}}
      `}</style>
      <article>
        <header>
          <small>ΒΙΒΛΙΟΘΗΚΗ · ΤΑΞΙΝΟΜΗΣΗ</small>
          <h1>Το επόμενο ράφι</h1>
          <p>Διάλεξε τα στοιχεία του βιβλίου για να δεις πού θα το τοποθετήσεις.</p>
        </header>
        <div className="sheet">
          <section aria-label="Στοιχεία βιβλίου">
            {fields.map(([name, ...choices], i) => (
              <div key={name}>
                <label htmlFor={`book-${i}`}>{name}</label>
                <select id={`book-${i}`} data-testid={`f${i}`} value={book[i]}
                  onChange={event => {
                    const value = Number(event.currentTarget.value)
                    setBook(book.map((v, j) => i === j ? value : v))
                  }}>
                  {choices.map((text, j) => <option key={text} value={j}>{text}</option>)}
                </select>
              </div>
            ))}
            <button type="button" data-testid="reset" onClick={() => setBook([0, 0, 0])}>
              Επαναφορά επιλογών
            </button>
          </section>
          <section className="shelf" aria-label="Θέση βιβλίου">
            <svg viewBox="0 0 120 68" aria-hidden="true">
              <rect x="8" y="12" width="17" height="48" rx="2" fill="#ed956e"/>
              <rect x="28" y="2" width="22" height="58" rx="2" fill="#ffda99"/>
              <path d="M32 10h14m-14 40h14M16 19v22" stroke="#153f38" strokeWidth="2"/>
              <path d="M53 18h10v42H53zM66 12l14-4 14 48-14 4z" fill="#98cbb6"/>
              <path d="M1 63h118" stroke="#fffdf8" strokeWidth="3"/>
            </svg>
            <small>ΤΟΠΟΘΕΤΗΣΗ</small>
            <h2 data-testid="answer" aria-live="polite">{decide(book)}</h2>
            <p>Ισχύει η βασική θέση της συλλογής. Δεν υπάρχει ειδική οδηγία τοποθέτησης.</p>
            <button type="button" className="count" onClick={() => setTotal(n => n + 1)}>
              Τοποθέτησα το βιβλίο
            </button>
            <footer>
              <span role="status">Βιβλία στη βάρδια · {total}</span>
              {total > 0 && <button type="button" onClick={() => setTotal(n => Math.max(0, n - 1))}>Αναίρεση</button>}
            </footer>
          </section>
        </div>
      </article>
    </main>
  )
}
