"use client"

import { useRef, useState } from "react"
import { useStored } from "./useStored"
import Poster from "./Poster"
import Bonus from "./Bonus"

const stages = ["Προβλήτα", "Θόλος", "Κήπος"]
const acts = [
  { name: "Βυσσινάδα", stage: 0, start: 1080, end: 1120, style: "Ονειρική ποπ" },
  { name: "Μισό Βολτ", stage: 1, start: 1110, end: 1140, style: "Ηλεκτρονική τζαζ" },
  { name: "Τα Κρόσσια", stage: 2, start: 1130, end: 1170, style: "Ψυχεδελικό ροκ" },
  { name: "Βότσαλο", stage: 0, start: 1170, end: 1200, style: "Νέο ρεμπέτικο" },
  { name: "Βαθύ Μπλε", stage: 2, start: 1170, end: 1210, style: "Ντίσκο" },
  { name: "Σινιάλο", stage: 1, start: 1210, end: 1260, style: "Μελωδική τέκνο" },
]
const initial: number[] = []
const time = (m: number) => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0")

function problem(i: number, j: number) {
  const a = acts[i], b = acts[j]
  const gap = Math.max(a.start, b.start) - Math.min(a.end, b.end)
  if (gap < 0) return `«${a.name}» και «${b.name}» παίζουν ταυτόχρονα.`
  if (a.stage !== b.stage && gap < 10)
    return `Μεταξύ «${a.name}» και «${b.name}» μεσολαβούν ${gap}′. Χρειάζεσαι 10′ για αλλαγή σκηνής.`
  return ""
}

function valid(a: number[]): boolean {
  return a.every((id, i) => id >= 0 && id < acts.length &&
    (i === 0 || (id > a[i - 1] && !problem(a[i - 1], id))))
}

function Stage({ id }: { id: number }) {
  const marks = [
    "M0 5q3 -4 6 0t6 0t6 0v5q-3 -4 -6 0t-6 0t-6 0zM0 13q3 -4 6 0t6 0t6 0v4q-3 -4 -6 0t-6 0t-6 0z",
    "M0 16a9 12 0 0 1 18 0z",
    "M6 6a3 5 0 1 1 6 0a5 3 0 1 1 0 6a3 5 0 1 1 -6 0a5 3 0 1 1 0 -6",
  ]
  return <span className="stage">
    <svg aria-hidden="true" width="18" height="18" viewBox="-2 -2 22 22">
      <path d={marks[id]} fill="currentColor" />
    </svg>
    {stages[id]}
  </span>
}

export default function Studio() {
  const [plan, save, warning] = useStored(initial, valid)
  const [stage, filter] = useState(-1)
  const [conflict, report] = useState<{ id: number, message: string } | null>(null)
  const drops = useRef<(HTMLButtonElement | null)[]>([])
  const suggestion = useRef<HTMLButtonElement>(null)
  const minutes = plan.reduce((sum, id) => sum + acts[id].end - acts[id].start, 0)

  function commit(next: number[]) {
    save(next)
    report(null)
  }

  function toggle(id: number) {
    if (plan.includes(id)) {
      commit(plan.filter(n => n !== id))
    } else {
      for (const other of plan) {
        const message = problem(id, other)
        if (message) return report({ id, message })
      }
      commit([...plan, id].sort((a, b) => a - b))
    }
  }
  const shown = (id: number) => stage < 0 || acts[id].stage === stage
  const alert = conflict && <p role="alert" data-testid="conflict">{conflict.message}</p>

  return <>
    <header>
      <div className="mast frame">
        <div className="brand">
          <p>Μουσικό φεστιβάλ · Ακτή Φάρου</p>
          <h1>Συχνότητα</h1>
        </div>
        <div className="line"><strong>18:00 – 21:00</strong><span>6 σχήματα · 3 σκηνές</span></div>
        <div className="art"><Poster /></div>
      </div>
    </header>
    <main className="frame">
      <aside aria-label="Η βραδιά μου">
        <section className="ticket">
          <h2>Η βραδιά μου</h2>
          <div className="stats" aria-live="polite">
            <span data-testid="count" data-value={plan.length}>
              <b>{plan.length}</b> {plan.length === 1 ? "επιλογή" : "επιλογές"}
            </span>
            <span data-testid="minutes" data-value={minutes}><b>{minutes}′</b> μουσικής</span>
          </div>
          {plan.length === 0 && <p>Πάτησε το <b>+</b> για να προσθέσεις μια συναυλία.</p>}
          {plan.map((id, i) => {
            const act = acts[id]
            const previous = acts[plan[i - 1]]
            const walk = previous && previous.stage !== act.stage ? 10 : 0
            const free = previous ? act.start - previous.end - walk : 0
            return <div key={id} className="slot" data-testid={`slot-${id}`}>
              {(walk > 0 || free > 0) && <p className="transfer">
                {[walk && `${walk}′ περπάτημα`, free && `${free}′ διάλειμμα`].filter(Boolean).join(" · ")}
              </p>}
              <div><strong>{act.name}</strong>
                <p>{time(act.start)} – {time(act.end)} · {stages[act.stage]}</p>
              </div>
              <button data-testid={`drop-${id}`} aria-label={`Αφαίρεση «${act.name}»`}
                ref={button => { drops.current[id] = button }}
                onClick={() => {
                  const target = drops.current[plan[i + 1] ?? plan[i - 1]] ?? suggestion.current
                  target?.focus()
                  toggle(id)
                }}>×</button>
            </div>
          })}
          <p className="rule">Υπολόγισε <b>10′</b> για αλλαγή σκηνής. Στην ίδια σκηνή συνεχίζεις αμέσως.</p>
        </section>
        {warning && <p role="status">{warning}</p>}
        <Bonus acts={acts} plan={plan} trigger={suggestion} onAccept={commit} />
      </aside>
      <section className="shows" aria-label="Συναυλίες">
        <div className="toolbar">
          <h2>Πρόγραμμα</h2>
          <div role="group" aria-label="Φίλτρο σκηνής">
            {[-1, 0, 1, 2].map(id =>
              <button key={id} data-testid={id < 0 ? "stage-all" : `stage-${id}`}
                aria-pressed={id === stage} onClick={() => filter(id)}>
                {id < 0 ? "Όλες" : stages[id]}
              </button>)}
          </div>
        </div>
        {conflict && !shown(conflict.id) && alert}
        {acts.map((act, id) => {
          if (!shown(id)) return null
          const picked = plan.includes(id)
          return <article key={id} data-testid={`act-${id}`} className={picked ? "picked" : ""}>
            <div className="hours">{time(act.start)}<span> – {time(act.end)}</span></div>
            <div className="artist"><h3>{act.name}</h3><p>{act.style}</p></div>
            <Stage id={act.stage} />
            <button data-testid={`pick-${id}`} aria-pressed={picked} onClick={() => toggle(id)}
              aria-label={`Στη βραδιά μου · ${act.name}`}>{picked ? "✓" : "+"}</button>
            {conflict?.id === id && alert}
          </article>
        })}
      </section>
    </main>
  </>
}
