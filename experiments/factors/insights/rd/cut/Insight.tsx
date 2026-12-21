import { useState } from 'react'
import type { State } from './model'
import { names, total } from './model'

function cuts([a, b, c]: number[]) {
  return [a, a + b, a + b + c]
}

function fit(durations: number[], length: number) {
  const targets = cuts(durations).map(time => time * 20)
  let best = Infinity
  let result = durations
  for (let a = 2; a <= 10; a++) {
    for (let b = 2; b <= 10; b++) {
      for (let c = 2; c <= 10; c++) {
        const d = 20 - a - b - c
        if (d < 2 || d > 10) continue
        const trial = [a, b, c, d]
        // Compare cut positions on a common integer scale to keep ties stable.
        const error = cuts(trial).reduce((sum, t, i) => sum + (t * length - targets[i]) ** 2, 0)
        if (error < best) {
          best = error
          result = trial
        }
      }
    }
  }
  return result
}

function strip(seconds: number[]) {
  return (
    <div style={{ display: 'flex', textAlign: 'center', fontWeight: 700 }}>
      {seconds.map((duration, i) =>
        <span key={i} style={{ flex: duration, borderBlock: '2px solid', borderInlineStart: '1px solid',
          borderInlineEnd: i === 3 ? '1px solid' : undefined }}>{duration}</span>
      )}
    </div>
  )
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const length = total(state)
  const now = state.order.map(id => state.secs[id])
  const next = open ? fit(now, length) : now
  const markers = cuts(next)

  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Κράτα τον ρυθμό
      </button>
      {open && <div data-testid="answer" aria-live="polite">
        <div style={{ display: 'grid', gap: '0.5rem', fontVariantNumeric: 'tabular-nums' }}>
          <strong>Τώρα · {length} δευτ.</strong>
          <div aria-hidden="true">
            {strip(now)}
            <svg width="100%" height="20" viewBox="0 0 100 20" preserveAspectRatio="none" style={{ display: 'block' }}>
              {cuts(now).map((t, i) => <line key={i} x1={100 * t / length} x2={markers[i] * 5} y1="0" y2="20"
                stroke="currentColor" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />)}
            </svg>
            <div style={{ color: 'var(--accent)' }}>{strip(next)}</div>
          </div>
          <strong style={{ color: 'var(--accent)' }}>Πρόταση · 20 δευτ.</strong>
          {state.order.map((id, i) => {
            const change = next[i] - now[i]
            return (
              <div key={id} style={{ display: 'grid', gridTemplateColumns: '1fr auto 3em', alignItems: 'baseline' }}>
                <span>{i + 1}. {names[id]}</span>
                <span>{now[i]} → <strong>{next[i]}</strong> δευτ.</span>
                <strong style={{ textAlign: 'end', color: 'var(--accent)' }}>
                  {change > 0 ? '+' : ''}{change || '—'}
                </strong>
              </div>
            )
          })}
          <span>{length === 20 ? 'Είσαι ήδη στον στόχο.' :
            'Οι τομές μένουν όσο γίνεται πιο κοντά στις αρχικές αναλογίες.'} Η δραματική έμφαση μένει σε σένα.</span>
        </div>
      </div>}
    </div>
  )
}
