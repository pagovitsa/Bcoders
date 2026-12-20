"use client"

import { useState } from "react"
import Art from "./Art"
import { useStored } from "./stored"

const stages = ["Προβλήτα", "Θόλος", "Κήπος"]
// Minutes from the first concert, in timetable order.
const acts = [
  { name: "Χάλκινα Νερά", genre: "Βαλκανικά πνευστά", stage: 0, start: 0, end: 40 },
  { name: "Μέλι και Κρότος", genre: "Πειραματική ποπ", stage: 1, start: 30, end: 60 },
  { name: "Χάρτινα Ψάρια", genre: "Ψυχεδελικό ροκ", stage: 2, start: 50, end: 90 },
  { name: "Ακτή Μηδέν", genre: "Ηλεκτρονική τζαζ", stage: 0, start: 90, end: 120 },
  { name: "Ιώδης Ώρα", genre: "Έγχορδα και φωνές", stage: 2, start: 90, end: 130 },
  { name: "Κομήτες Νότου", genre: "Χορευτική σόουλ", stage: 1, start: 130, end: 180 },
]

function clock(offset: number) {
  return `${18 + Math.floor(offset / 60)}:${String(offset % 60).padStart(2, "0")}`
}

function interval(id: number) {
  return `${clock(acts[id].start)}–${clock(acts[id].end)}`
}

function duration(ids: number[]) {
  return ids.reduce((sum, id) => sum + acts[id].end - acts[id].start, 0)
}

function conflict(ids: number[]) {
  for (let i = 1; i < ids.length; i++) {
    const a = acts[ids[i - 1]]
    const b = acts[ids[i]]
    const gap = b.start - a.end
    if (gap < 0) return `Οι συναυλίες «${a.name}» και «${b.name}» συμπίπτουν χρονικά.`
    if (a.stage !== b.stage && gap < 10) {
      return `«${a.name}» και «${b.name}» παίζουν σε διαφορετικές σκηνές. Χρειάζεσαι 10′ για τη διαδρομή και έχεις ${gap}′.`
    }
  }
  return null
}

function insert(picks: number[], id: number) {
  return [...picks, id].sort((a, b) => a - b)
}

const initial: number[] = []
function valid(raw: unknown): raw is number[] {
  return Array.isArray(raw) && raw.length <= acts.length &&
    raw.every((id, i) => Number.isInteger(id) && id >= 0 && id < acts.length &&
      (i === 0 || raw[i - 1] < id)) && !conflict(raw)
}

function longestPlan(picks: number[]) {
  let best = picks
  const ids = acts.map((_, i) => i)
  for (let mask = 1; mask < 2 ** acts.length; mask++) {
    const plan = ids.filter(id => picks.includes(id) || (mask & (1 << id)))
    if (!conflict(plan) && duration(plan) > duration(best)) best = plan
  }
  return best
}

function Journey({ plan }: { plan: number[] }) {
  const walks = plan.filter((id, i) => i > 0 && acts[id].stage !== acts[plan[i - 1]].stage)
  const elapsed = acts[plan[plan.length - 1]].end - acts[plan[0]].start
  const free = elapsed - duration(plan) - walks.length * 10
  return (
    <div className="journey">
      <div className="hours" aria-hidden="true">
        <span>18:00</span><span>19:00</span><span>20:00</span><span>21:00</span>
      </div>
      <svg viewBox="0 0 360 28" role="img"
        aria-label={plan.map(id => `${acts[id].name}, ${interval(id)}`).join(". ")}>
        <rect width="360" height="28" fill="#b3a5db" />
        {plan.map(id => {
          const act = acts[id]
          const width = (act.end - act.start) * 2
          return (
            <g key={id} transform={`translate(${act.start * 2} 0)`} data-stage={act.stage}>
              <rect width={width} height="28" fill="var(--night)" stroke="var(--lilac)" />
              <text x={width / 2} y="19" textAnchor="middle" fill="var(--stage)"
                textLength={act.stage === 0 ? Math.min(width - 8, 70) : undefined}
                lengthAdjust="spacingAndGlyphs">{stages[act.stage]}</text>
            </g>
          )
        })}
      </svg>
      <span>{walks.length * 10}′ περπάτημα · {free}′ ελεύθερα ανάμεσα στις συναυλίες</span>
    </div>
  )
}

