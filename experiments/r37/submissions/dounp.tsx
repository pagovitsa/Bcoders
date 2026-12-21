"use client"

import { useState } from "react"

const fields = [
  ["Είδος πρόβας", "Ανάγνωση", "Κίνηση", "Τραγούδι"],
  ["Σκηνικά", "Κανένα", "Φορητά", "Ογκώδη"],
  ["Σύνθεση", "Δύο ηθοποιοί", "Μικρή ομάδα", "Όλος ο θίασος"]
] as const

export function decide(_x: number[]): string {
  return "Πράσινη αίθουσα"
}

function alternative(x: number[], room: string) {
  for (const [i, field] of fields.entries()) {
    for (const [j, option] of field.slice(1).entries()) {
      if (x[i] === j) continue
      const next = [...x]
      next[i] = j
      const result = decide(next)
      if (result !== room) return { next, option, result }
    }
  }
}

export default function Studio() {
  const [x, setX] = useState([0, 0, 0])
  const [start, setStart] = useState("")
  const [warm, setWarm] = useState("")
  const room = decide(x)
  const other = alternative(x, room)
  const singing = x[0] === 2
  return <main className="playbill">
    <style>{`
      .playbill,.playbill *{box-sizing:border-box}
      .playbill{background:#f6f0e2;color:#212e29;max-width:780px;margin:4vh auto;padding:clamp(16px,5vw,48px);font:16px/1.5 system-ui,sans-serif;box-shadow:0 12px 40px #40201415;border:1px solid #d5c9b2;overflow-wrap:anywhere}
      .playbill header{text-align:center;border-top:4px double #903a2c;padding-top:16px}
      .playbill small{color:#8e3226;font-weight:750;letter-spacing:.14em}
      .playbill h1{font: bold clamp(30px,6vw,52px)/1.1 Georgia,serif;margin:12px 0 32px}
      .playbill section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(176px,100%),1fr));gap:16px}
      .playbill label{font-size:14px;font-weight:650;min-width:0}
      .playbill select,.playbill input{display:block;width:100%;min-width:0;font:400 16px system-ui;color:inherit;background:#fffdf6;border:1px solid #817560;border-radius:4px;padding:10px 8px;min-height:46px;margin-top:6px}
      .playbill article{text-align:center;background:#113f36;color:#fff9e9;position:relative;margin:28px 0 12px;padding:24px 12px;outline:1px solid #e6c287;outline-offset:-7px}
      .playbill svg{width:125px;display:block;margin:0 auto 10px}
      .playbill article small{color:#f6d79d}
      .playbill strong{display:block;font: bold clamp(25px,5vw,40px)/1.2 Georgia,serif;margin-top:5px}
      .playbill button,.playbill summary{font:600 15px/1.5 system-ui;color:#892e20;cursor:pointer;background:transparent;border:none;text-decoration:underline;text-underline-offset:4px;min-height:44px;padding:10px 2px}
      .playbill button{display:block;margin:auto}
      .playbill details{border-top:1px dashed #9c8a6f;margin-top:14px;padding-top:6px}
      .playbill summary{color:#164c3e;text-decoration:none}
      .playbill p{margin:14px 0 0}
      .playbill :focus-visible{outline:3px solid #0064aa;outline-offset:3px}
      .playbill button:hover,.playbill summary:hover{background:#eae0ca}
    `}</style>
    <header>
      <small>✦ &nbsp; ΠΡΟΓΡΑΜΜΑ ΘΙΑΣΟΥ &nbsp; ✦</small>
      <h1>Πού κάνουμε πρόβα;</h1>
    </header>
    <section aria-label="Επιλογές πρόβας">
      {fields.map(([label, ...options], i) =>
        <label key={label}>{label}
          <select data-testid={`f${i}`} value={x[i]} onChange={e => {
            const next = [...x]
            next[i] = Number(e.target.value)
            setX(next)
          }}>
            {options.map((option, j) => <option key={option} value={j}>{option}</option>)}
          </select>
        </label>
      )}
    </section>
    <article>
      <svg viewBox="0 0 160 60" aria-hidden="true" fill="none" stroke="#f6d79d" strokeWidth="1.6">
        <path d="M1 53h158M12 58h136M40 53V4h80v49M35 1h90M38 7h84M40 34Q64 28 66 7M40 36Q52 39 54 53M40 31Q56 24 57 7M120 34Q96 28 94 7M120 36Q108 39 106 53M120 31Q104 24 103 7M8 32h22M130 32h22"/>
        <path fill="#f6d79d" d="M80 20Q81 31 90 32Q81 33 80 44Q79 33 70 32Q79 31 80 20Z"/>
      </svg>
      <small>ΧΩΡΟΣ ΠΡΟΒΑΣ</small>
      <strong data-testid="answer" aria-live="polite">{room}</strong>
    </article>
    {other && <button type="button" data-testid="alternative" onClick={() => setX(other.next)}>
      Δοκιμή με «{other.option}» → {other.result}
    </button>}
    <button type="button" data-testid="reset" onClick={() => {
      setX([0, 0, 0])
      setStart("")
      setWarm("")
    }}>Επαναφορά επιλογών</button>
    <details>
      <summary>Ετοιμάστε το δελτίο πρόβας</summary>
      <section aria-label="Ώρες πρόβας">
        {singing && <label>Ώρα προθέρμανσης<input type="time" value={warm} onChange={e => setWarm(e.target.value)}/></label>}
        <label>Ώρα έναρξης<input type="time" value={start} onChange={e => setStart(e.target.value)}/></label>
      </section>
      <p>{fields[0][1+x[0]!]} · {fields[2][1+x[2]!]} · {room}<br/>
        {singing && <>Προθέρμανση {warm || "—"} · </>}Έναρξη {start || "—"}<br/>
        Σκηνικά · {fields[1][1+x[1]!]}
      </p>
      {x[1] === 1 && <p>Μετά την πρόβα καταγράψτε στο βιβλίο αποθήκης τον κωδικό ραφιού κάθε φορητού σκηνικού.</p>}
    </details>
  </main>
}
