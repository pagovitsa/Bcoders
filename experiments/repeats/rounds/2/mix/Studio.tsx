'use client'

import { initial, names, sum } from './model'
import { useDocument } from './useDocument'
import Idea from './Idea'

const instruments = [
  'M12 4a4 4 0 0 1 8 0v9a4 4 0 1 1-8 0ZM8 10v3a8 8 0 0 0 16 0v-3M16 21v7m-6 0h12',
  'M17 11c-2-2-6 0-6 3-10 0-10 8-6 12s12 4 12-6c4 0 6-5 3-7L28 5l-2-2-9 8ZM9 19l3 3m2-5 4-4',
  'M4 13c0-6 24-6 24 0v10c0 6-24 6-24 0Zm0 0c0 6 24 6 24 0M5 16l6 10 5-8 5 8 6-10M9 2l10 10M24 2l-11 9',
  'M3 6h26v19H3ZM10 7v9h3V7m6 0v9h3V7M11.5 16v9m9-9v9',
]

function Meter({ value }: { value: number }) {
  const delta = value - 20
  return <section className="master" aria-label="Συνολική ένταση">
    <svg className="dial" viewBox="0 0 300 164" aria-hidden="true">
      <path d="M32 82a136 136 0 0 1 236 0" fill="none" stroke="currentColor" />
      {Array.from({ length: 41 }, (_, i) =>
        <g key={i} transform={`rotate(${(i - 20) * 3} 150 150)`} fill={i === 20 ? 'var(--accent)' : 'currentColor'}>
          <rect x={i % 5 ? 149 : 148} y="14" width={i % 5 ? 2 : 4} height={i % 5 ? 7 : 16} />
          {i % 10 === 0 && <text x="150" y="51" textAnchor="middle">{i}</text>}
        </g>)}
      <path d="M146 151L150 9 154 151Z" fill="var(--needle)" transform={`rotate(${delta * 3} 150 150)`} />
      <circle cx="150" cy="150" r="20" fill="currentColor" />
      <circle cx="150" cy="150" r="12" fill="#435255" />
    </svg>
    <div className="readout" aria-live="polite" aria-atomic="true">
      <div>Σύνολο<strong data-testid="sum" data-value={value}>{value}</strong></div>
      <div>Απόκλιση<strong data-value={delta}>{delta > 0 && '+'}{delta}</strong></div>
    </div>
    <div className="target">Στόχος 20</div>
  </section>
}

export default function Studio() {
  const { state, update, ready, notice } = useDocument()
  const { levels, muted } = state
  return <main data-ready={ready}>
    <header className="mast">
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <path stroke="var(--needle)" strokeWidth="5" d="M4 10v16M13 1v34M22 7v22M31 13v10" />
      </svg>
      <div><h1>Τετράφωνο</h1><p>Οπτική μίξη χωρίς ήχο</p></div>
      <button data-testid="reset" disabled={!ready} onClick={() => update(initial)}>
        <span aria-hidden="true">↺</span> Επαναφορά
      </button>
    </header>
    {notice && <p role="status" data-testid="notice">{notice}</p>}
    <div className="console">
      <Meter value={sum(state)} />
      <div className="bank">
        {names.map((name, i) => {
          const level = levels[i]
          const adjust = (by: number) => update({ ...state, levels: levels.map((n, j) => i === j ? n + by : n) })
          return <section className="track" key={name} aria-label={name}>
            <svg viewBox="-1 -2 34 34" aria-hidden="true"><path d={instruments[i]} /></svg>
            <h2>{name}</h2>
            <button data-testid={`plus-${i}`} aria-label={`Αύξηση έντασης · ${name}`}
              disabled={!ready || level >= 10} onClick={() => adjust(1)}>+</button>
            <div className="display">
              <strong data-testid={`level-${i}`} data-value={level}>{level}</strong>
              <div className="leds" aria-hidden="true">
                {Array.from({ length: 10 }, (_, j) => <i key={j} className={!muted[i] && level + j >= 10 ? 'lit' : ''} />)}
              </div>
            </div>
            <button data-testid={`minus-${i}`} aria-label={`Μείωση έντασης · ${name}`}
              disabled={!ready || level <= 0} onClick={() => adjust(-1)}>−</button>
            <button className="mute" data-testid={`mute-${i}`} aria-pressed={muted[i]} aria-label={`Σίγαση · ${name}`}
              disabled={!ready} onClick={() => update({ ...state, muted: muted.map((m, j) => i === j ? !m : m) })}>
              Σίγαση
            </button>
          </section>
        })}
      </div>
    </div>
    <Idea state={state} />
  </main>
}
