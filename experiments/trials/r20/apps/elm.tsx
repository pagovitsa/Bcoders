'use client'

import { useState } from 'react'

export default function Studio() {
  const [x, setX] = useState('37')
  const [y, setY] = useState('8')
  const [z, setZ] = useState(false)
  const people = Number(x), limit = Number(y)
  const badX = !Number.isInteger(people) || people < 3 || people > 240
  const badY = !Number.isInteger(limit) || limit < 2 || limit > 24
  const capacity = limit - Number(z)
  const count = Math.ceil(people / capacity)
  const small = Math.floor(people / count)
  const larger = people % count
  const seats = Math.ceil(people / (count - 1))
  const trial = seats + Number(z)
  const groups = Math.ceil(people / seats)

  return <main lang="el">
    <style>{`
      body{background:#f9f6ec}
      main{--ink:#302427;--wine:#712039;--line:#cfc5b7;--muted:#6d5f5a;
        color:var(--ink);font:16px/1.45 Arial,sans-serif;max-width:1180px;
        margin:auto;padding:clamp(16px,4vw,48px)}
      header,aside,footer,.keys,.check{display:flex;align-items:center;gap:12px}
      header{justify-content:space-between;border-top:4px solid var(--wine);
        padding:24px 0;color:var(--wine)}
      header b,li span{font-size:13px;letter-spacing:.12em;text-transform:uppercase}
      header svg{width:26%;max-width:260px}
      h1,h2,p,ol{margin:0}
      h1,h2,li strong,aside strong{font-family:Georgia,'Times New Roman',serif}
      h1{font-size:clamp(32px,5vw,60px);font-weight:400;line-height:1.12;margin-top:8px}
      h2{font-size:27px;line-height:1.2}
      article{display:grid;grid-template-columns:26% 1fr;gap:4%}
      section{border-top:1px solid var(--ink);padding-top:20px}
      label{display:block;font-weight:bold;margin:20px 0}
      label span{float:right;color:var(--muted);font-size:14px;font-weight:400}
      input,button{color:inherit;font:inherit}
      input[type=number]{background:#fffdf7;border:1px solid #94847c;
        width:100%;margin-top:6px;border-radius:4px;font-size:24px;padding:8px 12px}
      input:invalid{border:2px solid #a41624}
      .check input{flex:none;width:22px;height:22px;margin:0;accent-color:var(--wine)}
      .check{cursor:pointer;font-weight:400}
      button{cursor:pointer;color:var(--wine);font-weight:bold;background:none;
        border:0;padding:10px 0;text-decoration:underline;text-underline-offset:4px}
      button:hover{color:#ac2144}
      :focus-visible{outline:3px solid #176a87;outline-offset:3px}
      [role=alert]{padding:20px;background:#ffe5de;color:#8f1323}
      aside{background:var(--wine);color:#fffaf0;padding:24px;gap:0}
      aside p{width:50%;display:grid;font-weight:bold;font-size:17px}
      aside p+p{border-left:1px solid #c28393;padding-left:6%}
      aside strong{font-weight:400;font-size:72px;line-height:1.15}
      aside small{font-weight:400;color:#ffe0cc}
      footer{justify-content:space-between;background:#efe5d6;padding:12px 20px;
        margin-top:4px;font-size:15px}
      footer button{border:1px solid;padding:10px 16px;flex:none;text-decoration:none}
      footer button:hover{background:white}
      h2+p{margin:6px 0 16px}
      div>h2{margin-top:28px}
      ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(124px,1fr));
        list-style:none;gap:8px;padding:0}
      li{display:grid;justify-items:center;align-content:start;
        padding:12px 6px;background:#fffdf7;border-top:3px solid var(--line)}
      li.big{border-color:var(--wine);background:#f6e5e0}
      li span{color:var(--wine);font-weight:bold}
      li strong{font-size:30px;font-weight:400;letter-spacing:-.03em}
      li small{font-size:14px}
      .seats{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;width:92px;margin-top:10px}
      i{display:inline-block;width:8px;height:8px;border-radius:50%;
        border:1px solid var(--wine);background:var(--wine)}
      i.free{background:none}
      i.teacher{background:#86611b;border-color:#86611b;border-radius:0}
      .keys{font-size:14px;color:var(--muted);flex-wrap:wrap;margin:16px 0;gap:6px 16px}
      .keys i{margin-right:5px}
      @media(max-width:900px){
        article{grid-template-columns:1fr;gap:20px}
        section{display:grid;grid-template-columns:1fr 1fr;gap:12px}
        section h2{grid-column:1/-1}
        label{margin:0}
        section button{justify-self:end}
      }
      @media(max-width:580px){
        header{padding:16px 0}
        header svg{display:none}
        label{font-size:15px;display:flex;flex-direction:column;justify-content:end}
        .check,section button{grid-column:1/-1;justify-self:start}
        .check{flex-direction:row}
        section{padding-top:12px}
        aside{padding:16px 12px;align-items:start}
        aside p{font-size:15px;padding-right:4px}
        aside p+p{padding-left:12px}
        aside strong{font-size:54px}
        footer{display:block;padding:12px}
        footer button{margin-top:10px}
      }
    `}</style>
    <header>
      <div><b>Πρόβα χορωδίας</b><h1>Χωρισμός σε ομάδες</h1></div>
      <svg viewBox="0 0 240 86" fill="currentColor" aria-hidden="true">
        <path stroke="currentColor" d="M0 22H240M0 34H240M0 46H240M0 58H240M0 70H240"/>
        <path d="M37 58V16L98 4V46H96V14L39 26V58ZM158 64V22L212 10V52H210V20L160 32V64Z"/>
        {[[31,58],[90,46],[152,64],[204,52]].map(([a,b]) =>
          <ellipse key={a} cx={a} cy={b} rx="9" ry="6" transform={`rotate(-24 ${a} ${b})`}/>)}
      </svg>
    </header>
    <article>
      <section>
        <h2>Στοιχεία πρόβας</h2>
        <label>Χορωδοί <span>3–240</span>
          <input type="number" required min={3} max={240} step={1} data-testid="x"
            value={x} onChange={e => setX(e.target.value)} aria-invalid={badX}/>
        </label>
        <label>Όριο ανά ομάδα <span>2–24 άτομα</span>
          <input type="number" required min={2} max={24} step={1} data-testid="y"
            value={y} onChange={e => setY(e.target.value)} aria-invalid={badY}/>
        </label>
        <label className="check">
          <input type="checkbox" data-testid="z" checked={z} onChange={e => setZ(e.target.checked)}/>
          Κράτησε μία θέση για δάσκαλο σε κάθε ομάδα
        </label>
        <button data-testid="reset" onClick={() => {setX('37'); setY('8'); setZ(false)}}>↺ Επαναφορά</button>
      </section>
      {badX || badY ? <p role="alert" data-testid="error">
        Δώσε ακέραιες τιμές. {badX && 'Χορωδοί από 3 έως 240. '} {badY && 'Άτομα ανά ομάδα από 2 έως 24.'}
      </p> : <div>
        <aside aria-live="polite">
          <p>Ελάχιστος αριθμός ομάδων<strong data-testid="main">{count}</strong>
            <small>Θέσεις χορωδών ανά ομάδα · {capacity}</small></p>
          <p>Μεγαλύτερες ομάδες<strong data-testid="secondary">{larger}</strong>
            <small>{larger ? `${small+1} χορωδοί αντί για ${small}` : 'Όλες οι ομάδες είναι ίσες'}</small></p>
        </aside>
        <div data-testid="extra">
          {count > 1 && trial <= 24 && <footer>
            <p>Αν χωρά η αίθουσα, το ελάχιστο όριο για λιγότερες ομάδες είναι {trial} άτομα. Με {seats} θέσεις χορωδών{z && ' και μία για δάσκαλο'} ανά ομάδα θα έχεις <b>{groups} {groups === 1 ? 'ομάδα' : 'ομάδες'}</b>.</p>
            <button onClick={() => setY(String(trial))}>Δοκιμή με {trial} →</button>
          </footer>}
          <h2>Σειρά κλήσης</h2>
          <p>Αρίθμησε τους χορωδούς από το 1 έως το {people}. Κάλεσε μαζί τους αριθμούς κάθε ομάδας.</p>
          <ol>
            {Array.from({ length: count }, (_, i) => {
              const size = small + Number(i < larger)
              const first = 1 + i * small + Math.min(i, larger)
              return <li key={i} className={i < larger ? 'big' : ''}>
                <span>Ομάδα {i+1}</span>
                <strong>{size === 1 ? first : `${first}–${first+size-1}`}</strong>
                <small>{size} {size === 1 ? 'χορωδός' : 'χορωδοί'}</small>
                <div className="seats" aria-hidden="true">
                  {Array.from({ length: capacity }, (_, j) => <i key={j} className={j < size ? '' : 'free'}/>)}
                  {z && <i className="teacher"/>}
                </div>
              </li>
            })}
          </ol>
          <div className="keys"><span><i/>Χορωδός</span><span><i className="free"/>Κενή θέση</span>
            {z && <span><i className="teacher"/>Δάσκαλος</span>}
          </div>
        </div>
      </div>}
    </article>
  </main>
}
