'use client'

import { initial, names, sizes, sum, topics } from './model'
import { useDocument } from './useDocument'
import Idea from './Idea'

function Print({ id }: { id: number }) {
  const night = id === 3
  return (
    <svg className="print" viewBox="0 0 480 154" fill="currentColor" aria-hidden="true">
      <defs>
        <pattern id="grain" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 1H4" stroke="var(--sheet)" strokeWidth="1.5" />
        </pattern>
        <g id="tree"><path d="M0 0Q-16-30 0-90Q16-30 0 0" /><path d="M0 0V-55" stroke="var(--sheet)" /></g>
      </defs>
      <path d="M0 0H480V154H0Z" fill={night ? '#284450' : '#c1d9d4'} />
      <circle cx="345" cy="68" r="52" fill={night ? 'var(--sheet)' : '#eb5632'} />
      <path d="M0 106L70 50L124 87L169 66L257 103L306 96L409 60L480 86V154H0Z" fill="#527774" />
      <path d="M0 104H480V154H0Z" /><path d="M0 104H480V154H0Z" fill="url(#grain)" />
      <path d="M42 33q12-3 17 4q6-10 18-9M86 46q9-2 12 4q6-8 14-7M393 25q8-1 13 4q5-7 12-6" fill="none" stroke="currentColor" strokeWidth="2" />
      {id === 0 && <g>
        <path d="M0 13L238 74Q249 77 251 91L254 116L0 138ZM0 143L296 119L135 154H0" />
        <path d="M0 30L187 70V94L0 90ZM202 73L239 81L244 95H202Z" fill="var(--sheet)" />
        <path d="M0 109L248 104" stroke="#eb5632" strokeWidth="6" />
        <path d="M34 30V93M83 47V94M125 54V94M160 61V94M221 75V98" stroke="currentColor" strokeWidth="7" />
        <path d="M289 108H411L395 122H306ZM302 105L362 102L350 56L327 92H302ZM365 102V39L398 99ZM425 107L430 55H442L447 107ZM425 53L436 42L447 53Z" />
        <path d="M432 64H441" stroke="var(--sheet)" strokeWidth="6" />
      </g>}
      {id === 1 && <g>
        <path d="M0 0H480V154H410Q394 116 425 73Q334 69 294 21Q239 75 186 21Q146 69 55 73Q88 116 70 154H0Z" fill="#973525" />
        <path d="M0 154L100 109H380L480 154M194 120H286L270 90H210ZM240 99V58" stroke="currentColor" strokeWidth="5" />
        <circle cx="240" cy="54" r="9" />
      </g>}
      {id === 2 && <g>
        <path d="M0 65H97V99H226V128H265V83H383V108H409V57H480V154H0Z" />
        {[22,49,81,141,174,197,288,319,333,444].map(x => <use key={x} href="#tree" x={x} y={x < 100 || x > 400 ? 78 : 110} />)}
        <path d="M0 80H97M97 110H226M265 95H383M409 69H480" stroke="var(--sheet)" strokeWidth="3" />
      </g>}
      {night && <g>
        <path d="M0 138H480V154H0ZM106 72H318Q334 101 300 102H106ZM120 67L317 12L301 26Z" />
        <path d="M134 98V141M299 98V141M272 25V79" stroke="currentColor" strokeWidth="7" />
        <path d="M111 84H219" stroke="var(--sheet)" strokeWidth="12" strokeDasharray="7 2" />
      </g>}
      {id === 4 && <path d="M103 115L330 105L302 128H137ZM119 109L223 13L211 100ZM229 8Q292 57 306 97L229 101ZM353 116H451L431 126H365ZM366 110L406 47V106ZM410 59L443 107H410Z" />}
      <path d="M0 0H480V154H0Z" fill="url(#grain)" opacity=".18" />
    </svg>
  )
}

export default function Studio() {
  const { state, update, ready, notice } = useDocument()
  const { ids } = state
  const used = sum(state)
  const without = (id: number) => ids.filter(i => i !== id)
  return (
    <main data-ready={ready} lang="el">
      <header className="bar">
        <h1>Έκδοση</h1><p>Σύνθεση πρωτοσέλιδου</p>
        <button data-testid="reset" disabled={!ready} onClick={() => update(initial)}>Επαναφορά</button>
      </header>
      {notice && <p role="status" data-testid="notice">{notice}</p>}
      <div className="desk">
        <section>
          <div className="row"><h2>Θεματολόγιο</h2><strong><span data-value={ids.length}>{ids.length}</span> / <span data-value={3}>3</span> θέματα</strong></div>
          <div className="row" aria-live="polite">Χώρος φύλλου <b><span data-testid="sum" data-value={used}>{used}</span> / <span data-value={11}>11</span> μονάδες</b></div>
          <div className="meter" aria-hidden="true">{Array.from({ length: 11 }, (_, i) => <i key={i} className={i < used ? 'filled' : ''} />)}</div>
          {names.map((name, i) => {
            const picked = ids.includes(i)
            const reason = picked ? '' : ids.length === 3 ? 'Πλήρες φύλλο' : used + sizes[i] > 11 ? 'Ανεπαρκής χώρος' : ''
            return (
              <button key={i} className="story" data-testid={`toggle-${i}`} aria-pressed={picked}
                aria-label={`${picked ? 'Αφαίρεση' : 'Προσθήκη'} · ${name} · ${topics[i]} · ${sizes[i]} μονάδες ${reason}`}
                disabled={!ready || !!reason} onClick={() => update({ ids: picked ? without(i) : [...ids, i] })}>
                <b aria-hidden="true">{picked ? '−' : '+'}</b>
                <span>{name}<small>{topics[i]} {reason && ` · ${reason}`}</small></span>
                <strong data-value={sizes[i]}>{sizes[i]}</strong>
              </button>
            )
          })}
          <Idea state={state} />
        </section>
        <section className="paper" aria-label="Προεπισκόπηση πρωτοσέλιδου">
          <h2>Η Ηχώ</h2>
          {ids.length === 0 && <p>Κενό πρωτοσέλιδο. Πρόσθεσε ένα θέμα από τον κατάλογο.</p>}
          {ids.map((i, index) => (
            <article key={i} data-story={i}>
              {index === 0 && <Print id={i} />}
              <div className="row">
                <small>{topics[i]}</small>
                <button data-testid={`lead-${i}`} disabled={!ready || index === 0}
                  aria-label={`${index === 0 ? 'Πρώτο θέμα' : 'Κάνε πρώτο θέμα'} · ${names[i]}`}
                  onClick={() => update({ ids: [i, ...without(i)] })}>{index === 0 ? 'Πρώτο θέμα' : 'Κάνε πρώτο'}</button>
              </div>
              <h3>{names[i]}</h3>
            </article>
          ))}
        </section>
      </div>
    </main>
  )
}
