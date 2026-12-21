import * as React from 'react'
import { names, sum, type State } from './model'

function Balance({ state }: { state: State }) {
  const { levels, muted } = state
  const total = sum(state)
  const active = levels.map((_, i) => i).filter(i => !muted[i])
  const target = Math.min(20, active.length * 10)
  const trial = [...levels]
  let best = [...levels]
  let error = Infinity
  let ties = 0

  function search(index: number, left: number, worst: number) {
    if (worst > error) return
    if (index === active.length) {
      if (worst < error) {
        best = [...trial]
        error = worst
        ties = 0
      }
      ties++
      return
    }
    const i = active[index]
    const capacity = (active.length - index - 1) * 10
    for (let n = Math.max(0, left - capacity); n <= Math.min(left, 10); n++) {
      trial[i] = n
      // Κοινός παρονομαστής για ακριβή σύγκριση των μεριδίων.
      const diff = total ? n * total - levels[i] * target : n * active.length - target
      search(index + 1, left - n, Math.max(worst, Math.abs(diff)))
    }
  }
  search(0, target, 0)
  return <>
    <strong style={{borderLeft:'3px solid var(--accent, currentColor)', paddingLeft:'0.5em'}}>Σύνολο {total} → {target}</strong>
    <p>{target < 20 ? `Μέγιστο ${target}/20. Χρειάζονται δύο ενεργά κανάλια.`
      : total === 0 ? 'Μοίρασε την ένταση όσο γίνεται ισόποσα.'
      : total === 20 ? 'Κράτησε τις ρυθμίσεις. Έφτασες τον στόχο.'
      : `Μέγιστη μεταβολή μεριδίου ${(5 * error / total).toFixed(2).replace('.', ',')} ποσοστιαίες μονάδες.`}</p>
    {names.map((name, i) => <div key={name} style={{display:'flex', justifyContent:'space-between'}}>
      <span>{name}</span>
      {muted[i] ? <span>{levels[i]} · σίγαση</span> : <span>{levels[i]} → <b>{best[i]}</b></span>}
    </div>)}
    {ties > 1 && <p>Μία από {ties} ισοδύναμες λύσεις.</p>}
  </>
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Κράτησε τις αναλογίες</button>
    {open && <section data-testid="answer" aria-live="polite"><Balance state={state} /></section>}
  </div>
}
