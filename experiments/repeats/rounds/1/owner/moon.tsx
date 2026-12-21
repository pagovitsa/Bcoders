import * as React from 'react'
import { left, near, sum, values, type State } from './model'

const neighbors = values.map((_, i) => values.map((_, j) => j).filter(j => near(i, j)))
const distance = [0]
const queue = [0]
for (const i of queue) {
  for (const j of neighbors[i]) {
    if (distance[j] !== undefined) continue
    distance[j] = distance[i] + 1
    queue.push(j)
  }
}

function Routes({ state }: { state: State }) {
  const here = state.path[state.path.length - 1]
  const energy = left(state)
  const options = energy ? neighbors[here].map(first => {
    let score = -1
    let route: number[] = []
    function visit(steps: number[]) {
      const cell = steps[steps.length - 1]
      if (steps.length + distance[cell] > energy) return
      if (cell === 0) {
        const value = sum({path: [...state.path, ...steps]})
        if (value > score || (value === score && steps.length < route.length)) {
          score = value
          route = steps
        }
      }
      if (steps.length < energy) {
        for (const next of neighbors[cell]) visit([...steps, next])
      }
    }
    visit([first])
    return {first, score, route}
  }) : []
  const best = Math.max(-1, ...options.map(o => o.score))
  const picks = options.filter(o => o.score === best).map(o => o.first)
  return <>
    <div>Θέση {here} · Ενέργεια {energy} · Αξία {sum(state)}</div>
    <p><strong>{best >= 0 ? `Πήγαινε στο ${picks.join(' ή στο ')} για αξία ${best} με επιστροφή.`
      : here === 0 ? 'Μείνε στη βάση. Δεν αρκεί η ενέργεια για νέα έξοδο και επιστροφή.'
      : `Έλλειμμα ενέργειας για επιστροφή στη βάση · ${distance[here] - energy}`}</strong></p>
    {options.map(({first, score, route}) => <div key={first} style={{
      marginTop:'0.75em', paddingLeft:'0.5em',
      borderLeft: score >= 0 && score === best ? '3px solid var(--accent, currentColor)' : '1px solid currentColor'
    }}>
      <b>Προς {first}</b> · {score < 0
        ? `Έλλειμμα επιστροφής ${1 + distance[first] - energy}`
        : <>Αξία {score}<div>{[here, ...route].join(' → ')}</div></>}
    </div>)}
  </>
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Σύγκρινε τα επόμενα βήματα</button>
    {open && <section data-testid="answer" aria-live="polite"><Routes state={state} /></section>}
  </div>
}
