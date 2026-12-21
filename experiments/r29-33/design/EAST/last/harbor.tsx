"use client"

import { useRef, useState } from "react"

const routes = [
  { time: "08:15", name: "Καλλιθέα", seats: 3, sky: "#a8dbde", sun: "#ffda79", x: 110, y: 112 },
  { time: "11:40", name: "Λίνδος", seats: 2, sky: "#72c9de", sun: "#ffefad", x: 176, y: 63 },
  { time: "17:20", name: "Σύμη", seats: 5, sky: "#f7ab86", sun: "#ffe08a", x: 398, y: 136 },
] as const

function Sail({ route }: { route: typeof routes[number] }) {
  return <svg className="seascape" aria-hidden="true" viewBox="0 0 500 264" preserveAspectRatio="xMidYMid slice">
    <rect width="500" height="264" fill={route.sky}/>
    <circle cx={route.x} cy={route.y} r="46" fill={route.sun}/>
    <path d="M0 139L46 119L65 118L106 145L193 163L244 139L277 146L315 133L343 133L418 110L470 132L500 124V196H0" fill="#699da5"/>
    <path d="M305 171L379 140L406 144L458 128L500 133V178" fill="#367387"/>
    <g fill="#fff1d2">
      <path d="M368 153v-9h8v4h8v-9h10v13h9v-16h10v-9a5 5 0 0 1 10 0v15h6v-8h14v-7h10v-6h10v14h12v-6h12v21z"/>
      <path d="M359 159v-6h10v6h6v-4h13v-6h10v9h6v-5h10v10"/>
    </g>
    <path d="M418 116v7m-12 17v4m33-4v3m14-10v4m-34-5v4m55 2v3" stroke="#286675" strokeWidth="3"/>
    <path d="M0 146L35 138L79 154L135 157L159 172H0M500 134L434 142L409 160L369 164L326 175H500" fill="#15425b"/>
    <path fill="#178b97" d="M0 171H500V264H0z"/>
    <path d="M0 178Q89 195 240 184T500 179V264H0" fill="#10607a"/>
    <path d="M0 189Q100 182 216 201T500 192V264H0" fill="#0c405c"/>
    <path d="M0 205Q85 216 184 207T395 211L500 210V264H0" fill="#0b293f"/>
    <path d="M48 176h98m265-1h78M72 181h36m264 10h45m-300 1h45m209 7h15m-185-11h149m-111 6h55" stroke="#d9efe1" strokeWidth="2"/>
    <path d="M239 33l20 143" stroke="#0b293f" strokeWidth="3"/>
    <path d="M239 34l-42 9 44 2" fill="#e55433"/>
    <path d="M242 48Q208 85 169 165L254 157Z" fill="#fff8de"/>
    <path d="M201 154l46-6-3-26z" fill="#edd4ae"/>
    <path d="M257 65Q317 101 338 161L270 157Q277 115 257 65" fill="#ee613c"/>
    <path d="M259 69Q300 117 301 159L270 157Q278 117 259 69" fill="#c2402c"/>
    <path d="M177 171L345 165L320 184H196Z" fill="#fff5cf"/>
    <path d="M187 178L334 174L320 184H196Z" fill="#0b293f"/>
    <path d="M62 50q11-3 19 6 6-14 20-12M112 70q8-2 14 4 4-9 13-9M342 77q13-4 18 5 6-13 24-12" fill="none" stroke="#153c4c" strokeWidth="3"/>
  </svg>
}

