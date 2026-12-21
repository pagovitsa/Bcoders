import { useState } from 'react';
import Art from './Art';
import { names, total } from './model';
import type { State } from './model';

function cuts([a, b, c]: number[]) {
  return [a, a + b, a + b + c];
}

function retime(currentCuts: number[], duration: number) {
  let best: number[] = [];
  let distance = Infinity;
  for (let a = 2; a <= 10; a++) {
    for (let b = 2; b <= 10; b++) {
      for (let c = 2; c <= 10; c++) {
        const d = 20 - a - b - c;
        if (d < 2 || d > 10) continue;
        // Compare the three relative cuts with a common denominator of 20 × duration.
        const shift = cuts([a, b, c]).reduce((sum, t, i) =>
          sum + Math.abs(t * duration - currentCuts[i] * 20), 0);
        if (shift < distance) {
          distance = shift;
          best = [a, b, c, d];
        }
      }
    }
  }
  return best;
}

function Strip({ order, seconds }: { order: number[]; seconds: number[] }) {
  const columns = seconds.map(t => `minmax(0, ${t}fr)`).join(' ');
  return (
    <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: columns }}>
      {order.map((id, i) => (
        <div key={id} style={{ borderInlineStart: i ? '1px solid var(--accent)' : undefined }}>
          <svg width="100%" viewBox="0 0 160 90" style={{ display: 'block', height: 'clamp(3rem, 9vw, 5rem)' }}>
            <Art id={id} />
          </svg>
        </div>
      ))}
    </div>
  );
}

function Comparison({ state }: { state: State }) {
  const { order, secs } = state;
  const duration = total(state);
  const current = order.map(id => secs[id]);
  const before = cuts(current);
  const proposed = retime(before, duration);
  const after = cuts(proposed);
  return (
    <div data-testid="answer" aria-live="polite" style={{ fontVariantNumeric: 'tabular-nums' }}>
      <strong>Τώρα · {duration} δευτ.</strong>
      <Strip order={order} seconds={current} />
      <svg aria-hidden="true" width="100%" height="24" style={{ display: 'block' }}>
        {before.map((t, i) => (
          <line key={i} x1={`${100 * t / duration}%`} y1="0" x2={`${5 * after[i]}%`} y2="100%"
            stroke="var(--accent)" strokeWidth="1.5" />
        ))}
      </svg>
      <Strip order={order} seconds={proposed} />
      <strong style={{ color: 'var(--accent)' }}>Πρόταση · 20 δευτ.</strong>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', marginTop: '0.75rem' }}>
        {order.map((id, i) => (
          <div key={id}>
            {names[id]}<br />
            {current[i]}″ → <strong style={{ color: 'var(--accent)' }}>{proposed[i]}″</strong>
          </div>
        ))}
      </div>
      <p>{duration === 20 ? 'Τα κοψίματα μένουν στη θέση τους.' : 'Οι γραμμές δείχνουν την ελάχιστη συνολική μετατόπιση των κοψιμάτων.'} Τη δραματική ένταση την κρίνεις εσύ.</p>
    </div>
  );
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Κράτα τον ρυθμό
      </button>
      {open && <Comparison state={state} />}
    </div>
  );
}
