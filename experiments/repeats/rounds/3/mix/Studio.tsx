'use client'
import { initial, names, sum } from './model'
import { useDocument } from './useDocument'
import Idea from './Idea'

const instruments = [
  'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M9 22h6',
  'M9 17V6l11-3v12 M9 9l11-3 M9 17a3.5 3 0 1 1-7 0a3.5 3 0 1 1 7 0 M20 15a3.5 3 0 1 1-7 0a3.5 3 0 1 1 7 0',
  'M3 10h18v10H3z M3 10l5 10 4-10 4 10 5-10 M4 3l7 4 M20 2l-5 5',
  'M2 5h20v14H2z M7 5v14 M12 5v14 M17 5v14 M6 6v6h2V6 M16 6v6h2V6',
]

function Tape({ total }: { total: number }) {
  return <svg className="tape" viewBox="0 0 320 152" aria-hidden="true">
    <path d="M56 96 87 134H233L264 96" fill="none" stroke="#ff754d" strokeWidth="4"/>
    <path d="M122 126h76v14h-76z" fill="#80958e"/>
    <path d="M141 121h38v17h-38z" fill="#f3ead4"/>
    {[80, 240].map(x => <g key={x} transform={`translate(${x} 62) rotate(${total * 9 + x})`}>
      <circle r="59" stroke="#8ba19b" strokeWidth="2" fill="#0b1c21"/>
      <circle r="54" fill="#efe9d7"/>
      <circle r="49" fill="none" stroke="#b6ae9e"/>
      {[0, 120, 240].map(angle => <g key={angle} transform={`rotate(${angle})`}>
        <path d="M-21 -31Q0 -53 21 -31Q26 -25 10 -16Q0 -10 -10 -16Q-26 -25 -21 -31" fill="#14292e"/>
        <path d="M-16 -27Q0 -36 16 -27" fill="none" stroke="#64736c" strokeWidth="2"/>
        <circle cy="29" r="3" fill="#24393c"/>
      </g>)}
      <circle r="13" fill="#ff754d"/>
      <path d="M-5 0H5M0 0V6" stroke="#14292e" strokeWidth="4" strokeLinecap="round"/>
    </g>)}
    {[90, 230].map(x => <circle key={x} cx={x} cy="131" r="8" fill="#14292e" stroke="#efe9d7" strokeWidth="4"/>)}
  </svg>
}

export default function Studio() {
  const { state, update, ready, notice } = useDocument()
  const total = sum(state)
  const delta = total - 20
  function adjust(id: number, step: number) {
    update({ ...state, levels: state.levels.map((v, i) => i === id ? Math.max(0, Math.min(10, v + step)) : v) })
  }
  function mute(id: number) {
    update({ ...state, muted: state.muted.map((v, i) => i === id ? !v : v) })
  }
  return <main lang="el" data-ready={ready}>
    <header className="brand">
      <div><h1>Τετραφωνία</h1><p>Κονσόλα μίξης χωρίς ήχο</p></div>
      <button data-testid="reset" disabled={!ready} onClick={() => update(initial)}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 3v6h6M3 9a7 7 0 1 1 2 6"/>
        </svg>Επαναφορά
      </button>
    </header>
    {notice && <p role="status" data-testid="notice">{notice}</p>}
    <div className="deck">
      <div className="display" aria-live="polite" aria-atomic="true">
        <div>Σύνολο έντασης</div>
        <strong data-testid="sum" data-value={total}>{total}</strong> <span>Στόχος <b data-value={20}>20</b></span>
        <div className="scale" aria-hidden="true"><div style={{ width: total * 2.5 + '%' }}/></div>
        Απόκλιση <b data-value={delta}>{delta > 0 && '+'}{delta}</b>{delta === 0 && ' · Στον στόχο'}
      </div>
      <Tape total={total}/>
    </div>
    <div className="bank">
      {names.map((name, i) => {
        const level = state.levels[i]
        const silent = state.muted[i]
        return <section key={name} className="strip" data-muted={silent}>
          <h2><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={instruments[i]}/></svg>{name}</h2>
          <div className="meter" aria-hidden="true">
            {Array.from({ length: 10 }, (_, j) => <i key={j} data-lit={j < level}/>)}
          </div>
          <div className="keys">
            <button data-testid={`minus-${i}`} aria-label={`Μείωση έντασης · ${name}`} disabled={!ready || level === 0} onClick={() => adjust(i, -1)}>−</button>
            <strong data-testid={`level-${i}`} data-value={level}>{level}</strong>
            <button data-testid={`plus-${i}`} aria-label={`Αύξηση έντασης · ${name}`} disabled={!ready || level === 10} onClick={() => adjust(i, 1)}>+</button>
          </div>
          <button className="mute" data-testid={`mute-${i}`} aria-label={`Σίγαση · ${name}`} aria-pressed={silent} disabled={!ready} onClick={() => mute(i)}>
            <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
              <path d="M3 9h4l6-5v16l-6-5H3z"/><path d={silent ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8M19 5q7 7 0 14'}/>
            </svg>{silent ? 'Σε σίγαση' : 'Σίγαση'}
          </button>
        </section>
      })}
    </div>
    <Idea state={state}/>
  </main>
}
