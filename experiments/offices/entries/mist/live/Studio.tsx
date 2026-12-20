"use client"

import { useRef, useState } from "react"
import { Harbor } from "./Harbor"
import { useSaved } from "./saved"

const stages = ["Προβλήτα", "Θόλος", "Κήπος"]
const initial: number[] = []
const walk = 10

// Minutes from 18:00. Array order is the printed running order.
const acts = [
  { title: "Τσίγκινα Κύματα", style: "Σερφ ροκ", stage: 0, start: 0, end: 40 },
  { title: "Υδρόφωνα", style: "Ηλεκτρονικά τοπία", stage: 1, start: 30, end: 60 },
  { title: "Λυγαριές", style: "Νησιώτικη φολκ", stage: 2, start: 50, end: 90 },
  { title: "Οκτώ Τρομπόνια", style: "Χάλκινα και φανκ", stage: 0, start: 90, end: 120 },
  { title: "Κοχύλι & Δοξάρι", style: "Τζαζ δωματίου", stage: 2, start: 90, end: 130 },
  { title: "Νυχτερινό Ρεύμα", style: "Μελωδική τέκνο", stage: 1, start: 130, end: 180 },
]
const ids = acts.map((_, i) => i)

function clock(offset: number) {
  return `${18 + Math.floor(offset / 60)}:${String(offset % 60).padStart(2, "0")}`
}

function duration(plan: number[]) {
  return plan.reduce((sum, i) => sum + acts[i].end - acts[i].start, 0)
}

function changes(plan: number[]) {
  return plan.filter((id, i) => i > 0 && acts[id].stage !== acts[plan[i - 1]].stage).length
}

function interval(a: number, b: number) {
  const transfer = acts[a].stage !== acts[b].stage
  const free = acts[b].start - acts[a].end - (transfer ? walk : 0)
  const movement = transfer ? `${walk}′ περπάτημα` : "Ίδια σκηνή"
  return free ? `${movement} · ${free}′ ελεύθερα` : `${movement} · χωρίς περιθώριο`
}

function obstacle(plan: number[], candidate: number) {
  for (const id of plan) {
    const first = acts[Math.min(candidate, id)]
    const second = acts[Math.max(candidate, id)]
    const gap = second.start - first.end
    const pair = `«${first.title}» και «${second.title}»`
    if (gap < 0) return `Στις ${clock(second.start)} παίζουν ταυτόχρονα «${first.title}» και «${second.title}».`
    if (first.stage !== second.stage && gap < walk) {
      const interval = gap ? `Μένουν μόνο ${gap} λεπτά` : "Δεν μένει χρόνος"
      return `${pair}. ${interval} για την αλλαγή σκηνής που απαιτεί ${walk} λεπτά.`
    }
  }
  return ""
}

function valid(raw: unknown) {
  if (!Array.isArray(raw) || raw.length > acts.length) return false
  const prefix: number[] = []
  for (const id of raw) {
    if (!Number.isInteger(id) || id < 0 || id >= acts.length) return false
    if (prefix.length && prefix[prefix.length - 1] >= id) return false
    if (obstacle(prefix, id)) return false
    prefix.push(id)
  }
  return true
}

function bestRoute(plan: number[], relaxed: boolean) {
  let best = plan
  // Of the 64 subsets prefer more music, then fewer walks, then earlier billing.
  for (let mask = 0; mask < 2 ** acts.length; mask++) {
    const route = ids.filter(i => mask & (1 << i))
    if (!plan.every(id => route.includes(id)) || !valid(route)) continue
    const tightTransfer = route.some((id, i) => {
      if (i === 0) return false
      const previous = route[i - 1]
      if (plan.includes(previous) && plan.includes(id)) return false
      const a = acts[previous]
      const b = acts[id]
      return a.stage !== b.stage && b.start - a.end < walk + 5
    })
    if (relaxed && tightTransfer) continue
    const gain = duration(route) - duration(best)
    if (gain > 0) best = route
    if (gain === 0) {
      const extraWalks = changes(route) - changes(best)
      if (extraWalks < 0 || (extraWalks === 0 && route.join() < best.join())) best = route
    }
  }
  return best
}

