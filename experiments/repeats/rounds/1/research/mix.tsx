import * as React from 'react'
import { names, sum, type State } from './model'

function balance(state: State) {
  const total = sum(state)
  const active = names.map((_, i) => i).filter(i => !state.muted[i])
  const capacity = active.length * 10
  const levels = active.map(i => state.levels[i])
  const options: { next: number[], peak: number, error: number }[] = []

  function distribute(next: number[], left: number) {
    const remaining = active.length - next.length
    if (!remaining) {
      // Κοινός παρονομαστής 20 × total, ώστε οι ισοπαλίες να συγκρίνονται ακριβώς.
      const gaps = next.map((n, k) => Math.abs(n * total - levels[k] * 20))
      options.push({ next, peak: Math.max(...gaps), error: gaps.reduce((s, d) => s + d * d, 0) })
      return
    }
    const minimum = Math.max(0, left - (remaining - 1) * 10)
    for (let n = Math.min(left, 10); n >= minimum; n--) distribute([...next, n], left - n)
  }

  if (total && capacity >= 20) distribute([], 20)
  const [best, second] = options.sort((a, b) => a.peak - b.peak || a.error - b.error)
  const points = (peak: number) => (5 * peak / total).toFixed(2).replace('.', ',')
  const changes = (next: number[]) => active.flatMap((i, k) =>
    next[k] === levels[k] ? [] : [`${names[i]} ${levels[k]}→${next[k]}`]
  ).join(' · ')

  return <>
    <div>Σύνολο {total}/20 · Ενεργά {active.length}/4</div>
    <div>{names.map((name, i) => `${name} ${state.levels[i]}${state.muted[i] ? ' (σίγαση)' : ''}`).join(' · ')}</div>
    {!total && <p>Με άθροισμα 0 δεν ορίζονται μερίδια. Δώσε ένταση σε ενεργό κανάλι.</p>}
    {capacity < 20 && <p>Μέγιστο {capacity}. Χρειάζονται τουλάχιστον 2 ενεργά κανάλια για το 20.</p>}
    {best && <p>
      <strong style={{ color: 'var(--accent)' }}>{changes(best.next) || 'Κράτησε τη μίξη στο 20.'}</strong><br />
      Μέγιστη μεταβολή μεριδίου {points(best.peak)} ποσοστιαίες μονάδες.
    </p>}
    {second && <div>
      <strong>{second.peak === best.peak ? 'Ισοδύναμη επιλογή' : 'Επόμενη επιλογή'}</strong><br />
      {changes(second.next)} · {points(second.peak)} ποσοστιαίες μονάδες.
    </div>}
  </>
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>
      Κράτα την ισορροπία
    </button>
    {open && <section data-testid="answer" aria-live="polite">{balance(state)}</section>}
  </div>
}
