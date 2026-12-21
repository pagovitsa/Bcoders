import { useState } from 'react'
import type { State } from './model'
import { count, kg, names, stock, weight } from './model'

type Load = { boxes: number, kilos: number }

function compare(a: Load, b: Load) {
  return b.boxes - a.boxes || b.kilos - a.kilos
}

function options(state: State) {
  const boxes = count(state)
  const kilos = weight(state)
  return names.flatMap((name, next) => {
    if (boxes === 10 || state.qty[next] === stock[next] || kilos + kg[next] > 120) return []
    let best = { boxes: boxes + 1, kilos: kilos + kg[next] }

    function fill(i: number, load: Load) {
      if (i === names.length || load.boxes === 10) {
        if (compare(load, best) < 0) best = load
        return
      }
      const available = stock[i] - state.qty[i] - Number(i === next)
      const limit = Math.min(available, 10 - load.boxes, Math.floor((120 - load.kilos) / kg[i]))
      for (let n = 0; n <= limit; n++) {
        fill(i + 1, { boxes: load.boxes + n, kilos: load.kilos + n * kg[i] })
      }
    }

    fill(0, best)
    return [{ name, ...best }]
  }).sort(compare)
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const rows = open ? options(state) : []
  const boxes = count(state)
  const kilos = weight(state)
  const tied = rows.length > 1 && compare(rows[0], rows[rows.length - 1]) === 0

  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Αν φορτώσω αυτό;
      </button>
      {open && <div data-testid="answer" aria-live="polite" style={{ fontVariantNumeric: 'tabular-nums' }}>
        <strong>Τώρα · {boxes}/10 κιβώτια · {kilos}/120 kg</strong>
        {rows.length ? <>
          <p>Τελικό φορτίο με τα περισσότερα κιβώτια. Σε ισοπαλία μετρά το μεγαλύτερο βάρος.</p>
          <table style={{ width: '100%', textAlign: 'right', borderSpacing: '0 .375rem' }}>
            <thead>
              <tr>
                <th scope="col" style={{ textAlign: 'left' }}>Επόμενο</th>
                <th scope="col">Κιβώτια</th>
                <th scope="col">Κιλά</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.name} style={{ color: compare(row, rows[0]) === 0 ? 'var(--accent)' : 'inherit' }}>
                  <th scope="row" style={{ textAlign: 'left', fontWeight: 500 }}>{row.name}</th>
                  <td>
                    <svg aria-hidden="true" width="50" height="10" viewBox="0 0 50 10" style={{ marginRight: '.25rem' }}>
                      {Array.from({ length: 10 }, (_, i) =>
                        <rect key={i} x={i * 5} y="1" width="3.5" height="8" fill="currentColor"
                          opacity={i < row.boxes ? 1 : 0.18} />
                      )}
                    </svg>
                    <strong>{row.boxes}</strong>
                  </td>
                  <td>{row.kilos}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {tied && <p>Όλες οι επιλογές δίνουν το ίδιο μέγιστο.</p>}
        </> : <p>{boxes === 10
          ? 'Γέμισαν και οι 10 θέσεις.'
          : `Απομένουν ${120 - kilos} kg. Κανένα διαθέσιμο κιβώτιο δεν χωρά στο όριο βάρους.`}</p>}
      </div>}
    </div>
  )
}
