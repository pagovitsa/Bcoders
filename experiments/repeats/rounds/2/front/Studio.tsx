'use client'

import {initial, names, sizes, sum, topics} from './model'
import {useDocument} from './useDocument'
import Idea from './Idea'

function Print({id}: {id: number}) {
  const night = id === 3
  return <svg className="print" aria-hidden="true" viewBox="0 0 520 180" preserveAspectRatio="xMidYMid slice">
    <path fill={night ? '#254260' : '#f6dfaf'} d="M0 0H520V180H0Z"/>
    <circle cx="367" cy="68" r="52" fill={night ? '#fff1be' : '#f45a32'}/>
    <path fill="#fdf2d7" d="M24 37h143l-69-5zm97 16h119l-40-4zm261-26h104l-71-3z"/>
    <path fill="#63aaa2" d="M0 77l78-30 118 45 64-14 66 23 107-39 29 5 58-26v139H0Z"/>
    <path fill="#126c71" d="M0 78l109-14 99 37 44-7 122 22 88-36 58 11v89H0Z"/>
    <path fill="#f8dfa7" d="M270 124h152l-37 4h-59zm47 10h94l-59 4zm115 12h74l-39 2zM52 119h117l-83 4z"/>
    <g fill="#132f39">
      <path d="M248 33q8-2 16 3 6-7 15-6-12 4-15 11-6-6-16-8m45-14q6-2 11 2 4-6 10-5-7 3-10 9z"/>
      {id === 0 && <>
        <path d="M0 115l359 65H0zm422 3 7-59h5l5 59h-5l-3-31-4 31zm1-55 45-12v5l-45 12zm39 55 5-44h4l4 44zm-3-41 38-10v4l-38 10z"/>
        <path fill="#fbf1d0" d="M0 17l239 53q19 4 25 16l18 37q6 18-21 25l-41 6L0 110Z"/>
        <path d="M0 6l254 60 14 14-50-8L0 22zm0 26 188 42v34L0 72zm207 46 46 7 15 29-62-4zM0 110l221 40 56-13-10 15-48 12L0 120Z"/>
        <path fill="#ed4f2e" d="M0 78l200 39 74 5 8 11-65 12L0 103zM40 38l7 1v47l-7-2zm61 13 6 1v46l-6-2zm54 13 5 1v44l-5-2z"/>
        <path stroke="#fff3c9" strokeWidth="5" d="M216 131h12m28-3h10"/>
      </>}
      {id === 2 && <>
        {[[-5,96],[101,73],[207,111],[313,134],[419,91]].map(([x,y]) =>
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M0 0h110v120H0zm11-2q-16-64 23-5 5-79 12 1 43-38 18 5z"/>
            <path fill="#f26a42" d="M4 5h80v112H4Z"/>
            <path stroke="#fff2cf" strokeWidth="17" strokeDasharray="22 11" d="M23 18v100m35-100v100"/>
          </g>)}
      </>}
      {id === 4 && <>
        <path d="M118 131h258l-45 28H156zm155-117h5v121h-5zM0 166l152-7 92 14 276-18v25H0Z"/>
        <path fill="#fff3d4" d="M266 16L137 123h129zM287 37l76 86h-76z"/>
        <path fill="#ee5434" d="M266 60l-77 63h77z"/>
      </>}
      {(id === 1 || night) && <>
        <path d="M0 0h220Q180 80 58 99l79 81H0Zm520 0H300q40 80 162 99l-79 81h137ZM0 158h520v22H0Z"/>
        <path fill="#b63629" d="M0 0h190Q123 76 25 92l68 88H0Zm520 0H330q67 76 165 92l-68 88h93Z"/>
        <path d="M226 112V54l81-17v68a18 12-20 1 1-8-10V61l-65 13v48a18 12-20 1 1-8-10Z"/>
      </>}
    </g>
  </svg>
}

export default function Studio() {
  const {state,update,ready,notice} = useDocument()
  const {ids} = state
  const used = sum(state)
  const without = (id: number) => ids.filter(i => i !== id)
  return <main className="studio" data-ready={ready} lang="el">
    <header className="bar">
      <h1>Έκδοση</h1><p>Σύνθεση πρωτοσέλιδου</p>
      <button data-testid="reset" onClick={() => update(initial)}>↺ Επαναφορά</button>
    </header>
    {notice && <p role="status" data-testid="notice">{notice}</p>}
    <div className="desk">
      <section>
        <h2>Κατάλογος <small>{ids.length} / 3 θέματα</small></h2>
        <div className="space" aria-live="polite">
          Χώρος φύλλου <b><span data-testid="sum" data-value={used}>{used}</span> / 11</b>
          <div aria-hidden="true">{Array.from({length:11}, (_,i) => <i key={i} className={i < used ? 'ink' : ''}/>)}</div>
        </div>
        {names.map((name,i) => {
          const chosen = ids.includes(i)
          const over = used + sizes[i] - 11
          const reason = chosen ? '' : ids.length === 3 ? 'Ήδη 3 θέματα' : over > 0 ? `Υπέρβαση κατά ${over}` : ''
          return <button key={i} className="pick" data-testid={`toggle-${i}`} aria-pressed={chosen} disabled={!!reason}
            aria-label={`${chosen ? 'Αφαίρεση' : 'Προσθήκη'} · ${name} · ${topics[i]} · ${sizes[i]} μονάδες ${reason}`}
            onClick={() => update({ids: chosen ? without(i) : [...ids,i]})}>
            <span><strong>{name}</strong>{topics[i]} · {sizes[i]} μονάδες {reason && <em>· {reason}</em>}</span>
            <b aria-hidden="true">{chosen ? '✓' : reason ? '−' : '+'}</b>
          </button>
        })}
        <Idea state={state}/>
      </section>
      <section>
        <h2>Προεπισκόπηση</h2>
        <div className="paper">
          <div className="mast">Η Ηχώ</div>
          {!ids.length && <p>Κενό φύλλο. Πρόσθεσε ένα θέμα από τον κατάλογο.</p>}
          {ids.map((i,n) => <article data-story={i} key={i}>
            <Print id={i}/>
            <div className="byline">
              <strong>{topics[i]}</strong>
              <button data-testid={`lead-${i}`} disabled={!n} onClick={() => update({ids:[i,...without(i)]})}
                aria-label={`${n ? 'Κάνε πρώτο' : 'Πρώτο θέμα'} · ${names[i]}`}>{n ? '↑ Κάνε πρώτο' : '★ Πρώτο θέμα'}</button>
            </div>
            <h3>{names[i]}</h3>
          </article>)}
        </div>
      </section>
    </div>
  </main>
}
