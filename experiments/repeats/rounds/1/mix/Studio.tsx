'use client'

import { initial, names, sum } from './model'
import { useDocument } from './useDocument'
import Idea from './Idea'

function Tape({ total }: { total: number }) {
  return <svg className="tape" viewBox="0 0 280 128" aria-hidden="true">
    <path d="M25 51Q25 72 45 93L65 114H215L235 93Q255 72 255 51" fill="none" stroke="#e4955f" strokeWidth="3" />
    <rect x="107" y="98" width="66" height="15" rx="4" fill="#9ea99d" />
    <path d="M116 107h48M133 26h14M133 33h14M133 40h14" stroke="#475f57" strokeWidth="3" />
    {[68,212].map((x,i) => <g key={x}>
      <circle cx={x} cy="105" r="10" fill="#bbc2b3" />
      <circle cx={x} cy="105" r="5" fill="#132420" />
      <g transform={`translate(${x} 51) rotate(${total*9+i*65})`}>
        <circle r="49" fill="#101d19" stroke="#687b70" />
        <circle r="46" fill={i ? '#ff8049' : '#f7eed7'} />
        <circle r="42" stroke="#162b25" strokeOpacity=".25" fill="none" />
        {[0,120,240].map(angle => <g key={angle} transform={`rotate(${angle})`}>
          <path d="M-17-31Q0-40 17-31Q22-27 16-21L6-14Q0-11-6-14L-16-21Q-22-27-17-31" fill="#192d28" />
          <path d="M-12-24Q0-30 12-24" stroke="#996449" strokeWidth="2" fill="none" />
          <circle cy="21" r="2" fill="#233630" />
        </g>)}
        <circle r="9" fill="#192d28" /><circle r="4" fill="#ebdcbf" />
      </g>
    </g>)}
  </svg>
}

function Dial({ level }: { level: number }) {
  return <div className="dial">
    <svg viewBox="0 0 120 102" aria-hidden="true">
      {Array.from({ length: 10 }, (_, j) =>
        <rect key={j} x="51" y="5" width="18" height="9" rx="2"
          fill={j < level ? 'currentColor' : '#d7d4c7'} transform={`rotate(${(j-4.5)*26} 60 60)`} />)}
      <circle cx="60" cy="62" r="39" fill="#c4bfae" />
      <circle cx="60" cy="59" r="38" fill="#fffcf2" stroke="#a9a798" />
      <path d="M60 25v6" stroke="currentColor" strokeWidth="4" strokeLinecap="round" transform={`rotate(${level*26-130} 60 60)`} />
    </svg>
    <span aria-hidden="true">0</span><span aria-hidden="true">10</span>
  </div>
}

export default function Studio() {
  const { state, update, ready, notice } = useDocument()
  const total = sum(state)
  const delta = total - 20
  function adjust(index: number, step: number) {
    const levels = state.levels.map((v,i) => i === index ? Math.min(10, Math.max(0, v + step)) : v)
    update({ ...state, levels })
  }
  return <main data-ready={ready}>
    <header className="brand">
      <div><h1>Μπομπίνα</h1><p>Κονσόλα μίξης χωρίς ήχο</p></div>
      <button data-testid="reset" disabled={!ready} onClick={() => update(initial)}>
        <span aria-hidden="true">↺ </span>Επαναφορά
      </button>
    </header>
    {notice && <p role="status" data-testid="notice">{notice}</p>}
    <div className="console">
      <section className="deck" aria-label="Ένταση ενεργών καναλιών">
        <Tape total={total} />
        <div className="readout" aria-live="polite" aria-atomic="true">
          <div>Σύνολο<strong data-testid="sum" data-value={total}>{total}</strong></div>
          <div>Στόχος<strong>20</strong></div>
          <div>Απόκλιση<strong>{delta > 0 ? '+' : ''}{delta}</strong></div>
          <div className="scale" aria-hidden="true">
            {Array.from({ length: 40 }, (_, i) => <i key={i} className={total > i ? 'lit' : ''} />)}
          </div>
        </div>
      </section>
      <div className="channels">
        {names.map((name,i) => {
          const level = state.levels[i]
          const muted = state.muted[i]
          return <section className="strip" key={name} data-muted={muted} aria-label={name}>
            <h2>{name}</h2>
            <div className="level">
              <Dial level={level} />
              <b data-testid={`level-${i}`} data-value={level}>{level}</b>
            </div>
            <div className="steps">
              <button data-testid={`minus-${i}`} aria-label={`Μείωση · ${name}`} disabled={!ready || level === 0} onClick={() => adjust(i,-1)}>−</button>
              <button data-testid={`plus-${i}`} aria-label={`Αύξηση · ${name}`} disabled={!ready || level === 10} onClick={() => adjust(i,1)}>+</button>
            </div>
            <button className="mute" data-testid={`mute-${i}`} aria-label={`Σίγαση · ${name}`} aria-pressed={muted} disabled={!ready}
              onClick={() => update({ ...state, muted: state.muted.map((v,j) => i === j ? !v : v) })}>
              {muted ? 'Σε σίγαση' : 'Σίγαση'}
            </button>
          </section>
        })}
      </div>
    </div>
    <Idea state={state} />
  </main>
}
