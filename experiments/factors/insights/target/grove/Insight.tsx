import { useState } from 'react'
import type { State } from './model'
import { days, names, visible } from './model'

const calendar = Array.from({ length: 42 }, (_, i) => i + 1)

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const { picks } = state
  const full = picks.length === 3
  const results = visible(state)
  const plants = full ? picks : results.filter(id => !picks.includes(id))
  const watering = calendar.filter(day => picks.some(id => day % days[id] === 0))

  function extraDays(id: number) {
    return calendar.filter(day => day % days[id] === 0 &&
      !picks.some(other => other !== id && day % days[other] === 0)
    ).length
  }

  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Πόσες μέρες θα ποτίζω;
      </button>
      {open && <div data-testid="answer" aria-live="polite" style={{ fontVariantNumeric: 'tabular-nums' }}>
        <strong>Πότισμα σε <span style={{ color: 'var(--accent)' }}>{watering.length} από 42</span> μέρες</strong>
        <div>Αγαπημένα {picks.length}/3 · {results.length} στο φίλτρο</div>
        <div role="img" aria-label={watering.length ? `Πότισμα τις ημέρες ${watering.join(', ')}` : 'Καμία μέρα ποτίσματος'}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', justifyItems: 'center',
            rowGap: '.125rem', marginBlock: '.75rem', maxWidth: '20rem', fontSize: '.875rem' }}>
          {calendar.map(day => {
            const active = watering.includes(day)
            return (
              <span key={day} style={{
                display: 'grid', placeItems: 'center', width: '1.8em', height: '1.8em',
                boxSizing: 'border-box', borderRadius: '50%', border: active ? '1.5px solid' : 'none',
                color: active ? 'var(--accent)' : 'inherit', fontWeight: active ? 700 : 400
              }}>{day}</span>
            )
          })}
        </div>
        {plants.length ? <>
          <strong>{full ? 'Μέρες που ποτίζεις μόνο αυτό το φυτό' : 'Επιπλέον μέρες ανά νέο φυτό'}</strong>
          <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(7rem, 100%), 1fr))',
            gap: '.5rem 1rem', marginBlock: '.5rem' }}>
            {plants.map(id => (
              <div key={id} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <dt>{names[id]}</dt>
                <dd style={{ margin: 0, fontWeight: 700, color: 'var(--accent)' }}>{full ? '' : '+'}{extraDays(id)}</dd>
              </div>
            ))}
          </dl>
        </> : <p>Άλλαξε φίλτρα για να συγκρίνεις άλλα φυτά.</p>}
        <p>Οι κύκλοι δείχνουν πότε ποτίζεις, αν ποτίσεις όλα τα φυτά σήμερα και κρατήσεις σταθερά διαστήματα.</p>
      </div>}
    </div>
  )
}
