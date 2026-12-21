import { useState } from 'react'
import type { State } from './model'
import { days, names, visible } from './model'

const dates = Array.from({ length: 42 }, (_, i) => i + 1)

function Calendar({ state }: { state: State }) {
  const { picks } = state
  const matches = visible(state)
  const full = picks.length === 3
  const plants = full ? picks : matches.filter(id => !picks.includes(id))
  const schedule = dates.map(day => ({
    day, due: picks.filter(id => day % days[id] === 0)
  }))
  const visits = schedule.filter(({ due }) => due.length > 0).map(({ day }) => day)
  const hidden = picks.filter(id => !matches.includes(id)).length
  const impact = plants.map(id => ({
    id,
    count: schedule.filter(({ day, due }) => full
      ? due.length === 1 && due[0] === id
      : due.length === 0 && day % days[id] === 0
    ).length
  })).sort((a, b) => a.count - b.count)

  return (
    <div style={{ display: 'grid', gap: '0.5rem', fontVariantNumeric: 'tabular-nums' }}>
      <strong>Πότισμα σε {visits.length} από τις 42 ημέρες</strong>
      <small>Αγαπημένα {picks.length}/3 · Εκτός φίλτρων {hidden}</small>
      <div role="img" aria-label={visits.length ? `Ημέρες ποτίσματος ${visits.join(', ')}` : 'Κενό ημερολόγιο'}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.25rem', maxWidth: '24rem' }}>
        {schedule.map(({ day, due }) => (
          <span key={day} title={due.map(id => names[id]).join(' · ')}
            style={{
              textAlign: 'center', fontSize: '0.85em', lineHeight: 1.5,
              fontWeight: due.length ? 'bold' : 'normal',
              color: due.length ? 'var(--accent)' : 'inherit',
              borderBottom: due.length ? '2px solid currentColor' : 'none'
            }}>
            {day}
          </span>
        ))}
      </div>
      <small>Οι υπογραμμίσεις δείχνουν πότε ποτίζεις, με κοινό πότισμα σήμερα και σταθερά διαστήματα.</small>
      {impact.length ? <>
        <strong>{full ? 'Ημέρες μόνο για αυτό το φυτό' : 'Επιπλέον ημέρες ανά φυτό'}</strong>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 7rem), 1fr))', gap: '0.4rem 1rem' }}>
          {impact.map(({ id, count }) => (
            <span key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.25rem', fontSize: '0.9em' }}>
              {names[id]}
              <strong style={{ color: 'var(--accent)' }}>{full ? '' : '+'}{count}</strong>
            </span>
          ))}
        </div>
      </> : <strong>Κανένα νέο φυτό με αυτά τα φίλτρα.</strong>}
    </div>
  )
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Πόσες μέρες θα ποτίζω;
      </button>
      {open && <div data-testid="answer" role="status"><Calendar state={state} /></div>}
    </div>
  )
}
