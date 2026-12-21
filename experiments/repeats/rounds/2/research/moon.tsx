import * as React from 'react'
import { left, near, sum, values, type State } from './model'

// Στον συγκεκριμένο χάρτη κάθε βατό κελί έχει διαδρομή μόνο προς τα πάνω και αριστερά.
const distance = (cell: number) => Math.floor(cell / 4) + cell % 4
type Route = { steps: number[], score: number, reserve: number }

function options(state: State, start: number) {
  const routes: Route[] = []
  function visit(cell: number, steps: number[], reserve: number) {
    if (distance(cell) > reserve) return
    if (cell === 0) routes.push({ steps, reserve, score: sum({ path: [...state.path, ...steps] }) })
    if (!reserve) return
    values.forEach((_, next) => {
      if (near(cell, next)) visit(next, [...steps, next], reserve - 1)
    })
  }
  visit(start, [], left(state))
  routes.sort((a, b) => b.score - a.score || b.reserve - a.reserve)
  const choices: Route[] = []
  let maxReserve = -1
  for (const route of routes) {
    if (route.reserve <= maxReserve) continue
    choices.push(route)
    maxReserve = route.reserve
  }
  return choices
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  const cell = state.path[state.path.length - 1]
  const energy = left(state)
  const deficit = distance(cell) - energy
  const choices = open ? options(state, cell) : []
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>
      Τι κοστίζει η εφεδρεία;
    </button>
    {open && <section data-testid="answer" aria-live="polite">
      <strong>Κελί {cell} · Ενέργεια {energy} · Αξία {sum(state)}</strong>
      {deficit > 0 && <p>Η επιστροφή απαιτεί {distance(cell)} βήματα. Έλλειμμα ενέργειας {deficit}.
        Αναίρεσε βήματα μέχρι να φτάνει η ενέργεια.</p>}
      {choices.map(({ steps, score, reserve }, i) => {
        const previous = choices[i - 1]
        const min = previous ? previous.reserve + 1 : 0
        const lost = values.map((_, n) => n).filter(n => values[n] && previous?.steps.includes(n)
          && !steps.includes(n) && !state.path.includes(n))
        return <div key={reserve} style={{ marginTop: '0.5rem', paddingLeft: '0.5rem', borderLeft: '2px solid var(--accent)' }}>
          <strong>Εφεδρεία {min}{reserve > min && `–${reserve}`} · Αξία {score}</strong>
          <div>{steps.length ? `Πρώτο βήμα στο κελί ${steps[0]}.` : 'Μείνε στη βάση.'}</div>
          {lost.length > 0 && <div>Αφήνεις {lost.length === 1 ? 'το κελί' : 'τα κελιά'} {lost.join(', ')}.</div>}
        </div>
      })}
    </section>}
  </div>
}
