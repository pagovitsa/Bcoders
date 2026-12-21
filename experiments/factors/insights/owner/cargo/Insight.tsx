import { useState } from 'react';
import type { State } from './model';
import { count, kg, names, stock, weight } from './model';

const byWeight = kg.map((_, i) => i).sort((a, b) => kg[a] - kg[b]);

function forecast(state: State, first: number) {
  let boxes = count(state) + 1;
  let load = weight(state) + kg[first];
  const rest: string[] = [];
  for (const id of byWeight) {
    const available = stock[id] - state.qty[id] - Number(id === first);
    const add = Math.min(available, 10 - boxes, Math.floor((120 - load) / kg[id]));
    if (add > 0) {
      boxes += add;
      load += add * kg[id];
      rest.push(`${add} × ${names[id]}`);
    }
  }
  return { first, boxes, load, rest };
}

function Comparison({ state }: { state: State }) {
  const onboard = count(state);
  const used = weight(state);
  const available = byWeight.filter(i => state.qty[i] < stock[i]);
  const options = available.filter(i => onboard < 10 && used + kg[i] <= 120)
    .map(i => forecast(state, i))
    .sort((a, b) => b.boxes - a.boxes || a.load - b.load);

  return <div style={{ display: 'grid', gap: 8, fontVariantNumeric: 'tabular-nums' }}>
    <strong>Στο πλοίο {onboard}/10 κιβώτια · {used} kg</strong>
    {options.length === 0 ? (
      <span>{onboard === 10 ? 'Και οι 10 θέσεις είναι γεμάτες.' :
        `Μένουν ${120 - used} kg. Το ελαφρύτερο διαθέσιμο κιβώτιο ζυγίζει ${kg[available[0]]} kg.`}
        {' '}Αφαίρεσε ένα κιβώτιο για να δεις άλλες επιλογές.</span>
    ) : <>
      <span>Μέγιστο πλήθος ανά επόμενο κιβώτιο. Μετά μπαίνουν πρώτα τα ελαφρύτερα διαθέσιμα.</span>
      {options.map(({ first, boxes, load, rest }) => (
        <div key={first} style={{ display: 'grid', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
            <b>{names[first]}</b>
            <span><strong style={{ color: 'var(--accent)' }}>{boxes}/10</strong> · {load} kg</span>
          </div>
          <svg width="100%" height="8" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: 10 }, (_, n) => (
              <rect key={n} x={20 * n} y="1" width="18" height="6" rx="1"
                fill={n < onboard ? 'currentColor' : 'var(--accent)'}
                opacity={n < boxes ? 1 : 0.15} />
            ))}
          </svg>
          <small>{rest.length ? 'Μετά ' + rest.join(' + ') : 'Δεν χωρά άλλο κιβώτιο.'}</small>
        </div>
      ))}
    </>}
  </div>;
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false);
  return <div className="insight">
    <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(v => !v)}>
      Τι χωράει μετά;
    </button>
    {open && <div data-testid="answer" aria-live="polite"><Comparison state={state} /></div>}
  </div>;
}
