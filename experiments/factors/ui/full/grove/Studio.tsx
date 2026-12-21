'use client'

import { days, initial, names, prices, total, valid, visible } from './model'
import { useSaved } from './useSaved'
import Art from './Art'
import Insight from './Insight'

function CareIcon({ kind }: { kind: 'light' | 'gap' }) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    {kind === 'light'
      ? <><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>
      : <path d="M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13ZM8.5 15q0 2.5 2.5 3.2"/>}
  </svg>
}

function Windowsill() {
  return <svg className="sill" aria-hidden="true" viewBox="0 0 260 112" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="158" cy="40" r="35" fill="#f3bd75" stroke="none"/>
    <path d="M12 103h236M21 109h56m114 0h32"/>
    <g fill="#c77449">
      <path d="M36 76h37l-5 27H41zM32 69h45v7H32zM108 67h49l-6 36h-37zM104 60h57v7h-57zM191 80h35l-5 23h-25z"/>
    </g>
    <path d="M54 69Q52 55 42 46m13 23q5-21 17-28M132 60q5-29-8-44m10 33q12-22 26-23m48 54V51"/>
    <g fill="#80a789">
      <path d="M48 54Q26 57 23 32q23 1 25 22ZM58 59q-1-26 23-25-3 23-23 25ZM131 33Q106 34 106 5q24 1 25 28Z"/>
      <path d="M134 49q6-38 39-35-5 32-39 35ZM130 58q-29 1-34-21 27-4 34 21ZM208 78q-17-17 0-36 17 14 0 36Z"/>
      <path d="M205 80q-28-3-25-24 21 3 25 24ZM211 80q3-23 26-22 0 21-26 22Z"/>
    </g>
  </svg>
}

export default function Studio() {
  const { state, update, ready, volatile } = useSaved(initial, valid)
  const { picks } = state
  const results = visible(state)
  const full = picks.length === 3
  const cost = total(state)

  function toggle(id: number) {
    const next = picks.includes(id) ? picks.filter(i => i !== id) : [...picks, id]
    if (next.length <= 3) update({ ...state, picks: next })
  }

  return <main data-ready={ready}>
    <header>
      <svg className="mark" aria-hidden="true" viewBox="0 0 48 48" fill="currentColor">
        <path d="M22 30C4 30 3 19 3 12c12 0 19 6 19 18ZM25 24C24 7 34 2 45 2q0 22-20 22Z"/>
        <path d="M33 16Q21 27 23 35l-7 9m7-9 8 8m-8-7v10M11 21l12 11" fill="none" stroke="currentColor" strokeWidth="2.5"/>
      </svg>
      <h1>Ρίζα</h1><p>Φυτά εσωτερικού χώρου</p>
      <button className="reset" data-testid="reset" onClick={() => update(initial)}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M3 3v5h5M3 8a7 7 0 1 1 0 5"/>
        </svg>Επαναφορά
      </button>
    </header>
    {volatile && <p role="alert" data-testid="volatile">Οι αλλαγές είναι προσωρινές. Αν ανανεώσεις τη σελίδα, θα χαθούν.</p>}
    <div className="filters">
      {(['light', 'gap'] as const).map(kind => <fieldset key={kind}>
        <legend><CareIcon kind={kind}/>{kind === 'light' ? 'Φως' : 'Πότισμα (μέρες)'}</legend>
        <div>{(kind === 'light' ? [0, 1, 2] : [0, 7, 14]).map((value, i) =>
          <button key={value} data-testid={`${kind}-${value}`} aria-pressed={state[kind] === value}
            onClick={() => update({ ...state, [kind]: value })}>
            {kind === 'light' ? ['Όλα', 'Λίγο', 'Πολύ'][i] : value ? `${value}+` : 'Όλες'}
          </button>)}</div>
      </fieldset>)}
    </div>
    <aside aria-label="Αγαπημένα">
      <div className="collection">
        <h2>Η συλλογή μου <span>{picks.length} / 3</span></h2>
        {picks.length === 0 ? <><Windowsill/><p>Πάτησε την καρδιά για να διαλέξεις έως τρία φυτά.</p></> :
          <ul>{picks.map(i => <li key={i}>
            <span>{names[i]}{!results.includes(i) && <small>Εκτός φίλτρων</small>}</span>
            <b>{prices[i]} €</b>
            <button data-testid={`remove-${i}`} aria-label={`Αφαίρεση · ${names[i]}`} onClick={() => toggle(i)}>×</button>
          </li>)}</ul>}
        {full && <p role="status">Για άλλη επιλογή, αφαίρεσε ένα φυτό.</p>}
        <div className="sum" aria-live="polite">Σύνολο <strong data-testid="total" data-value={cost}>{cost} €</strong></div>
      </div>
      <Insight state={state}/>
    </aside>
    <section aria-label="Κατάλογος">
      <h2 aria-live="polite"><span data-testid="count" data-value={results.length}>{results.length}</span> {results.length === 1 ? 'φυτό' : 'φυτά'}</h2>
      {results.length === 0 && <div data-testid="empty">
        <p>Δεν βρέθηκε φυτό για λίγο φως και πότισμα κάθε 14 μέρες ή αραιότερα.</p>
        <button onClick={() => update({ ...state, gap: 7 })}>Δες φυτά με 7+ μέρες</button>
      </div>}
      <div className="plants">{results.map(i => {
        const selected = picks.includes(i)
        return <button key={i} className="plant" data-testid={`toggle-${i}`} aria-pressed={selected}
          disabled={full && !selected} onClick={() => toggle(i)}>
          <span className={i < 3 ? 'shade' : 'sun'}><Art id={i}/></span>
          <svg className="heart" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13Z"/>
          </svg>
          <span className="name">{names[i]} <b>{prices[i]} €</b></span>
          <span className="care">
            <span><CareIcon kind="light"/>{i < 3 ? 'Λίγο' : 'Πολύ'} φως</span>
            <span><CareIcon kind="gap"/>Κάθε {days[i]} μέρες</span>
          </span>
        </button>
      })}</div>
    </section>
  </main>
}
