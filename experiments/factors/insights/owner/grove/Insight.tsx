import { useState } from 'react';
import type { State } from './model';
import { days, names, visible } from './model';

const month = Array.from({ length: 28 }, (_, i) => i + 1);
const watering = (picks: number[]) => month.filter(day => picks.some(id => day % days[id] === 0));

function Calendar({ state }: { state: State }) {
  const { picks } = state;
  const visits = watering(picks);
  const full = picks.length === 3;
  const candidates = visible(state).filter(id => !picks.includes(id));

  function change(incoming: number, outgoing?: number) {
    const kept = picks.filter(id => id !== outgoing);
    const delta = watering([...kept, incoming]).length - visits.length;
    return delta > 0 ? '+' + delta : String(delta);
  }

  return <div style={{ display: 'grid', gap: 8, fontVariantNumeric: 'tabular-nums' }}>
    <strong>{visits.length}/28 μέρες με πότισμα · {picks.length}/3 φυτά</strong>
    <small>Υποθέτουμε ότι όλα ποτίστηκαν σήμερα. Η πρώτη μέρα είναι αύριο.</small>
    <div role="img" aria-label={visits.length ? 'Μέρες ποτίσματος ' + visits.join(', ') : 'Καμία μέρα ποτίσματος'}
      style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 2,
        textAlign: 'center', fontSize: '0.8125rem', lineHeight: 1.8 }}>
      {month.map(day => {
        const wet = visits.includes(day);
        return <span key={day} style={wet ? { fontWeight: 700, color: 'var(--accent)' } : undefined}>
          {wet && <svg width="9" height="12" viewBox="0 0 12 16" aria-hidden="true" style={{ marginRight: 2 }}>
            <path fill="currentColor" d="M6 0C5 3 0 7 0 10a6 6 0 0 0 12 0C12 7 7 3 6 0Z" />
          </svg>}
          {day}
        </span>;
      })}
    </div>
    {candidates.length === 0 ? <span>Άλλαξε φίλτρα για να δεις άλλα φυτά.</span> : <>
      {full && <span>Μεταβολή ημερών ανά αντικατάσταση</span>}
      <table style={{ width: '100%', tableLayout: 'fixed', borderSpacing: '0 4px', textAlign: 'center',
        overflowWrap: 'anywhere', fontSize: '0.8125rem' }}>
        <thead>
          {full ? <>
            <tr>
              <th rowSpan={2} scope="col" style={{ textAlign: 'left', verticalAlign: 'bottom' }}>Μπαίνει</th>
              <th colSpan={3} scope="colgroup" style={{ color: 'var(--accent)' }}>Βγαίνει</th>
            </tr>
            <tr>{picks.map(id => <th key={id} scope="col">{names[id]}</th>)}</tr>
          </> : <tr>
            <th scope="col" style={{ textAlign: 'left' }}>Προσθήκη</th>
            <th scope="col">Επιπλέον μέρες</th>
          </tr>}
        </thead>
        <tbody>
          {candidates.map(id => (
            <tr key={id}>
              <th scope="row" style={{ fontWeight: 400, textAlign: 'left' }}>{names[id]}</th>
              {full ? picks.map(out => <td key={out}><b>{change(id, out)}</b></td>) :
                <td><b>{change(id)}</b></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </>}
  </div>;
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false);
  return <div className="insight">
    <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(v => !v)}>
      Μέρες με ποτιστήρι
    </button>
    {open && <div data-testid="answer" aria-live="polite"><Calendar state={state} /></div>}
  </div>;
}
