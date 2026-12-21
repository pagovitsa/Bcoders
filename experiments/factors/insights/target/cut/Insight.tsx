import { useState } from 'react'
import type { State } from './model'
import { names, total } from './model'

function differences(order: number[], secs: number[]) {
  return order.slice(1).map((id, i) => Math.abs(secs[id] - secs[order[i]]))
}

function preview({ order, secs }: State, step: number) {
  if (!step) return
  let best: { id: number, duration: number, gaps: number[], max: number } | undefined
  for (const id of order) {
    const duration = secs[id] + step
    if (duration < 2 || duration > 10) continue
    const adjusted = secs.map((value, i) => i === id ? duration : value)
    const gaps = differences(order, adjusted)
    const max = Math.max(...gaps)
    if (!best || max < best.max) best = { id, duration, gaps, max }
  }
  return best
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const { order, secs } = state
  const sum = total(state)
  const step = Math.sign(20 - sum)
  const now = differences(order, secs)
  const next = open && preview(state, step)

  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Πού αλλάζει ο ρυθμός;
      </button>
      {open && <div data-testid="answer" aria-live="polite" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {next && <>
          <strong style={{ color: 'var(--accent)', fontSize: '1.125em' }}>
            {names[next.id]} · {secs[next.id]} → {next.duration} δευτ.
          </strong>
          <p>Σύνολο {sum} → {sum + step} δευτ. με στόχο τα 20.</p>
        </>}
        <table style={{ width: '100%', textAlign: 'right', borderSpacing: '0 .5rem' }}>
          <thead>
            <tr>
              <th scope="col" style={{ textAlign: 'left' }}>Διαφορά (δευτ.)</th>
              <th scope="col">Τώρα</th>
              {next && <th scope="col">Μετά</th>}
            </tr>
          </thead>
          <tbody>
            {now.map((gap, i) => (
              <tr key={order[i]}>
                <th scope="row" style={{ textAlign: 'left', fontWeight: 500 }}>
                  {names[order[i]]} → {names[order[i + 1]]}
                </th>
                <td>{gap}</td>
                {next && <td>{gap === next.gaps[i] ? gap :
                  <strong style={{ color: 'var(--accent)' }}>{next.gaps[i]}</strong>}
                </td>}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ color: 'var(--accent)', fontWeight: 700 }}>
              <th scope="row" style={{ textAlign: 'left' }}>Μέγιστη διαφορά</th>
              <td>{Math.max(...now)}</td>
              {next && <td>{next.max}</td>}
            </tr>
          </tfoot>
        </table>
        {next && <p>Ένα βήμα προς τα 20 δευτ. με το μικρότερο δυνατό άλμα ρυθμού.
          Σε ισοπαλία προηγείται η πρώτη σκηνή. Μια απότομη αλλαγή μπορεί να είναι σκόπιμη.</p>}
      </div>}
    </div>
  )
}