function Route({ plan, apply }: { plan: number[]; apply: (next: number[]) => void }) {
  const [relaxed, setRelaxed] = useState(false)
  const route = bestRoute(plan, relaxed)
  const difference = relaxed ? duration(bestRoute(plan, false)) - duration(route) : 0
  const extra = duration(route) - duration(plan)
  const walks = changes(route)

  return (
    <section className="route" data-testid="benefit" aria-label="Προτεινόμενη διαδρομή">
      <button className="pace" aria-pressed={relaxed} onClick={() => setRelaxed(!relaxed)}>
        Κράτησε 5′ επιπλέον για κάθε νέα αλλαγή σκηνής
      </button>
      <h3 className="route-gain" aria-live="polite">
        {extra ? `+${extra} λεπτά μουσικής` : "Δεν χωρά άλλη εμφάνιση"}
      </h3>
      <p className="route-summary">
        {difference > 0
          ? `Χωρίς το επιπλέον περιθώριο κερδίζεις ${difference}′ μουσικής.`
          : extra
          ? "Η μεγαλύτερη διάρκεια μουσικής που χωρά στο πλάνο σου."
          : "Έχεις γεμίσει τη βραδιά σου."}
      </p>
      <ol className="route-list">
        {route.map((id, index) => {
          const act = acts[id]
          const added = !plan.includes(id)
          return (
            <li key={id} className="route-stop" data-added={added} data-stage={act.stage}>
              {index > 0 && (
                <small className="route-walk">{interval(route[index - 1], id)}</small>
              )}
              <span className="route-time">{clock(act.start)} – {clock(act.end)} · {stages[act.stage]}</span>
              <strong>{act.title}</strong>
              {added && <span className="route-new">Πρόταση</span>}
            </li>
          )
        })}
      </ol>
      <p className="route-total">
        {duration(route)}′ μουσική · {walks ? `${walks * walk}′ περπάτημα` : "Μία σκηνή"}
      </p>
      {extra > 0 && (
        <button className="route-apply" onClick={() => apply(route)}>Εφάρμοσε τη διαδρομή</button>
      )}
    </section>
  )
}

