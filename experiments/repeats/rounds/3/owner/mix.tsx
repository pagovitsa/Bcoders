import { useState } from 'react'
import { names, sum, type State } from './model'

function plan(state: State, mask: number) {
  const muted = names.map((_, i) => Boolean(mask & (1 << i)))
  const active = names.map((_, i) => i).filter(i => !muted[i])
  if (active.length * 10 < 20) return
  const moves = names.flatMap((name, i) => muted[i] === state.muted[i] ? [] :
    [`${name} · ${muted[i] ? 'σίγαση' : 'άρση σίγασης'}`])
  const switches = moves.length
  const gap = 20 - sum({ ...state, muted })
  const room = (i: number) => gap > 0 ? 10 - state.levels[i] : state.levels[i]
  let remaining = Math.abs(gap)
  for (const i of active.sort((a, b) => room(b) - room(a))) {
    if (!remaining) break
    const change = Math.min(room(i), remaining)
    moves.push(`${names[i]} ${gap > 0 ? '+' : '−'}${change}`)
    remaining -= change
  }
  return { moves, switches, taps: switches + Math.abs(gap) }
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const plans = Array.from({ length: 16 }, (_, mask) => plan(state, mask))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .sort((a, b) => a.taps - b.taps || a.switches - b.switches)
  const fixed = plans.find(p => !p.switches)
  const changed = plans.find(p => p.switches)!
  const saved = fixed ? fixed.taps - changed.taps : 0
  const taps = (n: number) => n === 1 ? '1 πάτημα' : `${n} πατήματα`
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Λιγότερα πατήματα</button>
    {open && <section data-testid="answer" aria-live="polite">
      <strong>Σύνολο {sum(state)} / 20</strong>
      <div>{names.map((name, i) => `${name} ${state.levels[i]}${state.muted[i] ? ' (σίγαση)' : ''}`).join(' · ')}</div>
      {[fixed, changed].map((p, i) => <div key={i} style={{ marginBlock: '0.75rem', paddingInlineStart: '0.5rem',
        borderInlineStart: `3px solid ${p === plans[0] ? 'var(--accent)' : 'currentColor'}` }}>
        <strong>{i ? 'Με αλλαγή σίγασης' : 'Ίδιες σιγάσεις'}</strong>
        {p ? <><div>{taps(p.taps)}</div>{p.moves.join(' → ') || 'Καμία αλλαγή'}</>
          : <div>Μέγιστο {state.muted.filter(m => !m).length * 10}. Χρειάζονται δύο ενεργά κανάλια για το 20.</div>}
      </div>)}
      <strong>{!fixed ? 'Χρειάζεται άρση σίγασης.' : saved > 0 ? `Άλλαξε σίγαση και γλίτωσε ${taps(saved)}.`
        : saved === 0 ? 'Ισοπαλία. Κράτησε τις σιγάσεις.' : `Κράτησε τις σιγάσεις και γλίτωσε ${taps(-saved)}.`}</strong>
      <div>Η σύγκριση αφορά μόνο τα πατήματα.</div>
    </section>}
  </div>
}
