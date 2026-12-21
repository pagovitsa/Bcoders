'use client'
import { blocked, initial, left, near, sum, values } from './model'
import { useDocument } from './useDocument'
import Idea from './Idea'

function Rover() {
  return <g stroke="#0a1a25" strokeWidth="3" strokeLinejoin="round">
    <path d="M22 44V12M68 44V21" stroke="#f4efdd" strokeWidth="4"/>
    <circle cx="22" cy="10" r="5" fill="#ff854d"/>
    <rect x="54" y="6" width="32" height="19" rx="6" fill="#fff1cd"/>
    <path d="M65 15h1m9 0h1" strokeWidth="7" strokeLinecap="round"/>
    <path d="M6 38h83l-8 20H19z" fill="#ffac46"/>
    <path d="M18 45h28m6 0h5" strokeWidth="4"/>
    {[21,50,79].map(x => <g key={x}>
      <circle cx={x} cy="62" r="14" fill="#192e3d" stroke="#e9f4e3"/>
      <circle cx={x} cy="62" r="6" fill="#ffb952"/>
    </g>)}
  </g>
}

function Horizon() {
  return <svg className="horizon" viewBox="0 0 500 160" aria-hidden="true">
    <circle cx="342" cy="100" r="90" fill="#ffb856"/>
    <path d="M249 65h185m-199 9h207m-202 13h202m-200 16h200" stroke="#ff8956" strokeWidth="5"/>
    <path d="M84 160l132-83 47 20 53-19 57 29 82-64 45 22v95" fill="#396270"/>
    <path d="M455 43l-38 59 20-8-25 46-68-15zM216 77l-26 40 56-27" fill="#7fa7ab"/>
    <path d="M0 160l145-40 73 15 79-31 89 19 114-36v73" fill="#142e3b"/>
    <path d="M0 160Q160 152 283 130T500 110V160" fill="#50777e"/>
    <path d="M140 160Q239 149 327 130" fill="none" stroke="#193545" strokeWidth="9" strokeDasharray="3 5"/>
    <g transform="translate(268 43) rotate(-8 50 60) scale(1.13)"><Rover/></g>
    <path d="M130 58h14m-7-7v14m42-32h8m-4-4v8m271-9h12m-6-6v12" stroke="#dcf7ee" strokeWidth="2"/>
    <ellipse cx="433" cy="133" rx="36" ry="7" fill="#203f4b"/>
  </svg>
}

function Landmark({ id, here, taken }: { id: number, here: boolean, taken: boolean }) {
  return <svg className="landmark" viewBox="0 0 100 80" aria-hidden="true">
    {here ? <Rover/> : blocked.includes(id) ? <g transform={id === 5 ? '' : 'translate(100) scale(-1 1)'}>
      <path d="M3 47l16-23 27-9 31 8 19 24-14 16-43 5-27-7z" fill="#526671"/>
      <ellipse cx="49" cy="40" rx="34" ry="17" fill="#091622" stroke="#8ca0a8" strokeWidth="3"/>
      <path d="M36 31l26 18m0-18L36 49" stroke="#ffad86" strokeWidth="5"/>
    </g> : id === 0 ? <path d="M22 72h43M37 72V8l44 14-44 13" fill="#ff9352" stroke="#fff1c8" strokeWidth="5"/>
      : values[id] && !taken ? <g>
        <ellipse cx="47" cy="65" rx="32" ry="7" fill="#0c1b29"/>
        <path d="M14 37l10-14 20 16 15-30 20 16-12 37-36 4z" fill="#8feaf2"/>
        <path d="M14 37l18 3 12 26-13-1zm30 2 15-30-2 23zm13-7 22-7-12 37-23 4z" fill="#339ac0"/>
        <path d="M59 9l20 16-22 7zM24 23l20 16-12 1z" fill="#ecffff"/>
      </g> : taken ? <circle cx="50" cy="40" r="8" fill="#ffc16b"/> : null}
  </svg>
}

export default function Studio() {
  const { state, update, ready, notice } = useDocument()
  const { path } = state
  const pos = path[path.length - 1]
  const energy = left(state)
  const points = path.map(i => `${i % 4 * 100 + 50},${Math.floor(i / 4) * 100 + 50}`).join(' ')
  return <main data-ready={ready}>
    <header className="mission"><Horizon/>
      <div><h1>Σελήνη</h1><p>Μάζεψε δείγματα και γύρισε στη βάση.</p></div>
    </header>
    {notice && <p role="status" data-testid="notice">{notice}</p>}
    <div className="console">
      <div className="meters" aria-live="polite">
        <div>Ενέργεια<strong data-testid="energy" data-value={energy}>{energy}</strong></div>
        <div>Αξία<strong data-testid="sum" data-value={sum(state)}>{sum(state)}</strong></div>
        <div>Θέση<strong data-testid="pos" data-value={pos}>{pos}</strong></div>
      </div>
      <div className="terrain" role="group" aria-label="Χάρτης της Σελήνης">
        <svg className="trail" viewBox="0 0 400 300" aria-hidden="true">
          <polyline points={points} fill="none" stroke="#ffc16b" strokeWidth="4" strokeDasharray="6 5"/>
        </svg>
        {values.map((value, i) => {
          const taken = path.includes(i)
          const target = near(pos,i) && energy > 0
          const label = blocked.includes(i) ? 'κρατήρας' : i === 0 ? 'βάση' : value ? taken ? 'συλλέχθηκε' : `αξία ${value}` : 'έδαφος'
          return <button key={i} data-testid={`cell-${i}`} aria-current={i === pos ? 'location' : undefined}
            aria-label={`Κελί ${i}, ${label}${i === pos ? ', εδώ το ρομπότ' : ''}`}
            disabled={!ready || !target} onClick={() => update({ path: [...path, i] })}>
            <b>{i}</b>
            {target && <span aria-hidden="true">{i-pos === 1 ? '→' : i-pos === -1 ? '←' : i > pos ? '↓' : '↑'}</span>}
            <Landmark id={i} here={i === pos} taken={taken}/>
            {value > 0 && <em>{taken ? '✓' : `+${value}`}</em>}
            {i === 0 && <em>Βάση</em>}
          </button>
        })}
      </div>
      <div className="flight">
        <p>{energy ? 'Πάτησε ένα κελί με βέλος. Κάθε βήμα κοστίζει μία μονάδα ενέργειας.' :
          pos === 0 ? 'Επέστρεψες στη βάση με την τελευταία μονάδα ενέργειας!' : 'Η ενέργεια τελείωσε. Αναίρεσε ένα βήμα για να αλλάξεις πορεία.'}</p>
        <div className="actions">
          <button data-testid="undo" disabled={!ready || path.length === 1} onClick={() => update({ path: path.slice(0,-1) })}>↶ Αναίρεση</button>
          <button data-testid="reset" disabled={!ready} onClick={() => update(initial)}>Επαναφορά</button>
        </div>
        <h2>Πορεία</h2>
        <p className="route">{path.join(' → ')}</p>
      </div>
      <Idea state={state}/>
    </div>
  </main>
}
