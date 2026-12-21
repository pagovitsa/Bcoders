import { useState } from 'react'
import { left, near, sum, values, type State } from './model'

type Route = { path: number[], score: number }
const rank = (a: Route, b: Route) => b.score - a.score || a.path.length - b.path.length
const neighbors = values.map((_, from) => values.map((_, to) => to).filter(to => near(from, to)))

function bestReturn(state: State, next: number) {
  let best: Route | undefined
  function visit(path: number[]) {
    const here = path[path.length - 1]
    if (here === 0) {
      const option = { path, score: sum({ path: [...state.path, ...path] }) }
      if (!best || rank(option, best) < 0) best = option
    }
    if (path.length < left(state)) {
      for (const cell of neighbors[here]) visit([...path, cell])
    }
  }
  visit([next])
  return best
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const here = state.path[state.path.length - 1]
  const options = open && left(state) ? neighbors[here].map(next => ({ next, route: bestReturn(state, next) })) : []
  const best = options.flatMap(o => o.route ? [o.route] : []).sort(rank)[0]
  const choices = options.filter(o => o.route && !rank(o.route, best)).map(o => o.next)
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Αξία με επιστροφή</button>
    {open && <section data-testid="answer" aria-live="polite">
      <div>Θέση {here} · Ενέργεια {left(state)} · Αξία {sum(state)}</div>
      <strong>{best ? `Προτίμησε το ${choices.join(' ή το ')} για τελική αξία ${best.score}.`
        : here === 0 ? 'Μείνε στη βάση. Δεν περισσεύει ενέργεια για νέα έξοδο με επιστροφή.'
        : 'Η ενέργεια δεν φτάνει για επιστροφή. Αναίρεσε το τελευταίο βήμα.'}</strong>
      {options.map(({ next, route }) => <div key={next} style={{ marginBlockStart: '0.75rem',
        paddingInlineStart: '0.5rem', borderInlineStart: `3px solid ${choices.includes(next) ? 'var(--accent)' : 'currentColor'}` }}>
        <strong>Προς το {next}</strong>
        {route ? <>
          <div>Αξία {route.score} · {route.path.length === 1 ? '1 βήμα' : `${route.path.length} βήματα`}</div>
          <div>{[here, ...route.path].join(' → ')}</div>
          {route.score < best.score && <div>Διαφορά αξίας −{best.score - route.score}</div>}
        </> : <div>Δεν επαρκεί η ενέργεια για επιστροφή.</div>}
      </div>)}
    </section>}
  </div>
}