type Control = "hold" | "undo" | "plus" | "minus"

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

  const [route, select] = useState<typeof routes[number]>(routes[0])
  const [crew, setCrew] = useState(1)
  const [held, setHeld] = useState(false)
  const fits = crew <= route.seats
  const places = crew === 1 ? "1 θέση" : crew + " θέσεις"

  return <main className="harbor" lang="el">
    <style>{styles}</style>
    <header>
      <svg aria-hidden="true" viewBox="0 0 48 48" width="44">
        <circle cx="24" cy="24" r="17" stroke="currentColor" fill="none"/>
        <path d="M2 24L20 20L24 0L28 20L46 24L28 28L24 48L20 28Z" fill="currentColor"/>
        <path d="M10 38L21 21L38 10L27 27Z" fill="#cf4924"/>
        <circle cx="24" cy="24" r="3" fill="white"/>
      </svg>
      <b>Ανεμολόγιο</b>
      <span>Ιστιοπλοϊκός όμιλος Ρόδου</span>
    </header>

    <div className="deck">
      <section>
        <div className="flag">ΑΠΟ ΤΗ ΡΟΔΟ</div>
        <h1>Αυριανοί πλόες</h1>
        <div className="board">
          <div className="labels"><span>Αναχώρηση</span><span>Προορισμός</span><span>Ελεύθερες</span></div>
          {routes.map((r,i) => {
            const active = r === route
            const left = r.seats - (held && active ? crew : 0)
            return <button key={r.time} data-testid={"route"+i} aria-pressed={active}
                disabled={held} onClick={() => select(r)}>
              <time>{r.time}</time>
              <strong>{r.name}</strong>
              <span className="free"><b data-testid={"seats"+i}>{left}</b> {left === 1 ? "θέση" : "θέσεις"}</span>
            </button>
          })}
        </div>
      </section>

      <section className="ticket">
        <Sail route={route}/>
        <div className="manifest">
          <h2><span>{route.name}</span> <time>{route.time}</time></h2>
          <div className="crew">
            <b>Πλήρωμα</b>
            <button ref={focusTarget("minus")} data-testid="minus" aria-label="Αφαίρεση ατόμου" disabled={held || crew === 1} onClick={() => {
              if (crew === 2) nextFocus.current = "plus"
              setCrew(crew-1)
            }}>−</button>
            <strong data-testid="count" aria-live="polite">{crew}</strong>
            <button ref={focusTarget("plus")} data-testid="plus" aria-label="Προσθήκη ατόμου" disabled={held || crew === 5} onClick={() => {
              if (crew === 4) nextFocus.current = "minus"
              setCrew(crew+1)
            }}>+</button>
          </div>
          <div role="status">
            {held ? <p>Δέσμευσες {places} για {route.name}.</p>
              : !fits ? <div className="warning">
                  <b>Μόνο {route.seats} θέσεις για {crew} άτομα.</b>
                  <button data-testid="alternative" onClick={() => {
                    nextFocus.current = "hold"
                    select(routes[2])
                  }}>
                    Επίλεξε Σύμη · 17:20 · 5 θέσεις <span aria-hidden="true">→</span>
                  </button>
                </div>
              : <p>Η δέσμευση ισχύει μέχρι να ανανεώσεις τη σελίδα.</p>}
          </div>
          <button className="reserve" ref={focusTarget("hold")} data-testid="hold" disabled={held || !fits}
            onClick={() => {
              if (!fits || held) return
              nextFocus.current = "undo"
              setHeld(true)
            }}>
            {held ? "✓ Έγινε δέσμευση" : "Δέσμευση για " + places}
          </button>
          {held && <button className="undo" data-testid="undo" ref={focusTarget("undo")} onClick={() => {
            nextFocus.current = "hold"
            setHeld(false)
          }}>Αναίρεση δέσμευσης</button>}
        </div>
      </section>
    </div>
  </main>
}

