import * as React from 'react'
import { left, near, sum, values, type State } from './model'

type Route = { cells: number[], gain: number, spare: number }

function compare(state: State) {
  const here = state.path[state.path.length - 1]
  const energy = left(state)
  const collected = sum(state)
  const best: (Route | undefined)[] = []

  function visit(cells: number[], spare: number) {
    const at = cells[cells.length - 1]
    if (at === 0) {
      const gain = sum({ path: [...state.path, ...cells] }) - collected
      for (const reserve of [0, 2]) {
        const old = best[reserve]
        if (spare >= reserve && (!old || gain > old.gain || (gain === old.gain && spare > old.spare))) {
          best[reserve] = { cells, gain, spare }
        }
      }
    }
    if (spare) for (const next of [at - 4, at - 1, at + 1, at + 4]) {
      if (near(at, next)) visit([...cells, next], spare - 1)
    }
  }
  visit([here], energy)
  const full = best[0], safe = best[2]
  const lost = values.flatMap((v, i) => v && !state.path.includes(i) &&
    full?.cells.includes(i) && !safe?.cells.includes(i) ? [i] : [])

  return <>
    <div>Θέση {here} · Ενέργεια {energy} · Αξία {collected}</div>
    {[full, safe].map((route, i) => <p key={i}>
      <strong>{i ? 'Με εφεδρεία 2' : 'Χωρίς απαίτηση εφεδρείας'}</strong><br />
      {route ? <>
        Αξία +{route.gain} · Βήματα {energy - route.spare} · Υπόλοιπο {route.spare}<br />
        {route.cells.join(' → ')}
      </> : 'Ανέφικτη επιστροφή.'}
    </p>)}
    <strong style={{ color: 'var(--accent)' }}>
      {!full ? 'Αναίρεσε το τελευταίο βήμα για να ξανασχεδιάσεις την επιστροφή.'
        : !safe ? 'Επίλεξε επιστροφή χωρίς εφεδρεία 2.'
        : full.gain === safe.gain ? 'Κράτησε την εφεδρεία χωρίς απώλεια αξίας.'
        : `Κράτησε την εφεδρεία αν δέχεσαι απώλεια αξίας ${full.gain - safe.gain}.`}
    </strong>
    {safe && lost.length > 0 && <div>Δείγματα που μένουν εκτός · {lost.join(', ')}</div>}
  </>
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>
      Τι κοστίζει η εφεδρεία;
    </button>
    {open && <section data-testid="answer" aria-live="polite">{compare(state)}</section>}
  </div>
}
