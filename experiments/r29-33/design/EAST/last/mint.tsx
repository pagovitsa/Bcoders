"use client"

import { useRef, useState } from "react"

const names = ["Φτέρη", "Πόθος", "Μονστέρα"]

function Pot({ id, watered }: { id: number, watered: boolean }) {
  return <svg className="pot" viewBox="0 0 128 128" aria-hidden="true">
    <circle cx="64" cy="68" r="58" fill={["#fae2ad", "#ebdafa", "#f6d5bd"][id]}/>
    <ellipse cx="64" cy="111" rx="33" ry="5" fill="#422536" opacity=".14"/>
    {id === 0 && [-66,-37,0,37,66].map((angle, i) =>
      <g key={angle} transform={"translate(64 76) rotate("+angle+") scale("+(i===2?1:.8)+")"} fill={i%2?"#185635":"#408340"}>
        <path d="M1 0Q-4-36 0-60Q0-45 3 0Z"/>
        <path d="M0-50Q-9-61 0-69Q9-58 0-50"/>
        {[12,22,32,42].map(y => <path key={y} transform={"translate(0 -"+y+")"} d="M0 0Q-16-3-15-17Q-3-12 0 0Q17-3 15-17Q5-15 0 0"/>)}
      </g>)}
    {id === 1 && <g>
      <path d="M68 85Q70 42 39 35Q10 35 25 77M64 74Q57 37 74 25M61 70Q98 10 105 63" fill="none" stroke="#22643c" strokeWidth="3"/>
      {[[26,63,12],[44,34,36],[72,21,-40],[96,39,-24],[67,51,7],[105,64,-28]].map(([x,y,a],i) =>
        <g key={i} transform={"translate("+x+" "+y+") rotate("+a+")"}>
          <path d="M0 0C11-18 33 4 0 29C-32 6-14-17 0 0" fill={i%2?"#20553b":"#488034"}/>
          <path d="M0 0Q14 5 0 26Z" fill="#b5cb51"/>
        </g>)}
    </g>}
    {id === 2 && <g>
      <path d="M64 83L46 42M64 77L75 31M67 71L98 50" fill="none" stroke="#28643c" strokeWidth="4"/>
      {[[79,33,16],[44,46,-46],[88,62,68]].map(([x,y,a],i) =>
        <g key={i} transform={"translate("+x+" "+y+") rotate("+a+")"}>
          <path d="M0 14Q-23 27-26 5L-9 4L-25 0Q-24-11-18-15L-6-6L-14-19Q-7-26 0-26Q15-26 21-14L9-8L23-10Q28-2 23 5L10 3L22 10Q13 23 0 14" fill={["#4a8f4b","#125543","#2c7652"][i]}/>
          <path d="M0 13L0-20" stroke="#9fc477" strokeWidth="2"/>
        </g>)}
    </g>}
    <path d="M35 73H93L87 104Q86 112 78 112H50Q42 112 41 104Z" fill={["#f38f61","#f7c04e","#eb958e"][id]}/>
    <rect x="32" y="71" width="64" height="9" rx="4" fill="#843821"/>
    <path d={watered ? "M50 93q4-8 8 0m12 0q4-8 8 0M59 98q5 8 10 0" : "M50 92q4 5 8 0m12 0q4 5 8 0"} stroke="#2b2329" strokeWidth="3" strokeLinecap="round" fill="none"/>
  </svg>
}

function Garden({ left }: { left: number }) {
  return <svg className="garden" viewBox="0 0 370 280" aria-hidden="true">
    <circle cx="233" cy="114" r="94" fill="#fadb71"/>
    <path d="M0 275Q74 207 150 232T370 212V280H0" fill="#34775b"/>
    {[0,1].map(i => <g key={i} transform={i ? "translate(236 74)" : "translate(119 133)"}>
      <path d="M0 0Q-16 51 3 136" fill="none" stroke="#1b543c" strokeWidth="7"/>
      <path d="M1 128Q-70 118-76 60Q-12 63 1 128M-5 106Q2 54 62 57Q59 99-5 106" fill="#184d3b"/>
      <path d="M-5 100L48 64M-6 119L-59 74" stroke="#8eb76a" strokeWidth="2"/>
      <g fill={i===0?"#fa885f":"#fff7e0"}>
        {[0,45,90,135,180,225,270,315].map(a =>
          <ellipse key={a} transform={"rotate("+a+")"} cy="-37" rx="18" ry="30"/>)}
      </g>
      <circle r="35" fill={i===0?"#ffe68e":"#ff9b72"}/>
      <path fill="none" stroke="#282938" strokeWidth="4" strokeLinecap="round"
        d={i < 2-left ? "M-19-2q4-11 9 0M10-2q4-11 9 0M-8 7q8 13 16 0" : "M-19-3q4 7 9 0M10-3q4 7 9 0M-4 11h8"}/>
    </g>)}
    <path d="M0 241Q62 226 119 257T278 243Q340 214 370 225V280H0" fill="#174535"/>
    <path d="M44 74Q17 64 44 31Q71 64 44 74M332 176Q307 166 332 130Q357 166 332 176" fill="#5566ae"/>
  </svg>
}

