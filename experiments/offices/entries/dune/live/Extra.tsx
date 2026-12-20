import { useRef, useState } from "react"
import type { Act } from "./Studio"

type Props = {
  acts: Act[]
  stages: string[]
  ids: number[]
  feasible: (ids: number[]) => boolean
  onApply: (next: number[]) => void
}

type Plan = { mask: number; route: number[]; music: number; walk: number; rest: number }

function choices({ acts, ids, feasible }: Props) {
  const plans: Plan[] = []
  for (let mask = 1; mask < 2 ** acts.length; mask++) {
    if (!ids.every(id => mask & (1 << id))) continue
    const route = acts.map((_, i) => i).filter(i => mask & (1 << i))
    if (!feasible(route)) continue
    const music = route.reduce((n, i) => n + acts[i].end - acts[i].start, 0)
    const walk = route.filter((i, j) => j > 0 && acts[i].stage !== acts[route[j - 1]].stage).length * 10
    const span = acts[route[route.length - 1]].end - acts[route[0]].start
    plans.push({ mask, route, music, walk, rest: span - music - walk })
  }
  // Show only routes to which no further concert can be added.
  return plans.filter(p => !plans.some(q => q !== p && (p.mask & q.mask) === p.mask))
    .sort((a, b) => b.music - a.music || a.walk - b.walk || a.rest - b.rest)
}

export function Extra(props: Props) {
  const { acts, ids, stages, onApply } = props
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState({ base: "", index: 0 })
  const button = useRef<HTMLButtonElement>(null)
  const plans = choices(props)
  const base = ids.join(",")
  const index = base === choice.base ? choice.index : 0
  const { route, music, walk, rest } = plans[index]
  const gain = music - ids.reduce((n, i) => n + acts[i].end - acts[i].start, 0)

  return (
    <div className="routes">
      <button ref={button} data-testid="bonus" aria-pressed={open} onClick={() => setOpen(!open)}>
        Τι άλλο προλαβαίνω; <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <section data-testid="benefit" aria-label="Προτάσεις διαδρομής">
          <div aria-live="polite">
            <h3>{gain ? "+" + gain + "′ μουσικής" : "Γεμάτη διαδρομή"}</h3>
            <p>{!gain ? "Δεν χωρά άλλη συναυλία χωρίς να αλλάξεις επιλογές."
              : index ? "Εναλλακτική με τις επιλογές σου."
              : ids.length ? "Κράτησε τις επιλογές σου και άκου όσο γίνεται περισσότερη μουσική."
              : "Η διαδρομή με τον περισσότερο χρόνο μουσικής και τη μικρότερη αναμονή."}</p>
            <ul>
              {route.map(i => (
                <li key={i}>
                  <strong>{Math.floor(acts[i].start / 60)}:{String(acts[i].start % 60).padStart(2, "0")}</strong>
                  <div>{acts[i].name}<small>{stages[acts[i].stage]} · {ids.includes(i) ? "Στη διαδρομή" : "Πρόταση"}</small></div>
                </li>
              ))}
            </ul>
            <p>{music}′ μουσική · {walk}′ περπάτημα · {rest}′ διάλειμμα</p>
          </div>
          {gain > 0 && (
            <button onClick={() => { onApply(route); button.current?.focus() }}>Προσθήκη προτάσεων</button>
          )}
          {plans.length > 1 && (
            <button className="next" onClick={() => setChoice({ base, index: (index + 1) % plans.length })}>
              Άλλη διαδρομή ({index + 1}/{plans.length}) →
            </button>
          )}
        </section>
      )}
    </div>
  )
}
