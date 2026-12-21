import * as React from 'react'
import { names, sum, type State } from './model'

function options(state: State) {
  const active = names.map((_, i) => i).filter(i => !state.muted[i])
  if (!active.length) return []
  const levels = [...state.levels]
  const target = Math.min(20, active.length * 10)
  let total = sum(state)
  const lowest = () => active.reduce((a, b) => levels[a] < levels[b] ? a : b)
  const highest = () => active.reduce((a, b) => levels[a] > levels[b] ? a : b)
  // Με σταθερό άθροισμα, η χειρότερη απώλεια είναι το δυνατότερο κανάλι.
  while (total !== target) {
    const change = Math.sign(target - total)
    levels[change > 0 ? lowest() : highest()] += change
    total += change
  }
  const rows = []
  let best = -1
  while (true) {
    const high = highest(), low = lowest()
    const floor = total - levels[high]
    if (floor > best) {
      const diff = levels.map((n, i) => n - state.levels[i])
      const taps = diff.reduce((n, d) => n + Math.abs(d), 0)
      const edits = active.filter(i => diff[i]).map(i =>
        `${names[i]} ${diff[i] > 0 ? '+' : '−'}${Math.abs(diff[i])}`)
      rows.push({ taps, edits, floor, total })
      best = floor
    }
    if (levels[high] - levels[low] <= 1) return rows
    levels[high]--
    levels[low]++
  }
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  const rows = open ? options(state) : []
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Αν χαθεί ένα κανάλι;</button>
    {open && <section data-testid="answer" aria-live="polite">
      <div>Τώρα {sum(state)}/20 · {names.map((name, i) => `${name} ${state.levels[i]}${state.muted[i] ? ' (σίγαση)' : ''}`).join(', ')}</div>
      {rows.length ? <>
        <p>Πλησιέστερο σύνολο <b>{rows[0].total}</b>. Τι μένει αν σιγήσει το δυνατότερο κανάλι;</p>
        {rows.map(({ taps, edits, floor }) => <p key={taps} style={{ borderInlineStart: '3px solid var(--accent)', paddingInlineStart: '.5rem' }}>
          <strong>Τουλάχιστον {floor}</strong> · {taps} {taps === 1 ? 'πάτημα' : 'πατήματα'} ±1<br />
          {edits.join(', ') || 'Καμία αλλαγή'}
        </p>)}
        <div>{rows.length > 1 ? 'Για μέγιστη αντοχή, διάλεξε την τελευταία ρύθμιση.' : 'Αυτή η ρύθμιση δίνει τη μέγιστη αντοχή.'}</div>
      </> : <p>Όλα σε σίγαση. Ενεργοποίησε τουλάχιστον ένα κανάλι για σύγκριση.</p>}
    </section>}
  </div>
}
