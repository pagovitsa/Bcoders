import * as React from 'react'
import { left, near, sum, values, type State } from './model'

type Route = { cells: number[], score: number, skipped: number[] }
const samples = values.map((_, i) => i).filter(i => values[i])
const neighbors = values.map((_, i) => values.map((_, j) => j).filter(j => near(i, j)))

function routes(state: State) {
  const best: (Route | undefined)[] = [undefined, undefined]
  const start = state.path[state.path.length - 1]
  const energy = left(state)
  function visit(cell: number, cells: number[]) {
    const remaining = energy - cells.length + 1
    if (cell === 0) {
      const path = [...state.path, ...cells.slice(1)]
      const score = sum({ path })
      best.forEach((previous, i) => {
        if (remaining < 2 * i) return
        if (previous && (previous.score > score ||
          (previous.score === score && previous.cells.length <= cells.length))) return
        best[i] = { score, cells, skipped: samples.filter(n => !path.includes(n)) }
      })
    }
    if (remaining > 0) for (const next of neighbors[cell]) visit(next, [...cells, next])
  }
  visit(start, [start])
  return best
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  const plans = open ? routes(state) : []
  const [full, safe] = plans
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Αξίζει το ρίσκο;</button>
    {open && <section data-testid="answer" aria-live="polite">
      <div>Κελί {state.path[state.path.length - 1]} · Ενέργεια {left(state)} · Αξία {sum(state)}</div>
      {plans.map((plan, i) => <p key={i} style={{ borderInlineStart: '3px solid var(--accent)', paddingInlineStart: '.5rem' }}>
        <strong>{i ? 'Εφεδρεία 2 βημάτων' : 'Χωρίς υποχρεωτική εφεδρεία'}</strong><br />
        {plan ? <>
          Αξία <b>{plan.score}</b> · {plan.cells.length - 1} {plan.cells.length === 2 ? 'βήμα' : 'βήματα'} ως τη βάση<br />
          {plan.cells.join(' → ')}<br />
          {plan.skipped.length ? `Εκτός διαδρομής ${plan.skipped.join(', ')}` : 'Όλα τα δείγματα'}
        </> : i ? 'Δεν περισσεύουν 2 βήματα μετά την επιστροφή.' : 'Δεν φτάνει η ενέργεια για επιστροφή.'}
      </p>)}
      {!full ? 'Αναίρεσε βήματα μέχρι να φτάνει η ενέργεια για επιστροφή.'
        : !safe ? 'Γύρισε στη βάση χωρίς παράκαμψη.'
        : safe.score === full.score ? 'Κράτησε εφεδρεία χωρίς απώλεια αξίας.'
        : `Για ένα βήμα εκτός πορείας και ένα πίσω, κράτησε εφεδρεία με κόστος ${full.score - safe.score} ${full.score - safe.score === 1 ? 'μονάδα' : 'μονάδες'} αξίας.`}
    </section>}
  </div>
}