function Drop() {
  return <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    <path d="M10 2Q-2 16 10 18Q22 16 10 2M7 12Q7 14 9 15"/>
  </svg>
}

type Control = number | "undo" | "all"

export default function Studio() {
  const nextFocus = useRef<Control | null>(null)
  function focusTarget(control: Control) {
    return (button: HTMLButtonElement | null) => {
      if (button && nextFocus.current === control) {
        nextFocus.current = null
        button.focus()
      }
    }
  }

  const [history, setHistory] = useState<number[]>([])
  const [today, setToday] = useState(false)
  const pending = [0,1].filter(id => !history.includes(id))
  const last = history.at(-1)

  return <main className="mint" lang="el">
    <style>{styles}</style>
    <header>
      <svg viewBox="0 0 48 48" width="44" aria-hidden="true" fill="currentColor">
        <path d="M24 39C20 24 1 33 1 10C20 9 24 22 24 39M24 43Q19 2 47 4C47 31 28 20 24 43"/>
      </svg>
      <b>Ρίζωμα</b>
      <span>Φροντίδα φυτών</span>
    </header>

    <div className="desk">
      <section className="journal">
        <div>
          <h1>Πότισμα</h1>
          <div role="status">
            <div className="tally"><b data-testid="pending">{pending.length}</b> {pending.length === 1 ? "φυτό για σήμερα" : "φυτά για σήμερα"}</div>
            <p>{pending.length > 0 && "Επόμενο · "}
              <span data-testid="next">{pending.length ? names[pending[0]!] : "Τα λέμε αύριο!"}</span>
            </p>
          </div>
        </div>
        <Garden left={pending.length}/>
      </section>

      <section className="collection">
        <h2>Τα φυτά μου</h2>
        <div className="filters">
          <button ref={focusTarget("all")} data-testid="all" aria-pressed={!today} onClick={() => setToday(false)}>Όλα</button>
          <button data-testid="today" aria-pressed={today} onClick={() => setToday(true)}>Για σήμερα</button>
        </div>
        {names.map((name,id) => {
          const done = history.includes(id)
          if (today && !pending.includes(id)) return null
          return <article key={name} className={id === 2 ? "later" : ""} data-testid={"plant"+id}>
            <Pot id={id} watered={done}/>
            <div>
              <h3>{name}</h3>
              <span>{id === 2 ? "Αύριο" : "Σήμερα"}</span>
            </div>
            {done ? <strong>✓ Ποτίστηκε</strong> :
              <button ref={focusTarget(id)} data-testid={"water"+id} aria-label={"Πότισα το φυτό " + name} onClick={() => {
                nextFocus.current = "undo"
                setHistory([...history,id])
              }}><Drop/>Πότισα</button>}
          </article>
        })}
        {today && !pending.length && <p className="empty" data-testid="empty">Μπράβο! Πότισες όλα τα φυτά για σήμερα.</p>}
        <div className="undo" role="status">
          {last !== undefined && <>
            <span>Ποτίστηκε · {names[last]}</span>
            <button ref={focusTarget("undo")} data-testid="undo" onClick={() => {
              nextFocus.current = today && last === 2 ? "all" : last
              setHistory(history.slice(0,-1))
            }}>Αναίρεση</button>
          </>}
        </div>
      </section>
    </div>
  </main>
}

