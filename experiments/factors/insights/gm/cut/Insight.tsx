import { useState } from 'react'
import type { State } from './model'
import { names, total, valid } from './model'

function rhythm({ order, secs }: State) {
  const gaps = order.slice(1).map((id, i) => Math.abs(secs[id] - secs[order[i]]))
  return { gaps, peak: Math.max(...gaps) }
}

function Preview({ state }: { state: State }) {
  const { order, secs } = state
  const duration = total(state)
  const step = Math.sign(20 - duration)
  const current = rhythm(state)
  const options = step === 0 ? [] : order.flatMap(id => {
    const next = { order, secs: secs.map((s, i) => i === id ? s + step : s) }
    return valid(next) ? [{ id, ...rhythm(next) }] : []
  }).sort((a, b) => a.peak - b.peak)
  const [best, second] = options

  return (
    <div style={{ display: 'grid', gap: '0.5rem', fontVariantNumeric: 'tabular-nums' }}>
      {best ? <>
        <strong style={{ color: 'var(--accent)' }}>
          Δοκίμασε {names[best.id]} από {secs[best.id]}″ σε {secs[best.id] + step}″
        </strong>
        <span>Σύνολο {duration}″ → {duration + step}″ · στόχος 20″</span>
      </> : <strong>Στον στόχο των 20″</strong>}
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '0.9em' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }}>Διαφορά</th>
            <th>Τώρα</th>
            {best && <th>Μετά</th>}
          </tr>
        </thead>
        <tbody>
          {current.gaps.map((gap, i) => (
            <tr key={order[i]} style={{ borderTop: '1px dotted currentColor' }}>
              <th scope="row" style={{ textAlign: 'left', fontWeight: 'normal', paddingBlock: '0.3rem' }}>
                {names[order[i]]} → {names[order[i + 1]]}
              </th>
              <td>{gap}″</td>
              {best && <td style={best.gaps[i] === gap ? undefined : { color: 'var(--accent)', fontWeight: 'bold' }}>
                {best.gaps[i]}″
              </td>}
            </tr>
          ))}
        </tbody>
        <tfoot style={{ fontWeight: 'bold', borderTop: '1px solid currentColor' }}>
          <tr>
            <th scope="row" style={{ textAlign: 'left', paddingTop: '0.3rem' }}>Μεγαλύτερη</th>
            <td>{current.peak}″</td>
            {best && <td>{best.peak}″</td>}
          </tr>
        </tfoot>
      </table>
      {best && <small>
        Από τις αλλαγές του 1″ προς τον στόχο, αυτή κρατά τη μεγαλύτερη διαφορά όσο γίνεται μικρότερη.
        {best.peak === second?.peak && ' Σε ισοπαλία προηγείται η πρώτη σκηνή στη σειρά.'}
        {' '}Η απότομη αλλαγή μπορεί να είναι σκόπιμη.
      </small>}
    </div>
  )
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Πού αλλάζει ο ρυθμός;
      </button>
      {open && <div data-testid="answer" role="status"><Preview state={state} /></div>}
    </div>
  )
}
