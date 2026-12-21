'use client'

import { initial, names, sizes, sum, topics } from './model'
import { useDocument } from './useDocument'
import Idea from './Idea'

function Engraving({ story }: { story: number }) {
  const night = story === 3
  return <svg className="print" aria-hidden="true" viewBox="0 0 480 176" fill="var(--ink)">
    <path fill={night ? '#275467' : '#f5d399'} d="M0 0h480v176H0z"/>
    <circle cx="356" cy="68" r="52" fill={night ? '#ffeac2' : '#e9562e'}/>
    <path fill="#8bb4ac" d="M0 84L85 48l84 39 79-31 93 41 83-21 56 10v90H0z"/>
    <path fill="#357978" d="M0 101h480v75H0z"/>
    <g fill="#fbe8c5">
      {[0,1,2,3,4,5].map(i => <path key={i} transform={`translate(${i % 2 * 26} ${i * 12})`}
        d="M21 109h49l-42 2zm76 0h84l-56 2zm183 0h138l-57 3zm151 0h30l-12 2z"/>)}
    </g>
    <path d="M248 22q10-2 14 5q2-9 16-10q-11 5-15 16q-5-7-15-11m39 14q7 0 9 4q2-6 10-6l-10 10z"/>
    {story === 0 && <>
      <path d="M0 83h325v93h-28v-40a27 27 0 0 0-54 0v40h-21v-40a27 27 0 0 0-54 0v40h-21v-40a27 27 0 0 0-54 0v40H72v-40a27 27 0 0 0-54 0v40H0z"/>
      <path d="M0 44h203q16 0 37 32H0zM380 117l6-55h14l6 55 35 9H351zM381 57l12-12 12 12z"/>
      <path fill="#fff3cd" d="M0 69h233l4 4H0zM386 58h14v5h-14zM196 49h10l13 13h-23z"/>
      {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i*19} y="50" width="13" height="12" fill="#fff3cd"/>)}
    </>}
    {story === 1 && <>
      <path d="M0 0h480v176H0zm52 132h95V80a47.5 47.5 0 0 0-95 0zm140 0h96V80a48 48 0 0 0-96 0zm141 0h95V80a47.5 47.5 0 0 0-95 0z" fillRule="evenodd"/>
      <path fill="#d95230" d="M0 0h122Q95 74 31 92l36 84H0zM480 0H358q27 74 91 92l-36 84h67z"/>
      <path stroke="#fbe8c5" d="M120 144h240m-265 12h290m-315 12h340"/>
    </>}
    {story === 2 && [0,1,2,3,4,5].map(i => <g key={i} transform={`translate(${i*82} ${93+i%3*19})`}>
      <path d="M0 0h76v90H0zm33 0Q-3-7 6-54Q40-45 33 0Q29-42 62-70Q80-22 33 0"/>
      <path fill="#fbe8c5" d="M9 10h13v23H9zm24 0h13v23H33zm24 0h13v23H57z"/>
    </g>)}
    {night && <>
      <path d="M70 95L300 9 128 95h170v30h-12v47h-9l-5-47H122l-6 47h-9v-47H70zM77 106h75V48h3v58z"/>
      <path stroke="#fff4dd" strokeWidth="5" d="M71 105h68"/>
      <path d="M350 81v-40l31-8v39a9 6 0 1 1-4-4V44l-23 6v31a9 6 0 1 1-4 0"/>
    </>}
    {story === 4 && <>
      <path d="M111 132h235l-38 25H146zm125-11V9l-88 112z"/>
      <path fill="#fff4dd" d="M243 121V19l79 102z"/>
    </>}
  </svg>
}

export default function Studio() {
  const { state, update, ready, notice } = useDocument()
  const { ids } = state
  const used = sum(state)
  const without = (id: number) => ids.filter(i => i !== id)
  return <main data-ready={ready} lang="el">
    <header className="mast">
      <h1>Έκδοση</h1>
      <button data-testid="reset" disabled={!ready} onClick={() => update(initial)}>↺ Επαναφορά</button>
    </header>
    {notice && <p role="status" data-testid="notice">{notice}</p>}
    <div className="desk">
      <section className="catalog">
        <h2>Ιστορίες <small>{ids.length} / 3</small></h2>
        <div className="usage" aria-live="polite">
          <strong data-testid="sum" data-value={used}>{used}</strong> / 11 μονάδες χώρου
          <div className="rule" aria-hidden="true">
            {Array.from({ length: 11 }, (_, i) => <i key={i} className={i < used ? 'filled' : ''}/>)}
          </div>
        </div>
        {names.map((name, i) => {
          const chosen = ids.includes(i)
          const over = used + sizes[i] - 11
          const reason = chosen ? '' : ids.length === 3 ? 'Όριο 3 ιστοριών'
            : over > 0 ? (over === 1 ? 'Λείπει 1 μονάδα' : `Λείπουν ${over} μονάδες`) : ''
          return <button key={i} data-testid={`toggle-${i}`} className="pick" aria-pressed={chosen}
            disabled={!ready || !!reason} onClick={() => update({ ids: chosen ? without(i) : [...ids, i] })}>
            <b aria-hidden="true">{chosen ? '✓' : '+'}</b>
            <span>{name}<small>{topics[i]} · {sizes[i]} μονάδες {reason && <em>· {reason}</em>}</small></span>
          </button>
        })}
        <Idea state={state}/>
      </section>
      <section className="paper" aria-label="Προεπισκόπηση πρωτοσέλιδου">
        <h2>Ο Φάρος</h2>
        {!ids.length && <p>Διάλεξε μια ιστορία για το πρώτο θέμα.</p>}
        {ids.map((i, index) => <article key={i} data-story={i}>
          {index === 0 && <Engraving story={i}/>}
          <div className="byline">
            <strong>{topics[i]}</strong>
            <button data-testid={`lead-${i}`} disabled={!ready || index === 0}
              aria-label={`${index ? 'Κάνε πρώτο θέμα' : 'Πρώτο θέμα'} · ${names[i]}`}
              onClick={() => update({ ids: [i, ...without(i)] })}>
              {index ? '↑ Κάνε πρώτο' : 'Πρώτο θέμα'}
            </button>
          </div>
          <h3>{names[i]}</h3>
        </article>)}
      </section>
    </div>
  </main>
}
