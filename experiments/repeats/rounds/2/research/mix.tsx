import * as React from 'react'
import { names, sum, type State } from './model'

function balance(state: State) {
  const active = state.muted.filter(muted => !muted).length
  const total = sum(state)
  const target = Math.min(20, active * 10)
  const next = state.levels.map((level, i) => state.muted[i] ? level : 0)

  // Η μεγαλύτερη υστέρηση δίνει τη μικρότερη αύξηση τετραγωνικού σφάλματος.
  for (let unit = 0; unit < target; unit++) {
    let best = -1
    let largest = -Infinity
    state.levels.forEach((level, i) => {
      if (state.muted[i] || next[i] === 10) return
      const gap = total ? target * level - total * next[i] : target - active * next[i]
      if (gap > largest) {
        largest = gap
        best = i
      }
    })
    next[best]++
  }
  return { next, target, total, active }
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  const { next, target, total, active } = balance(state)
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>
      Κράτα την ισορροπία
    </button>
    {open && <section data-testid="answer" aria-live="polite">
      <strong>Σύνολο {total} → {target} · Στόχος 20</strong>
      <p>{!active ? 'Όλα σε σίγαση. Ενεργοποίησε τουλάχιστον δύο κανάλια για να φτάσεις το 20.'
        : active === 1 ? 'Με ένα ενεργό κανάλι φτάνεις έως το 10.'
        : total === 20 ? 'Κράτησε τις ρυθμίσεις σου.'
        : total === 0 ? 'Μοίρασε τις 20 μονάδες όσο πιο ισότιμα γίνεται.'
        : 'Για τις πιο κοντινές αναλογίες, άλλαξε μόνο τα κανάλια με βέλος.'}</p>
      {names.map((name, i) => {
        const level = state.levels[i]
        const changed = level !== next[i]
        return <div key={name} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem',
          fontWeight: changed ? 700 : 400, fontVariantNumeric: 'tabular-nums' }}>
          <span>{name}</span>
          <span>{state.muted[i] && 'Σίγαση · '}{level}{changed && ` → ${next[i]}`}</span>
        </div>
      })}
    </section>}
  </div>
}
