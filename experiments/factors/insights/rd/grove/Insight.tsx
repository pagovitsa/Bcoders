import { useState } from 'react'
import type { State } from './model'
import { days, names, visible } from './model'

const horizon = Array.from({ length: 42 }, (_, i) => i + 1)

function schedule(ids: number[]) {
  return horizon.filter(day => ids.some(id => day % days[id] === 0))
}

function duration(count: number) {
  return count === 1 ? '1 ημέρα' : `${count} ημέρες`
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const { picks } = state
  const current = schedule(picks)
  const shown = visible(state)
  const candidates = shown.filter(id => !picks.includes(id))
  const hidden = picks.filter(id => !shown.includes(id)).length
  const full = picks.length === 3

  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Πότε ποτίζω μαζί;
      </button>
      {open && <div data-testid="answer" aria-live="polite">
        <div style={{ display: 'grid', gap: '0.75rem', fontVariantNumeric: 'tabular-nums' }}>
          <div>
            <strong>Ημέρες ποτίσματος · {current.length}/42</strong>
            <div>Επιλεγμένα {picks.length}/3 · Υποψήφια {candidates.length}</div>
          </div>
          <span>Κοινό πότισμα σήμερα και σταθερά διαστήματα για 6 εβδομάδες.
            {hidden > 0 && ` Υπολογίζονται και τα κρυμμένα φυτά (${hidden}).`}</span>
          {candidates.length === 0 ? (
            <strong>Άλλαξε φίλτρα για να δεις κι άλλα φυτά.</strong>
          ) : full ? <>
            <strong>Αντικαταστάσεις · Νέο σύνολο και διαφορά</strong>
            {candidates.map(id =>
              <div key={id}>
                <strong>{names[id]}</strong>
                {picks.map(out => {
                  const count = schedule(picks.map(i => i === out ? id : i)).length
                  const change = count - current.length
                  return (
                    <div key={out} style={{ display: 'grid', gridTemplateColumns: '1fr auto 3em', alignItems: 'baseline' }}>
                      <span>αντί για «{names[out]}»</span>
                      <span>{duration(count)}</span>
                      <strong style={{ color: 'var(--accent)', textAlign: 'end' }}>
                        {change > 0 ? '+' : ''}{change}
                      </strong>
                    </div>
                  )
                })}
              </div>
            )}
          </> : <>
            <strong>Νέες ημέρες ποτίσματος · 1–42</strong>
            {candidates.map(id => {
              const added = schedule([id]).filter(day => !current.includes(day))
              return (
                <div key={id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                    <strong>{names[id]}</strong>
                    <strong style={{ color: 'var(--accent)' }}>+{duration(added.length)}</strong>
                  </div>
                  {added.length ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {added.map(day => <span key={day} style={{ borderBottom: '2px solid var(--accent)' }}>{day}</span>)}
                    </div>
                  ) : <span>Όλα τα ποτίσματα συμπίπτουν.</span>}
                </div>
              )
            })}
          </>}
        </div>
      </div>}
    </div>
  )
}
