import { useState } from 'react';
import { count, kg, names, stock, weight } from './model';
import type { State } from './model';

const lightestFirst = kg.map((_, i) => i).sort((a, b) => kg[a] - kg[b]);

function Ship({ loaded, limit }: { loaded: number; limit: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 154 34" fill="currentColor"
      style={{ display: 'block', width: '100%', maxWidth: '16rem' }}>
      <path d="M3 19h133l6-3h10l-10 12H10zM7 17V8H5V6h6V2h2v4h10v2h-2v9zM10 9v3h3V9zm5 0v3h3V9z"
        fillRule="evenodd" />
      <path d="M2 31h120m5 0h17" stroke="currentColor" opacity=".45" />
      {Array.from({ length: limit }, (_, i) => (
        <g key={i} transform={`translate(${24 + 11 * i} 7)`}>
          {i === loaded ? (
            <path fill="var(--accent)" fillRule="evenodd"
              d="M0 0h10v10H0zM4 1.5v2.5H1.5v2H4v2.5h2V6h2.5V4H6V1.5z" />
          ) : (
            <rect x=".5" y=".5" width="9" height="9" rx="1" stroke="currentColor"
              fill={i < loaded ? 'currentColor' : 'none'} opacity={i < loaded ? .55 : .85} />
          )}
        </g>
      ))}
    </svg>
  );
}

export default function Insight({ state }: { state: State }) {
  const [open, setOpen] = useState(false);
  const loaded = count(state);
  const free = 120 - weight(state);

  function preview(next: number) {
    const reasons = [];
    if (loaded === 10) reasons.push('Καμία θέση');
    if (state.qty[next] === stock[next]) reasons.push('Τέλος αποθέματος');
    if (kg[next] > free) reasons.push(`Υπέρβαση ${kg[next] - free} kg`);
    if (reasons.length) return { limit: loaded, reason: reasons.join(' · ') };

    let remaining = free - kg[next];
    let limit = loaded + 1;
    for (const i of lightestFirst) {
      const available = stock[i] - state.qty[i] - (i === next ? 1 : 0);
      const take = Math.min(available, 10 - limit, Math.floor(remaining / kg[i]));
      limit += take;
      remaining -= take * kg[i];
    }
    return { limit, reason: '' };
  }

  return (
    <div className="insight">
      <button type="button" data-testid="insight" aria-expanded={open} onClick={() => setOpen(!open)}>
        Πρόβα φόρτωσης
      </button>
      {open && (
        <div data-testid="answer" aria-live="polite" style={{ fontVariantNumeric: 'tabular-nums' }}>
          <strong>Τώρα {loaded}/10 κιβώτια · υπόλοιπο {free} kg</strong>
          <p>Μετά το επόμενο κιβώτιο (+), γέμισε τα περιγράμματα με τα ελαφρύτερα διαθέσιμα για μέγιστο πλήθος.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 12rem), 1fr))', gap: '0.75rem 1rem' }}>
            {names.map((name, i) => {
              const { limit, reason } = preview(i);
              return (
                <div key={name}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', maxWidth: '16rem' }}>
                    <span>{name}</span>
                    {!reason && <strong style={{ color: 'var(--accent)' }}>έως {limit}/10</strong>}
                  </div>
                  <Ship loaded={loaded} limit={limit} />
                  {reason && <span>{reason}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
