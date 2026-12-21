import { useState } from 'react'
import { left, near, sum, values, type State } from './model'

const neighbors = values.map((_, cell) => values.map((_, i) => i).filter(i => near(cell, i)))

function bestReturn(state: State, first: number) {
  const budget = left(state)
  let score = -1
  let route: number[] = []
  function visit(cell: number, steps: number[]) {
    if (cell === 0) {
      const value = sum({ path: [...state.path, ...steps] })
      if (value > score || (value === score && steps.length < route.length)) {
        score = value
        route = steps
      }
    }
    if (steps.length < budget) {
      for (const next of neighbors[cell]) visit(next, [...steps, next])
    }
  }
  visit(first, [first])
  return { first, score, route }
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const here = state.path[state.path.length - 1]
  const choices = open && left(state) ? neighbors[here].map(i => bestReturn(state, i)) : []
  const best = Math.max(...choices.map(c => c.score))
  const recommended = choices.filter(c => c.score === best).map(c => c.first)
  return <div className="idea">
    <button data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Επόμενο βήμα και επιστροφή</button>
    {open && <section data-testid="answer" aria-live="polite">
      <div>Θέση {here} · Αξία {sum(state)} · Ενέργεια {left(state)}</div>
      <strong>{best >= 0 ? `Για αξία ${best}, πήγαινε στο ${recommended.join(' ή ')}.`
        : here === 0 ? 'Μείνε στη βάση. Δεν περισσεύει ενέργεια για νέα διαδρομή.'
        : 'Η ενέργεια δεν αρκεί για επιστροφή. Αναίρεσε το τελευταίο βήμα.'}</strong>
      {choices.map(({ first, score, route }) => <div key={first} style={{
        marginTop: '0.5rem', paddingLeft: '0.5rem',
        borderLeft: score >= 0 && score === best ? '3px solid var(--accent)' : '1px solid currentColor'
      }}>
        <b>Προς {first} · {score < 0 ? 'Χωρίς επιστροφή' : `Τελική αξία ${score}`}</b>
        {route.length > 0 && <>
          <div>{route.length} {route.length === 1 ? 'βήμα' : 'βήματα'} μέχρι τη βάση</div>
          <div style={{ fontVariantNumeric: 'tabular-nums' }}>{here}
            {route.map((cell, i) => <span key={i}><wbr /> →&nbsp;{cell}</span>)}
          </div>
        </>}
      </div>)}
    </section>}
  </div>
}
