"use client"

import { useEffect, useRef, useState } from "react"
import Cover from "./Cover"

const key = "r04-moss-live"
const stages = ["Προβλήτα", "Θόλος", "Κήπος"]
const acts = [
  { stage: 0, start: 0, end: 40, name: "Ακτή Μηδέν", style: "Σερφ ροκ" },
  { stage: 1, start: 30, end: 60, name: "Σκόνη Νέον", style: "Ηλεκτρονική ποπ" },
  { stage: 2, start: 50, end: 90, name: "Μπλε Έλατα", style: "Βαλκανική τζαζ" },
  { stage: 0, start: 90, end: 120, name: "Λύχνοι", style: "Ψυχεδελικό φανκ" },
  { stage: 2, start: 90, end: 130, name: "Πίκρα & Μέλι", style: "Αστικό φολκ" },
  { stage: 1, start: 130, end: 180, name: "Έκτη Άμπωτη", style: "Μελωδική τέκνο" },
]
const ids = acts.map((_, id) => id)
type Act = (typeof acts)[number]

function time(offset: number) {
  const hour = 18 + Math.floor(offset / 60)
  return `${hour}:${String(offset % 60).padStart(2, "0")}`
}

function walk(from: Act, to: Act) {
  return from.stage === to.stage ? 0 : 10
}

function conflict(plan: number[]) {
  for (let i = 1; i < plan.length; i++) {
    const a = acts[plan[i - 1]]
    const b = acts[plan[i]]
    const gap = b.start - a.end
    if (gap >= walk(a, b)) continue
    const pair = `«${a.name}» (${stages[a.stage]}) και «${b.name}» (${stages[b.stage]})`
    if (gap < 0) {
      return `${pair} παίζουν ταυτόχρονα από ${time(b.start)} έως ${time(Math.min(a.end, b.end))}.`
    }
    return `${pair} απέχουν ${gap} λεπτά στο πρόγραμμα. Χρειάζεσαι 10 λεπτά για αλλαγή σκηνής.`
  }
  return ""
}

function valid(plan: unknown): plan is number[] {
  return Array.isArray(plan)
    && plan.every((id, i) => ids.includes(id) && (i === 0 || plan[i - 1] < id))
    && !conflict(plan)
}

function duration(plan: number[]) {
  return plan.reduce((sum, id) => sum + acts[id].end - acts[id].start, 0)
}

function bestRoute(plan: number[]) {
  let best = plan
  for (let mask = 0; mask < 2 ** acts.length; mask++) {
    const route = ids.filter(id => mask & (1 << id))
    if (!plan.every(id => route.includes(id)) || conflict(route)) continue
    if (duration(route) > duration(best)) best = route
  }
  return best
}

