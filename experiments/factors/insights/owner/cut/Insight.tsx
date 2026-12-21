import { useState } from 'react';
import type { State } from './model';
import { names, total } from './model';

function variation({ order, secs }: State) {
  let sum = 0;
  for (let i = 1; i < order.length; i++) {
    sum += Math.abs(secs[order[i]] - secs[order[i - 1]]);
  }
  return sum;
}

function suggest(state: State) {
  const step = Math.sign(20 - total(state));
  if (!step) return;
  let best: { id: number; edit: State; score: number } | undefined;
  for (const id of state.order) {
    const duration = state.secs[id] + step;
    if (duration < 2 || duration > 10) continue;
    const edit = { order: state.order, secs: [...state.secs] };
    edit.secs[id] = duration;
    const score = variation(edit);
    if (!best || score < best.score) best = { id, edit, score };
  }
  return best;
}

function Strip({ state, focus, title }: { state: State; focus?: number; title: string }) {
  return <div style={{ display: 'grid', gap: 4 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
      <b>{title} · {total(state)}″</b>
      <span>Διαφορές {variation(state)}″</span>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
      {state.order.map(id => (
        <div key={id} style={{ textAlign: 'center', overflowWrap: 'anywhere',
          color: id === focus ? 'var(--accent)' : 'inherit', fontWeight: id === focus ? 700 : 400 }}>
          <span style={{ fontSize: '0.8125rem' }}>{names[id]}</span>
          <svg width="100%" height="16" viewBox="0 0 50 16" preserveAspectRatio="none"
            style={{ display: 'block' }} aria-hidden="true">
            {Array.from({ length: 10 }, (_, n) => (
              <rect key={n} x={n * 5 + 1} width="3" rx="1" fill="currentColor"
                y={n < state.secs[id] ? 1 : 6} height={n < state.secs[id] ? 14 : 4} />
            ))}
          </svg>
          {state.secs[id]}″
        </div>
      ))}
    </div>
  </div>;
}

function Pulse({ state }: { state: State }) {
  const next = suggest(state);
  return <div style={{ display: 'grid', gap: 12, fontVariantNumeric: 'tabular-nums' }}>
    <strong style={{ color: 'var(--accent)' }}>
      {next ? `${names[next.id]} ${state.secs[next.id]}″ → ${next.edit.secs[next.id]}″` : 'Ακριβώς στον στόχο των 20″'}
    </strong>
    <Strip state={state} title="Τώρα" focus={next?.id} />
    {next && <Strip state={next.edit} title="Μετά" focus={next.id} />}
    <small>Αθροίζουμε τις απόλυτες διαφορές διάρκειας μεταξύ γειτονικών σκηνών.
      {next && ' Με βήμα 1″ προς τα 20″, αυτή η αλλαγή δίνει το μικρότερο άθροισμα. Η ομαλότητα μπορεί να μειώσει την ένταση.'}
    </small>
  </div>;
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false);
  return <div className="insight">
    <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(v => !v)}>
      Παλμός
    </button>
    {open && <div data-testid="answer" aria-live="polite"><Pulse state={state} /></div>}
  </div>;
}
