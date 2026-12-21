'use client'
import {blocked, initial, left, near, sum, values} from './model'
import {useDocument} from './useDocument'
import Idea from './Idea'

function Horizon() {
  return <svg className="horizon" viewBox="0 0 400 132" aria-hidden="true">
    <defs>
      <clipPath id="globe"><circle cx="258" cy="73" r="52"/></clipPath>
      <linearGradient id="sea" x2=".8" y2="1"><stop stopColor="#92edee"/><stop offset="1" stopColor="#216eb8"/></linearGradient>
    </defs>
    <path d="M56 75Q183 -5 389 35" fill="none" stroke="#69899f" strokeDasharray="3 7"/>
    <path fill="#fff" d="M128 21l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM333 50l1 5 5 1-5 1-1 5-1-5-5-1 5-1zM74 90h3v3h-3zM368 15h3v3h-3zM194 53h3v3h-3z"/>
    <g clipPath="url(#globe)">
      <circle cx="258" cy="73" r="52" fill="url(#sea)"/>
      <path fill="#b9f4d8" d="M227 20l39 10-10 11-22 4-2 13-12 2 15 13 12-4 16 11-21 25-3-15-9-10-27-13zM298 33l-20 11 6 15-8 9 23 3 7 16 13-10z"/>
      <path fill="#123565" opacity=".7" d="M258 13c46 41 4 94-59 83l38 43 90-29-1-73z"/>
      <path stroke="white" opacity=".75" strokeWidth="4" d="M209 49h39m19 5h25m-31 34h35m-75-23h47"/>
    </g>
    <path fill="#536483" d="M32 132l112-53 24 6 22-13 58 31 71-36 81 40v25z"/>
    <path fill="#293a57" d="M32 132l112-53-31 33 77-40-7 18 65 13 71-36-16 21 97 19v25z"/>
    <path fill="#142339" d="M0 132l127-19 39 5 59-15 51 9 79-19 45 12v27z"/>
  </svg>
}

function Mark({kind}: {kind:'βάση'|'κρατήρας'|'δείγμα'|'ρομπότ'}) {
  return <svg className="mark" viewBox="0 0 80 64" aria-hidden="true">
    <ellipse cx="40" cy="54" rx="32" ry="5" fill="#060d1b" opacity=".55"/>
    {kind==='κρατήρας' && <>
      <path fill="#7788a0" d="M3 43l9-15 16-10 25-1 18 9 7 16-13 9-30 4-18-3z"/>
      <ellipse cx="40" cy="34" rx="30" ry="13" fill="#0b1321" stroke="#4c5c75" strokeWidth="4"/>
      <path fill="#becad7" d="M11 30l15-12 24-2 15 7-20-3-20 3zM19 48l19 2 14-1-16 4z"/>
    </>}
    {kind==='δείγμα' && <g stroke="#ffdc87" strokeWidth="2" strokeLinejoin="round">
      <path fill="#e89034" d="M33 53L13 34l2-12 12 4 13 13 16-11 12-1-3 13-15 14z"/>
      <path fill="#ffc14a" d="M32 52l-5-33L43 4l10 17-8 32z"/>
      <path fill="#ffefac" d="M27 19l16-15-5 18-3 27z"/><path fill="#dd6b25" d="M38 22l15-1-8 31z"/>
    </g>}
    {kind==='βάση' && <g stroke="#d7ecff" strokeWidth="3">
      <path d="M37 33V6h21l-5 6 5 6H37" fill="#78f4ca"/>
      <path fill="#7f9ec4" d="M12 52a27 27 0 0 1 54 0z"/><path fill="#1e3652" d="M31 52V38h16v14"/>
    </g>}
    {kind==='ρομπότ' && <g stroke="#102033" strokeWidth="3" strokeLinejoin="round">
      <path fill="#d9eff5" d="M16 40V26h24V11h6v15h17v14z"/><rect x="30" y="5" width="31" height="15" rx="5" fill="#fff"/>
      <path strokeWidth="6" strokeLinecap="round" d="M43 12h1m8 0h1"/>
      <path fill="#ffad48" d="M9 29h61l-7 14H17z"/>
      {[17,40,63].map(x=><circle key={x} cx={x} cy="48" r="8" strokeWidth="6" fill="#a4bed3"/>)}
    </g>}
  </svg>
}

export default function Studio() {
  const {state,update,ready,notice}=useDocument()
  const {path}=state, pos=path[path.length-1], energy=left(state)
  const points=path.map(i=>`${i%4*2+1},${Math.floor(i/4)*2+1}`).join(' ')
  return <main className="moon" lang="el" data-ready={ready}>
    <header><Horizon/><strong>ΚΕΝΤΡΟ ΑΠΟΣΤΟΛΗΣ</strong><h1>Ίχνη στη Σελήνη</h1>
      <p>Μάζεψε δείγματα και γύρισε στη βάση.</p>
    </header>
    {notice && <p role="status" data-testid="notice">{notice}</p>}
    <div className="panel">
      <div className="instruments" aria-live="polite">
        <div>Ενέργεια<b data-testid="energy" data-value={energy}>{energy}</b>
          <div className="battery">{values.map((_,i)=><i key={i} className={i<energy?'lit':''}/>)}</div>
        </div>
        <div>Αξία<b data-testid="sum" data-value={sum(state)}>{sum(state)}</b></div>
        <div>Θέση<b data-testid="pos" data-value={pos}>{pos}</b></div>
      </div>
      <section className="terrain" aria-label="Χάρτης αποστολής">
        <div className="map">
          <svg viewBox="0 0 8 6" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth=".065" strokeDasharray=".09 .08"/>
          </svg>
          {values.map((value,i)=>{
            const here=i===pos, visited=path.includes(i), canMove=energy>0 && near(pos,i)
            const kind=i===0?'βάση':blocked.includes(i)?'κρατήρας':value?'δείγμα':null
            const detail=value ? visited?'συλλέχθηκε':`αξίας ${value}` : ''
            return <button key={i} data-testid={`cell-${i}`} disabled={!ready || !canMove} aria-current={here?'location':undefined}
              aria-label={`Κελί ${i} ${kind??''} ${detail} ${here?'θέση ρομπότ':''}`} className={visited?'visited':''}
              onClick={()=>update({path:[...path,i]})}>
              <span>{i}</span>{value>0 && <em>{visited?'✓':`+${value}`}</em>}
              {here?<Mark kind="ρομπότ"/>:kind && (!value || !visited)?<Mark kind={kind}/>:<i/>}
            </button>
          })}
        </div>
        <div className="legend">{(['βάση','δείγμα','κρατήρας'] as const).map(kind=><div key={kind}><Mark kind={kind}/>{kind}</div>)}</div>
      </section>
      <div className="commands">
        <h2>Διαδρομή</h2><p>{path.join(' → ')}</p>
        <div className="actions">
          <button data-testid="undo" disabled={!ready || path.length===1} onClick={()=>update({path:path.slice(0,-1)})}>↶ Αναίρεση</button>
          <button data-testid="reset" disabled={!ready} onClick={()=>update(initial)}>Επαναφορά</button>
        </div>
        <p>{energy?'Πάτησε σε γειτονικό κελί. Κάθε βήμα κοστίζει 1 μονάδα ενέργειας.':'Τέλος ενέργειας. Αναίρεσε το τελευταίο βήμα ή ξεκίνα ξανά.'}</p>
        <Idea state={state}/>
      </div>
    </div>
  </main>
}
