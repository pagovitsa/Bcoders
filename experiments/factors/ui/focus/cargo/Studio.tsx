'use client'

import Art from './Art'
import Insight from './Insight'
import { count, initial, kg, names, stock, valid, weight } from './model'
import { useSaved } from './useSaved'

const goods = [
  <g key="fruit">
    <path d="M25 19Q20 9 10 10Q12 20 25 19M26 18Q27 4 41 6Q38 18 26 18" fill="#68af77"/>
    <path d="M26 21Q26 12 21 6" fill="none"/>
    <circle cx="34" cy="31" r="13" fill="#f46248"/>
    <circle cx="19" cy="33" r="14" fill="#ffb63d"/>
    <path d="M11 31q1-5 6-6" fill="none" stroke="#fff5c8" strokeWidth="3"/>
  </g>,
  <g key="books">
    <path d="M46 32H11a7 7 0 0 0 0 14h35Z" fill="#519bcc"/>
    <path d="M46 35H13a4 4 0 0 0 0 8h33" fill="#fff3d7"/>
    <path d="M9 19h33a6.5 6.5 0 0 1 0 13H9Z" fill="#ffbb50"/>
    <path d="M9 22h31a3.5 3.5 0 0 1 0 7H9" fill="#fff3d7"/>
    <path d="M43 6H14a6.5 6.5 0 0 0 0 13h29Z" fill="#fc7852"/>
    <path d="M43 9H16a3.5 3.5 0 0 0 0 7h27" fill="#fff3d7"/>
    <path d="M27 12v11l4-3 4 3V12" fill="#3ba594"/>
  </g>,
  <g key="fabric" transform="rotate(-20 26 26)">
    <path d="M38 23H12a9 9 0 0 0 0 18h26" fill="#53acb7"/>
    <circle cx="38" cy="32" r="9" fill="#a2e3dc"/>
    <circle cx="38" cy="32" r="3" fill="white"/>
    <path d="M41 8H16a9 9 0 0 0 0 18h25" fill="#83d5c6"/>
    <path d="M20 8q-8 9 0 18m6-18q-8 9 0 18" stroke="#fffae5" strokeWidth="3" fill="none"/>
    <circle cx="41" cy="17" r="9" fill="#d3f0e2"/>
    <circle cx="41" cy="17" r="3" fill="white"/>
    <path d="M15 23q-6 10-1 18l5-3 4 3q-5-8 1-18Z" fill="#ffc365"/>
  </g>,
  <g key="pottery">
    <path d="M20 16C0 7 2 32 14 33M32 16c20-9 18 16 6 17" fill="none" strokeWidth="4"/>
    <path d="M19 9c4 11-9 8-9 20q0 9 9 17h14q9-8 9-17c0-12-13-9-9-20Z" fill="#f08a58"/>
    <path d="M12 23h28q3 6 1 11H11q-2-5 1-11Z" fill="#ffedc5"/>
    <path d="m11 31 5-5 5 5 5-5 5 5 5-5 5 5" fill="none"/>
    <rect x="16" y="5" width="20" height="5" rx="2" fill="#ffbd72"/>
    <path d="M17 46h18" strokeWidth="4"/>
  </g>,
]

function Load({ boxes, mass }: { boxes: number, mass: number }) {
  return <section className="hold" aria-label="Χωρητικότητα πλοίου">
    <div className="sea">
      <div className="ship"><Art id={0}/></div>
    </div>
    <div className="gauges" role="status" aria-atomic="true">
      <div>
        <div className="reading">Κιβώτια
          <span><b data-testid="count" data-value={boxes}>{boxes}</b> / 10</span>
        </div>
        <div className="slots" aria-hidden="true">
          {Array.from({ length: 10 }, (_, n) => <i key={n} className={n < boxes ? 'filled' : ''}/>)}
        </div>
      </div>
      <div>
        <div className="reading">Βάρος
          <span><b data-testid="weight" data-value={mass}>{mass}</b> / 120 kg</span>
        </div>
        <progress value={mass} max={120} aria-label="Βάρος σε κιλά"/>
      </div>
    </div>
  </section>
}

export default function Studio() {
  const { state, update, ready, volatile } = useSaved(initial, valid)
  const boxes = count(state)
  const mass = weight(state)

  function change(index: number, step: number) {
    update({ qty: state.qty.map((q, i) => i === index ? q + step : q) })
  }

  return <main className="erma" data-ready={ready}>
    <header className="mast">
      <svg aria-hidden="true" viewBox="0 0 48 48" width="48" height="48">
        <path fill="#fa7139" d="M23 1v25H3z"/>
        <path fill="currentColor" d="M27 9v17h14zM1 30h46l-9 9H10z"/>
        <path d="M4 44h36" fill="none" stroke="currentColor" strokeWidth="4"/>
      </svg>
      <h1>Έρμα</h1>
      <span>Φόρτωση πλοίου</span>
      <button data-testid="reset" disabled={!ready} onClick={() => update(initial)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19">
          <path d="M3 4v6h6M3 10a9 9 0 1 1 2 8" stroke="currentColor" strokeWidth="2" fill="none"/>
        </svg>Επαναφορά
      </button>
    </header>
    {volatile && <p role="alert" data-testid="volatile">Η αποθήκευση απέτυχε. Οι αλλαγές είναι προσωρινές.</p>}
    <div className="dock">
      <Load boxes={boxes} mass={mass}/>
      <section aria-labelledby="manifest">
        <div className="heading"><h2 id="manifest">Επιλογή φορτίου</h2><span>Κιβώτια</span></div>
        {names.map((name, i) => {
          const q = state.qty[i]
          const limit = q === stock[i] ? 'Τελείωσε το απόθεμα'
            : boxes === 10 ? 'Γέμισαν οι 10 θέσεις'
            : mass + kg[i] > 120 ? 'Υπέρβαση 120 kg' : ''
          return <div className="good" key={name}>
            <svg viewBox="0 0 52 52" stroke="currentColor" strokeWidth="2" aria-hidden="true"
              strokeLinejoin="round" strokeLinecap="round">{goods[i]}</svg>
            <div className="item" id={`item-${i}`}>
              <strong>{name}</strong>
              <span>{kg[i]} kg <span className="unit">ανά κιβώτιο </span>· Απόθεμα {stock[i]}</span>
              {limit && <small>{limit}</small>}
            </div>
            <div className="step" role="group" aria-labelledby={`item-${i}`}>
              <button data-testid={`minus-${i}`} aria-label={`Αφαίρεση κιβωτίου – ${name}`}
                disabled={!ready || !q} onClick={() => change(i,-1)}>−</button>
              <b data-testid={`qty-${i}`} data-value={q}>{q}</b>
              <button data-testid={`plus-${i}`} aria-label={`Προσθήκη κιβωτίου – ${name}`}
                disabled={!ready || !!limit} onClick={() => change(i,1)}>+</button>
            </div>
          </div>
        })}
        <Insight state={state}/>
      </section>
    </div>
  </main>
}