const styles = `
.harbor{--ink:#0b293f;--red:#af3e20;--line:#c4c9c6;--amber:#ffd372;min-height:100svh;background:#f8f6ef;color:var(--ink);font:16px/1.4 Arial,sans-serif;padding:0 6vw 40px}
.harbor *,.harbor{box-sizing:border-box}
.harbor header,.deck{max-width:1120px;margin:auto}
.harbor header{display:flex;gap:12px;align-items:center;padding:24px 0;border-bottom:1px solid var(--ink)}
.harbor header b{font:700 29px Georgia,serif;letter-spacing:-1px}
.harbor header span{margin-left:auto;font-size:15px}
.deck{display:grid;grid-template-columns:1.14fr 1fr;gap:6%;padding-top:clamp(48px,10vh,120px)}
.harbor .flag{display:flex;align-items:center;gap:12px;color:var(--red);font-size:13px;font-weight:bold;letter-spacing:2px;margin-top:24px}
.flag:before{content:"";border-left:32px solid;border-top:7px solid transparent;border-bottom:7px solid transparent}
.harbor h1,.harbor h2{font:normal clamp(40px,4.6vw,68px)/1.1 Georgia,serif;letter-spacing:-.04em;margin:12px 0 40px}
.harbor button{font:inherit;background:none;border:none;color:inherit;padding:0;cursor:pointer}
.harbor button:disabled{cursor:default}
.harbor button:focus-visible{outline:3px solid #b1390e;outline-offset:3px;position:relative;z-index:1}
.harbor .labels,.board button{display:grid;grid-template-columns:30% auto max-content;align-items:center;text-align:left;width:100%;padding:0 20px}
.harbor .labels{color:#4b6067;font-size:14px;padding-bottom:12px;border-bottom:1px solid}
.board button{font-size:22px;min-height:88px;border-bottom:1px solid var(--line)}
.board time{display:flex;gap:16px;align-items:center;font-variant-numeric:tabular-nums}
.board time:before{content:"";width:16px;height:16px;border:1px solid #586972;border-radius:50%}
.board .free{font-size:16px}
.board button:enabled:hover{background:#e2ece9}
.board button[aria-pressed=true]{background:#d6e8e4;box-shadow:inset 4px 0 #126762}
.board [aria-pressed=true] time:before{background:#126762;border-color:#126762;box-shadow:inset 0 0 0 3px #d6e8e4}
.ticket{align-self:start;background:var(--ink);color:#fff9e9;border-radius:12px;overflow:hidden}
.harbor .seascape{display:block;width:100%}
.harbor .manifest{padding:0 7% 28px}
.harbor h2,.harbor .crew{display:flex;align-items:center;justify-content:space-between}
.harbor h2{font-size:38px;margin:-12px 0 20px;position:relative}
.ticket time{font:24px/1 Arial;letter-spacing:0;color:var(--amber)}
.harbor .crew{border-top:1px dashed #7c919d;padding-top:20px}
.harbor .crew b{margin-right:auto}
.crew button{width:44px;font-size:24px;border:1px solid #9db5c2;border-radius:50%}
.crew strong{text-align:center;width:52px;font-size:21px}
.ticket button{min-height:44px}
.ticket button:focus-visible{outline-color:white}
.ticket button:enabled:hover{background:white;color:var(--ink)}
.ticket button:disabled{border-color:#496474;color:#b1c2cb}
.ticket p{font-size:14px;margin:16px 0;color:#dae6ea}
.ticket .warning{background:#412d30;color:#ffdfca;border-left:4px solid #ff996c;margin:12px 0;padding:12px 12px 4px;font-size:15px}
.ticket .warning button{display:block;color:var(--amber);text-align:left;text-decoration:underline;text-underline-offset:4px}
.ticket .reserve,.ticket .undo{width:100%;min-height:52px;font-weight:bold;border-radius:6px}
.ticket .reserve{background:var(--amber);color:var(--ink)}
.ticket .reserve:disabled{background:#244357;color:#dae6ea}
.ticket .undo{text-decoration:underline;margin-top:8px}
@media(max-width:980px){
.harbor{padding:0 4vw 24px}
.deck{gap:4%}
.harbor .labels,.board button{padding-inline:12px}
.board button{font-size:18px}
.board time{gap:8px}
}
@media(max-width:800px){
.harbor header,.deck{max-width:500px}
.harbor header{padding:12px 0;gap:8px}
.harbor header b{font-size:23px}
.harbor header svg{width:32px}
.harbor header span{text-align:right;font-size:12px;max-width:110px}
.deck{display:block;padding-top:20px}
.harbor .flag{display:none}
.harbor h1{font-size:36px;margin:0 0 20px}
.harbor .labels{font-size:12px;padding-bottom:8px}
.board button{min-height:60px;font-size:16px}
.board .free{font-size:14px}
.ticket{margin-top:20px}
.harbor .seascape{height:clamp(140px,43vw,200px)}
.harbor .manifest{padding:0 20px 20px}
.harbor h2{font-size:30px;margin:0 0 12px}
.harbor .crew{padding-top:12px}
.ticket p{margin:12px 0}
}
`