export default function Studio() {
  const [plan, save, message] = useSaved(initial, valid)
  const [stage, setStage] = useState(-1)
  const [conflict, setConflict] = useState<{ id: number; reason: string } | null>(null)
  const [open, setOpen] = useState(false)
  const ticket = useRef<HTMLElement>(null)
  const bonus = useRef<HTMLButtonElement>(null)
  const removals = useRef(new Map<number, HTMLButtonElement>())
  const minutes = duration(plan)

  function commit(next: number[]) {
    setConflict(null)
    save(next)
  }

  function toggle(id: number) {
    if (plan.includes(id)) return commit(plan.filter(i => i !== id))
    const reason = obstacle(plan, id)
    if (reason) return setConflict({ id, reason })
    commit([...plan, id].sort((a, b) => a - b))
  }

  function remove(index: number) {
    const neighbor = plan[index + 1] ?? plan[index - 1]
    const target = removals.current.get(neighbor) ?? ticket.current
    target?.focus({ preventScroll: true })
    toggle(plan[index])
  }

  return (
    <main className="festival" lang="el">
      <header className="poster">
        <div className="poster-copy">
          <p className="poster-label">Φεστιβάλ στο λιμάνι</p>
          <h1>Συχνότητα</h1>
          <p className="poster-date">Σάββατο 22 Ιουνίου <span>18:00 – 21:00</span></p>
        </div>
        <div className="harbor" aria-hidden="true"><Harbor /></div>
      </header>

      <div className="festival-body">
        <section className="schedule" aria-label="Πρόγραμμα συναυλιών">
          <div className="schedule-head">
            <h2>Πρόγραμμα</h2>
            <button className="ticket-jump" onClick={() => ticket.current?.focus()}>
              Το πλάνο μου · {minutes}′ <span aria-hidden="true">↓</span>
            </button>
          </div>
          <div className="filters" role="group" aria-label="Φίλτρο σκηνής">
            {["Όλες", ...stages].map((name, index) => {
              const value = index - 1
              return (
                <button
                  key={name}
                  className="stage-filter"
                  data-stage={value}
                  data-testid={value === -1 ? "stage-all" : `stage-${value}`}
                  aria-pressed={stage === value}
                  onClick={() => {
                    setStage(value)
                    setConflict(null)
                  }}
                >
                  {name}
                </button>
              )
            })}
          </div>
          <p className="walk-rule">Υπολόγισε {walk} λεπτά για κάθε αλλαγή σκηνής.</p>
          <ul className="acts">
            {ids.filter(i => stage === -1 || acts[i].stage === stage).map(id => {
              const act = acts[id]
              const picked = plan.includes(id)
              return (
                <li
                  key={id}
                  className="act"
                  data-testid={`act-${id}`}
                  data-stage={act.stage}
                  data-picked={picked}
                >
                  <div className="act-time">
                    <strong>{clock(act.start)}</strong>
                    <span>έως {clock(act.end)}</span>
                  </div>
                  <div className="act-copy">
                    <h3>{act.title}</h3>
                    <span className="genre">{act.style}</span>
                  </div>
                  <span className="act-stage">{stages[act.stage]}</span>
                  <button
                    className="pick"
                    data-testid={`pick-${id}`}
                    aria-label={`${picked ? "Αφαίρεση" : "Προσθήκη"} · ${act.title}`}
                    aria-pressed={picked}
                    onClick={() => toggle(id)}
                  >
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d={picked ? "M3 10l5 5 9-10" : "M3 10h14M10 3v14"} stroke="currentColor" strokeWidth="2.4" />
                    </svg>
                  </button>
                  {conflict?.id === id && (
                    <p className="conflict" data-testid="conflict" role="alert">{conflict.reason}</p>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        <aside className="ticket" ref={ticket} tabIndex={-1} aria-label="Το πλάνο μου">
          <div className="ticket-head">
            <h2>Το πλάνο μου</h2>
            <div className="ticket-stats" aria-live="polite">
              <span data-testid="count" data-value={plan.length}>
                <strong>{plan.length}</strong> {plan.length === 1 ? "εμφάνιση" : "εμφανίσεις"}
              </span>
              <span data-testid="minutes" data-value={minutes}>
                <strong>{minutes}′</strong> μουσική
              </span>
            </div>
          </div>
          {message && <p className="save-status" role="status">{message}</p>}
          {plan.length === 0 ? (
            <p className="ticket-empty">Πάτησε το + δίπλα σε μια εμφάνιση για να ξεκινήσεις.</p>
          ) : (
            <ol className="slots">
              {plan.map((id, index) => {
                const act = acts[id]
                return (
                  <li className="slot" key={id} data-stage={act.stage} data-testid={`slot-${id}`}>
                    <div className="slot-copy">
                      {index > 0 && <small className="transfer">{interval(plan[index - 1], id)}</small>}
                      <span className="slot-time">{clock(act.start)} – {clock(act.end)} · {stages[act.stage]}</span>
                      <strong>{act.title}</strong>
                    </div>
                    <button
                      className="drop"
                      data-testid={`drop-${id}`}
                      ref={element => {
                        if (element) removals.current.set(id, element)
                        else removals.current.delete(id)
                      }}
                      aria-label={`Αφαίρεση από το πλάνο · ${act.title}`}
                      onClick={() => remove(index)}
                    >×</button>
                  </li>
                )
              })}
            </ol>
          )}
          <div className="ticket-tools">
            <button
              className="bonus"
              ref={bonus}
              data-testid="bonus"
              aria-pressed={open}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              Γέμισε τη βραδιά <span aria-hidden="true">{open ? "−" : "+"}</span>
            </button>
            {open && <Route plan={plan} apply={route => {
              commit(route)
              bonus.current?.focus()
            }} />}
          </div>
        </aside>
      </div>
    </main>
  )
}