function Alternative({ picks }: { picks: number[] }) {
  const best = longestPlan([])
  const gain = duration(best) - duration(picks)
  if (!gain) return <p>Έχεις ήδη τη μέγιστη δυνατή διάρκεια μουσικής για τη βραδιά.</p>
  const names = (ids: number[]) => ids.map(id => `«${acts[id].name}»`).join(" και ")
  return (
    <p>Δεν χωρά άλλη συναυλία. Κερδίζεις {gain}′ μόνο αν αλλάξεις επιλογές.
      Μια λύση είναι να βγάλεις {names(picks.filter(id => !best.includes(id)))}
      {" "}και να προσθέσεις {names(best.filter(id => !picks.includes(id)))}.</p>
  )
}

export default function Studio() {
  const [picks, save, warning] = useStored(initial, valid)
  const [filter, setFilter] = useState(-1)
  const [error, setError] = useState<{ id: number, message: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const minutes = duration(picks)
  const best = expanded ? longestPlan(picks) : picks
  const additions = best.filter(id => !picks.includes(id))
  const conflicts = acts.map((act, id) => {
    if (picks.includes(id) || (filter !== -1 && act.stage !== filter)) return null
    return conflict(insert(picks, id))
  })

  function commit(next: number[]) {
    save(next)
    setError(null)
  }

  function toggle(id: number) {
    if (picks.includes(id)) return commit(picks.filter(i => i !== id))
    const next = insert(picks, id)
    const message = conflict(next)
    if (message) setError({ id, message })
    else commit(next)
  }

  return (
    <main className="festival">
      <header className="hero">
        <div className="poster">
          <p className="eyebrow">Φεστιβάλ μουσικής · Παλιό λιμάνι</p>
          <h1>Συχνότητα</h1>
          <p className="date"><strong>22 Αυγούστου</strong> <span>18:00–21:00</span></p>
        </div>
        <div className="art" aria-hidden="true"><Art /></div>
      </header>

      {warning && <p className="warning" role="status">{warning}</p>}
      <div className="layout">
        <section className="schedule" id="program" aria-labelledby="schedule-title">
          <div className="section-head">
            <h2 id="schedule-title">Πρόγραμμα</h2>
            <a className="jump" href="#plan">Το πλάνο μου ({picks.length}) ↓</a>
          </div>
          <div className="filters" role="group" aria-label="Φίλτρο σκηνής">
            {["Όλες", ...stages].map((stage, index) => {
              const id = index - 1
              return (
                <button key={stage} data-stage={id} aria-pressed={filter === id}
                  data-testid={id < 0 ? "stage-all" : `stage-${id}`}
                  onClick={() => { setFilter(id); setError(null) }}>
                  {id >= 0 && <span className="dot" aria-hidden="true" />}{stage}
                </button>
              )
            })}
          </div>
          <p className="rule">Υπολόγισε 10′ για κάθε αλλαγή σκηνής.
            {conflicts.some(Boolean) && <span> Πάτησε το <b>!</b> για να δεις γιατί δεν χωρά μια συναυλία.</span>}
          </p>
          <ul className="acts">
            {acts.map((act, id) => {
              if (filter !== -1 && act.stage !== filter) return null
              const picked = picks.includes(id)
              const rejected = error?.id === id
              const clash = conflicts[id]
              return (
                <li className="act" key={id} data-stage={act.stage} data-picked={picked}
                  data-testid={`act-${id}`}>
                  <div className="when">
                    <span className="time">{interval(id)}</span>
                    <span className="stage"><span className="dot" aria-hidden="true" />{stages[act.stage]}</span>
                  </div>
                  <div className="artist">
                    <h3>{act.name}</h3>
                    <span className="genre">{act.genre}</span>
                  </div>
                  <button className="pick" data-testid={`pick-${id}`} aria-pressed={picked}
                    data-clash={!!clash} title={clash ?? undefined}
                    aria-label={clash ? `Γιατί δεν χωρά η συναυλία «${act.name}»;` : `${act.name} στο πλάνο μου`}
                    onClick={() => toggle(id)}
                    aria-describedby={rejected ? "conflict" : undefined}>
                    <span aria-hidden="true">{picked ? "✓" : clash ? "!" : "+"}</span>
                  </button>
                  {rejected && <p className="conflict" data-testid="conflict" id="conflict" role="alert">
                    {error.message}
                  </p>}
                </li>
              )
            })}
          </ul>
        </section>

        <section className="ticket" id="plan" aria-labelledby="plan-title">
          <div className="ticket-head">
            <h2 id="plan-title">Το πλάνο μου</h2>
            <div className="totals" aria-live="polite" aria-atomic="true">
              <span data-testid="count" data-value={picks.length}>
                <strong>{picks.length}</strong> {picks.length === 1 ? "συναυλία" : "συναυλίες"}
              </span>
              <span data-testid="minutes" data-value={minutes}>
                <strong>{minutes}′</strong> μουσικής
              </span>
            </div>
          </div>
          {picks.length === 0 ? (
            <p className="empty">Πάτησε το + δίπλα στο πρώτο σου σχήμα. Εδώ θα δεις τη διαδρομή σου από σκηνή σε σκηνή.</p>
          ) : (
            <ol className="route">
              {picks.map((id, i) => {
                const act = acts[id]
                const prev = acts[picks[i - 1]]
                return (
                  <li key={id} className="slot" data-testid={`slot-${id}`} data-stage={act.stage}>
                    {prev && <span className="transfer">
                      {prev.stage === act.stage ? "Ίδια σκηνή" : "10′ περπάτημα"}
                      {act.start - prev.end > (prev.stage === act.stage ? 0 : 10) &&
                        ` · ${act.start - prev.end - (prev.stage === act.stage ? 0 : 10)}′ διάλειμμα`}
                    </span>}
                    <div className="stop">
                      <div>
                        <strong>{act.name}</strong>
                        <span className="detail">{interval(id)} · {stages[act.stage]}</span>
                      </div>
                      <button className="drop" data-testid={`drop-${id}`} onClick={() => toggle(id)}
                        aria-label={`Αφαίρεση από το πλάνο, ${act.name}`}>×</button>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
          <div className="suggest">
            <button className="bonus" data-testid="bonus" aria-pressed={expanded}
              aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
              Βρες κι άλλη μουσική <span aria-hidden="true">{expanded ? "−" : "+"}</span>
            </button>
            {expanded && (
              <section className="benefit" data-testid="benefit" aria-live="polite">
                {additions.length ? (
                  <>
                    <h3>+{duration(additions)}′ μουσικής</h3>
                    <p>Η μεγαλύτερη διάρκεια από όλες τις σκηνές, κρατώντας κάθε επιλογή σου.</p>
                    <Journey plan={best} />
                    <ul>
                      {additions.map(id => (
                        <li key={id}>
                          <strong>{acts[id].name}</strong>
                          <span className="detail">{interval(id)} · {stages[acts[id].stage]}</span>
                        </li>
                      ))}
                    </ul>
                    <button className="apply" onClick={() => commit(best)}>
                      Προσθήκη στο πλάνο · {duration(best)}′ συνολικά
                    </button>
                  </>
                ) : (
                  <>
                    <h3>Πλήρες πλάνο · {minutes}′ μουσικής</h3>
                    <Journey plan={picks} />
                    <Alternative picks={picks} />
                  </>
                )}
              </section>
            )}
          </div>
          <a className="back" href="#program">↑ Πίσω στο πρόγραμμα</a>
        </section>
      </div>
    </main>
  )
}
