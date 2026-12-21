import { useState } from 'react'
import type { State } from './model'
import { count, names, valid, weight } from './model'

function add(state: State, id: number): State {
  return { qty: state.qty.map((q, i) => i === id ? q + 1 : q) }
}

type Load = { boxes: number, kilos: number }
const compare = (a: Load, b: Load) => b.boxes - a.boxes || b.kilos - a.kilos

function finish(state: State, start = 0): Load {
  let best = { boxes: count(state), kilos: weight(state) }
  // Με σταθερή σειρά ειδών κάθε συνδυασμός εξετάζεται μία φορά.
  for (let i = start; i < names.length; i++) {
    const next = add(state, i)
    if (!valid(next)) continue
    const result = finish(next, i)
    if (compare(result, best) < 0) best = result
  }
  return best
}

function Forecast({ state }: { state: State }) {
  const plans = names.flatMap((name, i) => {
    const next = add(state, i)
    return valid(next) ? [{ name, ...finish(next) }] : []
  }).sort(compare)
  const boxes = count(state)
  const kilos = weight(state)

  return (
    <div style={{ display: 'grid', gap: '0.5rem', fontVariantNumeric: 'tabular-nums' }}>
      <strong>Τώρα {boxes}/10 κιβώτια · {kilos}/120 kg</strong>
      {plans.length ? <>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '0.9em' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Επόμενο</th>
              <th>Τελικά κιβώτια</th>
              <th>kg</th>
            </tr>
          </thead>
          <tbody>
            {plans.map(plan => (
              <tr key={plan.name} style={{ borderTop: '1px dotted currentColor' }}>
                <th scope="row" style={{ textAlign: 'left', paddingBlock: '0.4rem' }}>{plan.name}</th>
                <td>
                  <svg aria-hidden="true" viewBox="0 0 79 10" width="60%" style={{ marginRight: '0.4rem', maxWidth: '6rem' }}>
                    {Array.from({ length: 10 }, (_, i) => (
                      <rect key={i} x={i * 8 + 1} y="1" width="5" height="8" rx="1"
                        fill={i < boxes ? 'currentColor' : 'var(--accent)'}
                        opacity={i < plan.boxes ? 1 : 0.18} />
                    ))}
                  </svg>
                  <strong>{plan.boxes}</strong>
                </td>
                <td>{plan.kilos}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <small>Για κάθε επιλογή βλέπεις το μέγιστο πλήθος κιβωτίων και σε ισοπαλία το μεγαλύτερο βάρος. Όλα τα είδη μετρούν το ίδιο.</small>
      </> : <span>
        {boxes === 10 ? 'Γέμισαν και οι 10 θέσεις.' : 'Το όριο βάρους δεν επιτρέπει άλλο κιβώτιο.'}
        {' '}Αφαίρεσε ένα κιβώτιο για νέα σύγκριση.
      </span>}
    </div>
  )
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Αν φορτώσω αυτό;
      </button>
      {open && <div data-testid="answer" role="status"><Forecast state={state} /></div>}
    </div>
  )
}