function Route({ plan, toggle }: { plan: number[], toggle: (id: number) => void }) {
  const route = bestRoute(plan)
  const minutes = duration(route)
  const gain = minutes - duration(plan)
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    panel.current?.scrollIntoView({ block: "nearest" })
  }, [])

  return (
    <section data-testid="benefit" ref={panel} aria-live="polite">
      <h3>{gain ? `+${gain} λεπτά μουσικής` : "Πλήρης διαδρομή"}</h3>
      <p>
        {gain
          ? `Με τις προτάσεις φτάνεις τα ${minutes} λεπτά χωρίς να χάσεις επιλογή. Πάτησε + για να προσθέσεις όσες θέλεις.`
          : `Σύνολο ${minutes} λεπτά. Κάθε άλλη εμφάνιση συμπίπτει με επιλογή σου ή δεν αφήνει χρόνο για αλλαγή σκηνής.`}
      </p>
      <ol>
        {route.map((id, index) => {
          const act = acts[id]
          const travel = index ? walk(acts[route[index - 1]], act) : 0
          const picked = plan.includes(id)
          return (
            <li key={id}>
              <button type="button" className="routePick" aria-pressed={picked} onClick={() => toggle(id)}>
                <strong>{time(act.start)}</strong>
                <span>
                  {act.name}
                  <small>{stages[act.stage]}{travel > 0 && ` · Φύγε έως τις ${time(act.start - travel)}`}</small>
                </span>
                <b aria-hidden="true">{picked ? "✓" : "+"}</b>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export default function Studio() {
  const [stage, setStage] = useState<number | null>(null)
  const [plan, setPlan] = useState<number[]>([])
  const [error, setError] = useState<{ id: number, message: string } | null>(null)
  const [notice, setNotice] = useState("")
  const [showRoute, setShowRoute] = useState(false)
  const initialized = useRef(false)
  const storage = useRef<Storage | null>(null)
  const warning = useRef<HTMLParagraphElement>(null)
  const programHeading = useRef<HTMLHeadingElement>(null)
  const planHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    let raw: string | null
    try {
      const local = window.localStorage
      raw = local.getItem(key)
      storage.current = local
    } catch {
      setNotice("Αδύνατη η ανάγνωση του πλάνου. Οι αλλαγές ισχύουν μόνο μέχρι την ανανέωση.")
      return
    }
    if (raw === null) return
    let saved: unknown
    try {
      saved = JSON.parse(raw)
    } catch {
      saved = null
    }
    if (valid(saved)) setPlan(saved)
    else setNotice("Το αποθηκευμένο πλάνο είναι άκυρο. Ξεκίνησε με μια νέα επιλογή.")
  }, [])

  useEffect(() => {
    if (error) warning.current?.scrollIntoView({ block: "nearest" })
  }, [error])

  function toggle(id: number) {
    const next = ids.filter(item => item === id ? !plan.includes(id) : plan.includes(item))
    const reason = conflict(next)
    if (reason) {
      setError({ id, message: reason })
      return
    }
    setError(null)
    setPlan(next)
    if (!storage.current) return
    try {
      storage.current.setItem(key, JSON.stringify(next))
      setNotice("")
    } catch {
      setNotice("Η αποθήκευση απέτυχε. Οι αλλαγές σου παραμένουν σε αυτή τη σελίδα.")
    }
  }

  const minutes = duration(plan)
  const alert = error && <p role="alert" data-testid="conflict" ref={warning}>{error.message}</p>
  return (
    <main className="live">
      <Cover />
      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="lineup">
        <section className="shows" aria-label="Πρόγραμμα συναυλιών">
          <div className="sectionHead">
            <h2 tabIndex={-1} ref={programHeading} onFocus={e => e.currentTarget.scrollIntoView()}>Πρόγραμμα</h2>
            <button type="button" className="jump" onClick={() => planHeading.current?.focus()}>
              Πλάνο ({plan.length}) ↓
            </button>
          </div>
          <div className="filters" role="group" aria-label="Φίλτρο σκηνής">
            <button type="button" data-testid="stage-all" aria-pressed={stage === null}
              onClick={() => setStage(null)}>
              Όλες
            </button>
            {stages.map((name, index) => (
              <button key={name} type="button" data-testid={`stage-${index}`}
                aria-pressed={stage === index} onClick={() => setStage(index)}>
                {name}
              </button>
            ))}
          </div>
          {error && stage !== null && stage !== acts[error.id].stage && alert}
          <div className="list">
            {acts.map((act, id) => {
              if (stage !== null && stage !== act.stage) return null
              const picked = plan.includes(id)
              return (
                <article key={id} className="act" data-stage={act.stage} data-testid={`act-${id}`}>
                  <div className="when">
                    <strong>{time(act.start)}</strong>
                    <span>{time(act.end)}</span>
                  </div>
                  <div className="artist">
                    <h3>{act.name}</h3>
                    <small>{act.style}</small>
                  </div>
                  <span className="stage">{stages[act.stage]}</span>
                  <button type="button" className="pick" data-testid={`pick-${id}`}
                    aria-label={`${act.name} στο πλάνο μου, ${time(act.start)}`}
                    aria-pressed={picked} onClick={() => toggle(id)}>
                    {picked ? "✓" : "+"}
                  </button>
                  {error?.id === id && alert}
                </article>
              )
            })}
          </div>
        </section>
        <aside className="plan" aria-label="Προσωπικό πλάνο">
          <div className="sectionHead">
            <h2 tabIndex={-1} ref={planHeading} onFocus={e => e.currentTarget.scrollIntoView()}>Η βραδιά μου</h2>
            <button type="button" className="jump" onClick={() => programHeading.current?.focus()}>
              Πρόγραμμα ↑
            </button>
          </div>
          <div className="totals" aria-live="polite" aria-atomic="true">
            <span data-testid="count" data-value={plan.length}>
              <strong>{plan.length}</strong> {plan.length === 1 ? "εμφάνιση" : "εμφανίσεις"}
            </span>
            <span data-testid="minutes" data-value={minutes}>
              <strong>{minutes}</strong> λεπτά μουσικής
            </span>
          </div>
          {plan.length === 0 ? (
            <p className="empty">Πάτησε + για να ξεκινήσεις. Για αλλαγή σκηνής χρειάζεσαι 10 λεπτά.</p>
          ) : (
            <ol className="slots">
              {plan.map(id => {
                const act = acts[id]
                return (
                  <li key={id} data-testid={`slot-${id}`}>
                    <div>
                      <strong>{act.name}</strong>
                      <small>{time(act.start)}–{time(act.end)} · {stages[act.stage]}</small>
                    </div>
                    <button type="button" data-testid={`drop-${id}`}
                      aria-label={`Αφαίρεση από το πλάνο, ${act.name}`} onClick={() => toggle(id)}>
                      ×
                    </button>
                  </li>
                )
              })}
            </ol>
          )}
          <button type="button" data-testid="bonus" aria-pressed={showRoute}
            aria-expanded={showRoute} onClick={() => setShowRoute(!showRoute)}>
            Διαδρομή με περισσότερη μουσική
          </button>
          {showRoute && <Route plan={plan} toggle={toggle} />}
        </aside>
      </div>
    </main>
  )
}
