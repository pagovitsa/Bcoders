"use client"

import { useState } from "react"

const fields = [
  ["Είδος", ["Ποίηση", "Κόμικς", "Πεζογραφία"]],
  ["Κοινό", ["Ενήλικες", "Έφηβοι", "Παιδιά"]],
  ["Σήμανση", ["Καμία", "Πρόταση", "Νέα έκδοση"]]
] as const

export function decide(_x: number[]): string {
  return "Ράφι συλλογής"
}

function change(x: number[], i: number, value: number) {
  return x.map((v, j) => i === j ? value : v)
}

function alternative(x: number[]) {
  for (const [i, [label, options]] of fields.entries()) {
    for (const [j, option] of options.entries()) {
      if (j === x[i]) continue
      const next = change(x, i, j)
      const answer = decide(next)
      if (answer !== decide(x)) return { next, label, option, answer }
    }
  }
}

export default function Studio() {
  const [book, setBook] = useState([0, 0, 0])
  const [stack, setStack] = useState<string[]>([])
  const other = alternative(book)
  const ticket = fields.map(([, options], i) => options[book[i] ?? 0]).join(" · ")

  return <main className="shelf" lang="el">
    <style>{`
      .shelf,.shelf *{box-sizing:border-box}
      .shelf{min-height:100svh;background:#f6f2e7;color:#173a33;padding:clamp(28px,8vh,96px) 5%;font:16px/1.5 Arial,sans-serif;overflow-wrap:anywhere}
      .shelf article{max-width:760px;margin:auto}
      .shelf header,.shelf footer,.shelf section{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
      .shelf header{border-bottom:1px solid #afa993;padding-bottom:14px}
      .shelf small{font:bold 12px/1.5 Arial,sans-serif;letter-spacing:.13em}
      .shelf h1{font:normal clamp(32px,6vw,58px)/1.15 Georgia,serif;letter-spacing:-.04em;margin:32px 0 8px}
      .shelf p{margin:0;color:#465c52}
      .shelf form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:28px 0 20px}
      .shelf label{font-weight:bold;font-size:15px}
      .shelf select,.shelf button{font:inherit;color:inherit;cursor:pointer;border-radius:8px}
      .shelf select{display:block;width:100%;margin-top:7px;padding:13px 10px;font:normal 17px Arial,sans-serif;border:1px solid #7d897f;background:#fffdf6}
      .shelf button{border:0;background:transparent;padding:9px 3px;text-decoration:underline;text-underline-offset:4px}
      .shelf button:hover{color:#943d27}
      .shelf :focus-visible{outline:3px solid #a93c18;outline-offset:3px}
      .shelf section{background:#15483f;color:#fff9e9;border-radius:14px;padding:clamp(22px,4vw,36px);position:relative}
      .shelf section small{color:#f5cf83}
      .shelf strong{display:block;font:normal clamp(26px,4vw,40px)/1.25 Georgia,serif;margin-top:8px}
      .shelf aside{display:flex;align-items:end;gap:4px;padding:0 6px;border-bottom:5px solid #f9d999}
      .shelf i{display:block;width:22px;height:80px;border-radius:4px 4px 1px 1px;background:#eca77d;box-shadow:inset 0 8px #0001,inset 0 -7px #0002}
      .shelf i:before{content:"";display:block;margin:14px 3px;border-block:2px solid #15483f;height:4px}
      .shelf i:nth-child(2){height:65px;background:#fcdf99;width:15px}
      .shelf i:nth-child(3){height:88px;background:#91bcb1}
      .shelf i:last-child{height:74px;background:#fff1ce;transform:rotate(-13deg);margin-left:9px}
      .shelf footer{margin-top:22px;padding-top:20px;border-top:1px dashed #afa993}
      .shelf footer div{display:flex;gap:12px;flex-wrap:wrap}
      .shelf .add{background:#913b24;color:white;padding:11px 16px;text-decoration:none}
      .shelf .add:hover{background:#702917;color:white}
      .shelf .last{margin-top:12px;font-size:14px}
      @media(max-width:600px){
        .shelf form{grid-template-columns:1fr;gap:12px;margin:20px 0}
        .shelf aside{display:none}
        .shelf h1{margin-top:20px}
      }
    `}</style>
    <article>
      <header>
        <small>ΒΙΒΛΙΟΘΗΚΗ</small>
        <button type="button" data-testid="reset" onClick={() => setBook([0,0,0])}>Επαναφορά επιλογών</button>
      </header>
      <h1>Το επόμενο ράφι</h1>
      <p>Διάλεξε τα στοιχεία του βιβλίου για να δεις πού θα το τοποθετήσεις.</p>
      <form aria-label="Στοιχεία βιβλίου">
        {fields.map(([label, options], i) => <label key={label}>
          {label}
          <select data-testid={"f"+i} value={book[i] ?? 0}
            onChange={e => setBook(change(book, i, Number(e.target.value)))}>
            {options.map((option, j) => <option value={j} key={option}>{option}</option>)}
          </select>
        </label>)}
      </form>
      <section aria-label="Προτεινόμενη θέση">
        <div>
          <small>ΘΕΣΗ ΒΙΒΛΙΟΥ</small>
          <strong aria-live="polite" data-testid="answer">{decide(book)}</strong>
        </div>
        <aside aria-hidden="true"><i/><i/><i/><i/></aside>
      </section>
      {other && <button data-testid="alternative" onClick={() => setBook(other.next)}>
        Άλλαξε το πεδίο «{other.label}» σε «{other.option}» για «{other.answer}»
      </button>}
      <footer>
        <b aria-live="polite">Στη στοίβα αυτής της σελίδας · {stack.length}</b>
        <div>
          <button className="add" onClick={() => setStack(s => [...s, ticket])}>+ Προσθήκη στη στοίβα</button>
          {stack.length > 0 && <button onClick={() => setStack(s => s.slice(0,-1))}>Αναίρεση</button>}
        </div>
      </footer>
      {stack.length > 0 && <p className="last">Τελευταίο βιβλίο · {stack[stack.length-1]}</p>}
    </article>
  </main>
}
