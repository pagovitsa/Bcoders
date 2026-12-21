'use client'

import {blocked, initial, left, near, sum, values} from './model'
import {useDocument} from './useDocument'
import Idea from './Idea'

function Rover() {
  return <svg viewBox="0 0 96 68" aria-hidden="true" fill="#172c34" stroke="#172c34" strokeWidth="3" strokeLinejoin="round">
    <path d="M22 39V10m0 7 11 15m30 7V14h10M14 57l17-14h33l17 14" fill="none"/>
    <circle cx="22" cy="8" r="4" fill="#fc7546"/>
    <rect x="55" y="6" width="26" height="14" rx="4" fill="#fff3cd"/>
    <circle cx="73" cy="13" r="2"/><path d="M11 28h68l-7 17H20Z" fill="#ff985e"/>
    <path d="M24 33h12m4 0h8" stroke="#fff3cd"/>
    {[15,47,79].map(x => <circle key={x} cx={x} cy="56" r="7" strokeWidth="6" fill="#accac6"/>)}
  </svg>
}

function Horizon() {
  return <svg className="horizon" viewBox="0 0 500 144" aria-hidden="true">
    <circle cx="361" cy="99" r="81" fill="#ff8856"/>
    <path d="M298 48h125m-137 19h85m28 0h37M280 89h162" stroke="#ffc28e" strokeWidth="3"/>
    <path d="M128 35h12m-6-6v12m105 11h7m-3-4v8m211-30h12m-6-6v12M191 14h3m81 10h3M86 76h4" stroke="#fff3cd" strokeWidth="2"/>
    <path fill="#598481" d="M80 144 194 82l28 12 38-27 56 33 52-17 24 6 80-37 28 11v81Z"/>
    <path fill="#a5cebb" d="m194 82 28 12-21-2-26 8Zm66-15 56 33-41-12Zm212-15-39 33 17-11-58 15Z"/>
    <path fill="#26545a" d="M0 144 164 112l99 15 123-27 114-27v71Z"/>
    <path fill="#b9ddc9" d="M49 144Q228 82 304 108T500 101v43Z"/>
    <path fill="#729d96" d="M71 144q170-52 237-32l-71-3 136 30 127-30v35Z"/>
    <path d="M126 136q45-13 107-20m-77 20 85-17" stroke="#285159" strokeDasharray="5 4" strokeWidth="3"/>
    <svg x="195" y="36" width="116" height="82"><Rover/></svg>
  </svg>
}

export default function Studio() {
  const {state, update, ready, notice} = useDocument()
  const {path} = state
  const pos = path[path.length - 1]
  const energy = left(state)
  const score = sum(state)
  const points = path.map(i => `${i % 4 + .5},${Math.floor(i / 4) + .5}`).join(' ')
  return <main className="lunar" data-ready={ready}>
    <header className="sky">
      <Horizon/>
      <div><strong>ΣΕΛΗΝΙΑΚΗ ΑΠΟΣΤΟΛΗ</strong><h1>Ιχνηλάτης</h1></div>
    </header>
    {notice && <p role="status" data-testid="notice">{notice}</p>}
    <div className="console">
      <div className="meters" aria-live="polite">
        <div>Ενέργεια<b data-testid="energy" data-value={energy}>{energy}</b></div>
        <div>Αξία<b data-testid="sum" data-value={score}>{score}</b></div>
        <div>Θέση<b data-testid="pos" data-value={pos}>{pos}</b></div>
        <div className="charge" aria-hidden="true">{values.map((_, i) => <i key={i} className={i < energy ? 'lit' : ''}/>)}</div>
      </div>
      <section className="map" aria-label="Χάρτης της Σελήνης">
        <div className="terrain">
          <svg className="trail" viewBox="0 0 4 3" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="5 5" vectorEffect="non-scaling-stroke"/>
          </svg>
          {values.map((v, i) => {
            const crater = blocked.includes(i)
            const taken = v > 0 && path.includes(i)
            const here = pos === i
            const canMove = ready && energy > 0 && near(pos, i)
            const name = i === 0 ? 'βάση' : crater ? 'κρατήρας' : taken ? 'έχει συλλεχθεί' : v ? `αξία ${v}` : ''
            return <button key={i} data-testid={`cell-${i}`} className={here ? 'here' : crater ? 'pit' : ''}
              aria-label={`Κελί ${i} ${name} ${here ? 'τρέχουσα θέση' : ''}`} disabled={!canMove}
              onClick={() => update({path: [...path, i]})}>
              <span className="index">{i}{i === 0 && ' Βάση'}</span>
              {here ? <span className="rover"><Rover/></span> : crater ? <span className="crater"/> :
                taken ? <span className="taken">✓</span> : v ? <span className="sample"><i/>{v}</span> :
                path.includes(i) ? <span className="waypoint"/> : null}
            </button>
          })}
        </div>
        <p className="route">Πορεία <b>{path.join(' → ')}</b></p>
      </section>
      <div className="commands">
        <p role="status">{!energy ? (pos ? 'Η ενέργεια τελείωσε μακριά από τη βάση.' : 'Επέστρεψες στη βάση!') :
          'Πάτησε φωτεινό γειτονικό κελί για να συλλέξεις δείγματα. Κράτησε ενέργεια για την επιστροφή.'}</p>
        <div className="actions">
          <button data-testid="undo" disabled={!ready || path.length === 1} onClick={() => update({path: path.slice(0, -1)})}>↶ Αναίρεση</button>
          <button data-testid="reset" disabled={!ready} onClick={() => update(initial)}>Επαναφορά</button>
        </div>
        <Idea state={state}/>
      </div>
    </div>
  </main>
}