const styles = `
.mint{--green:#174535;--ink:#222f27;--line:#cbcbbd;min-height:100svh;background:#fffaf0;color:var(--ink);font:16px/1.45 system-ui,sans-serif;padding:0 6vw 36px}
.mint,.mint *{box-sizing:border-box}
.mint h1,.mint h2,.mint h3,.mint p{margin:0}
.mint header,.desk{max-width:1080px;margin:auto}
.mint header{display:flex;align-items:center;color:var(--green);padding:24px 0;gap:8px;border-bottom:1px solid var(--line)}
.mint header b{font-size:30px;letter-spacing:-.05em}
.mint header span{margin-left:auto;font-size:15px}
.desk{display:grid;grid-template-columns:37% 1fr;gap:8%;padding-top:clamp(48px,8vh,92px)}
.mint .journal{align-self:start;border-radius:32px;overflow:hidden;background:#e7e1fb;color:#2c2542}
.journal>div{padding:36px 0 28px 10%}
.mint h1,.mint h2,.mint h3{line-height:1.2;font-weight:720;letter-spacing:-.04em}
.mint h1{font-size:clamp(42px,4.2vw,58px)}
.tally{display:flex;align-items:center;gap:12px;font-size:20px;margin:32px 0 12px}
.tally b{display:grid;place-items:center;min-width:44px;height:44px;background:#fffaf0;border-radius:50%;font-size:26px}
.mint .journal p{font-size:18px;font-weight:600}
.mint .garden{display:block;width:100%}
.mint h2{font-size:34px;margin-bottom:20px}
.mint button{background:none;color:var(--green);border:0;font:inherit;font-weight:650;cursor:pointer;min-height:44px;padding:0 20px}
.mint button:focus-visible{outline:3px solid #774398;outline-offset:3px}
.mint .filters{display:flex;gap:24px;border-bottom:1px solid var(--line)}
.filters button{padding:0 4px 8px;border-bottom:4px solid transparent;color:#525d52}
.filters button[aria-pressed=true]{color:var(--green);border-color:currentColor}
.filters button:hover,.mint .undo button:hover{background:#e8efd9}
.mint article{display:flex;align-items:center;gap:5%;padding:16px 0;border-bottom:1px solid var(--line)}
.pot{width:22%;max-width:116px}
.mint h3{font-size:25px;margin-bottom:8px}
.mint article span{color:#4b5c53}
.mint article strong,.mint article button{margin-left:auto;color:var(--green)}
.mint article button{display:flex;align-items:center;justify-content:center;gap:8px;background:var(--green);color:white;border-radius:28px;min-height:48px}
.mint article.later button{background:transparent;color:var(--green);box-shadow:inset 0 0 0 1px #65846f}
.mint article button:hover{background:#386247;color:white}
.mint .undo{display:flex;align-items:center;justify-content:space-between;font-size:15px;margin-top:12px}
.mint .undo button{padding:0 4px;text-decoration:underline;text-underline-offset:4px}
.mint .empty{background:#e2efd5;color:var(--green);padding:28px;border-radius:16px;margin-top:20px;font-weight:650}
@media(max-width:980px){
.desk{gap:5%}
.mint h3{font-size:22px}
.mint article{gap:4%}
.mint button{padding-inline:12px}
}
@media(max-width:800px){
.mint{padding:0 4vw 24px}
.mint header,.desk{max-width:540px}
.mint header{padding:12px 0}
.mint header svg{width:32px}
.mint header b{font-size:24px}
.mint header span{font-size:13px}
.desk{display:block;padding-top:20px}
.mint .journal{display:grid;grid-template-columns:60% 40%;align-items:end;border-radius:20px}
.journal>div{padding:20px 8px 20px 8%}
.mint h1{font-size:34px}
.mint .tally{gap:8px;font-size:15px;margin:16px 0 8px}
.tally b{font-size:19px;min-width:32px;height:32px}
.mint .journal p{font-size:14px}
.mint h2{font-size:25px;margin:24px 0 12px}
.mint article{gap:3%;padding:12px 0}
.mint h3{font-size:19px;margin-bottom:4px}
.mint article button{gap:4px;min-height:44px}
.mint .undo,.mint article span,.mint article strong,.mint article button{font-size:14px}
}
@media(max-width:364px){
.mint .journal{grid-template-columns:64% 36%}
.mint h1{font-size:30px}
.mint h3{font-size:17px}
.mint article button{padding-inline:8px}
}
`
