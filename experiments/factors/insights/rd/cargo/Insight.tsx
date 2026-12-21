import { useState } from 'react'
import type { State } from './model'
import { count, kg, names, stock, weight } from './model'

const lightest = names.map((_, i) => i).sort((a, b) => kg[a] - kg[b])

function finish(state: State, first: number) {
  let boxes = count(state) + 1
  let room = 120 - weight(state) - kg[first]
  for (const i of lightest) {
    const available = stock[i] - state.qty[i] - Number(i === first)
    const take = Math.min(available, 10 - boxes, Math.floor(room / kg[i]))
    boxes += take
    room -= take * kg[i]
  }
  return boxes
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const loaded = count(state)
  const left = 120 - weight(state)
  const options = lightest
    .filter(i => loaded < 10 && state.qty[i] < stock[i] && kg[i] <= left)
    .map(i => ({ i, boxes: finish(state, i) }))
  const best = Math.max(loaded, ...options.map(option => option.boxes))

  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Πόσες θέσεις θυσιάζω;
      </button>
      {open && <div data-testid="answer" aria-live="polite">
        <div style={{ display: 'grid', gap: '0.75rem', fontVariantNumeric: 'tabular-nums' }}>
          <strong>Τώρα {loaded}/10 · Απομένουν {left} kg</strong>
          {options.length === 0 ? (
            <span>{loaded === 10 ? 'Όλες οι θέσεις είναι γεμάτες.' :
              'Κανένα διαθέσιμο κιβώτιο δεν χωρά στο υπόλοιπο βάρους.'}</span>
          ) : <>
            <span>Μέγιστο πλήθος <strong>{best}/10</strong>. Κάθε γραμμή δείχνει το τελικό φορτίο
              αν διαλέξεις αυτό το κιβώτιο και συνεχίσεις με τα ελαφρύτερα διαθέσιμα.</span>
            {options.map(({ i, boxes }) => {
              const lost = best - boxes
              return (
                <div key={i}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'baseline' }}>
                    <strong style={{ marginInlineEnd: 'auto' }}>+1 {names[i]}</strong>
                    {lost > 0 && <span>−{lost} {lost === 1 ? 'θέση' : 'θέσεις'}</span>}
                    <strong style={{ color: 'var(--accent)' }}>{boxes}/10</strong>
                  </div>
                  <svg aria-hidden="true" width="100%" height="10" viewBox="0 0 199 10"
                    preserveAspectRatio="none" style={{ display: 'block', marginTop: '0.25rem' }}>
                    {Array.from({ length: 10 }, (_, n) =>
                      <g key={n} transform={`translate(${n * 20},0)`}>
                        <rect width="18" height="10" rx="1" fill={n < loaded ? 'currentColor' : 'var(--accent)'}
                          opacity={n < boxes ? 1 : 0.14} />
                        {n >= boxes && n < best && <path d="M5 9 13 1" stroke="currentColor" strokeWidth="2" />}
                      </g>
                    )}
                  </svg>
                </div>
              )
            })}
          </>}
        </div>
      </div>}
    </div>
  )
}
