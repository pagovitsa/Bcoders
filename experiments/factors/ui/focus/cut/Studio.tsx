'use client'

import Art from './Art'
import Insight from './Insight'
import { initial, names, total, valid, type State } from './model'
import { useSaved } from './useSaved'

const goal = 20

function Timeline({ state }: { state: State }) {
  const length = Math.max(goal, total(state))
  const at = (seconds: number) => `${100 * seconds / length}%`
  return (
    <section className="timeline" aria-label="Χρονογραμμή">
      <div className="line">
        <h2>Χρονογραμμή</h2>
        <span className="goal">Στόχος {goal} δευτ.</span>
      </div>
      <div className="ruler" aria-hidden="true">
        {Array.from({ length: length + 1 }, (_, second) => (
          <span key={second} className={second % 5 === 0 ? 'major' : ''}>
            {second % 5 === 0 && `00:${String(second).padStart(2, '0')}`}
          </span>
        ))}
      </div>
      <ol className="track">
        {state.order.map(id => (
          <li key={id} data-tone={id} style={{ width: at(state.secs[id]) }}
            aria-label={`${names[id]}, ${state.secs[id]} δευτερόλεπτα`}>
            <span>{names[id]}</span><b>{state.secs[id]}″</b>
          </li>
        ))}
      </ol>
      <div className="marker" style={{ left: at(goal) }} aria-hidden="true" />
    </section>
  )
}

export default function Studio() {
  const { state, update, ready, volatile } = useSaved(initial, valid)
  const duration = total(state)
  const diff = duration - goal

  function move(index: number, by: number) {
    const order = [...state.order]
    const next = index + by
    order[index] = state.order[next]
    order[next] = state.order[index]
    update({ ...state, order })
  }

  function adjust(id: number, by: number) {
    const secs = state.secs.map((value, i) => i === id ? value + by : value)
    update({ ...state, secs })
  }

  return (
    <main data-ready={ready}>
      <header className="line">
        <h1>
          <svg width="38" height="38" viewBox="0 0 38 38" fill="currentColor" aria-hidden="true">
            <path d="M2 14 31 3l2 6L4 20zM4 21h30v11a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" />
            <path d="m9 11 6 6m4-10 6 6M16 20l-5 8m16-8-5 8" stroke="var(--desk)" strokeWidth="3" />
          </svg>
          Καρέ
        </h1>
        <button className="reset" data-testid="reset" disabled={!ready} onClick={() => update(initial)}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M2 2v6h6M2 8a8 8 0 1 1 1.2 6" />
          </svg>
          Επαναφορά
        </button>
      </header>
      {volatile && <p data-testid="volatile" role="alert">Η αποθήκευση δεν είναι διαθέσιμη. Οι αλλαγές είναι προσωρινές.</p>}
      <div className="intro line">
        <div>
          <h2>Μοντάζ σκηνών</h2>
          <p>Άλλαξε τη σειρά με τα βέλη και τη διάρκεια με − και +.</p>
        </div>
        <div className="time" role="status" aria-atomic="true">
          <strong data-testid="total" data-value={duration}>{duration} <small>δευτ.</small></strong>
          <span className={diff === 0 ? 'hit' : ''}>
            {diff === 0 ? '✓ Στόχος 20 δευτ.' : `${Math.abs(diff)} δευτ. ${diff > 0 ? 'πάνω' : 'κάτω'} από τα 20`}
          </span>
        </div>
      </div>
      <ol className="scenes" aria-label="Σειρά σκηνών">
        {state.order.map((id, index) => (
          <li key={id} data-scene={id} data-tone={id}>
            <div className="frame"><Art id={id} /></div>
            <div className="controls">
              <h3><span>0{index + 1}</span>{names[id]}</h3>
              <div className="arrows">
                <button data-testid={`earlier-${id}`} aria-label={`${names[id]} νωρίτερα`}
                  disabled={!ready || index === 0} onClick={() => move(index, -1)}>←</button>
                <button data-testid={`later-${id}`} aria-label={`${names[id]} αργότερα`}
                  disabled={!ready || index === state.order.length - 1} onClick={() => move(index, 1)}>→</button>
              </div>
              <div className="stepper">
                <button data-testid={`minus-${id}`} aria-label={`${names[id]} ένα δευτερόλεπτο λιγότερο`}
                  disabled={!ready || state.secs[id] === 2} onClick={() => adjust(id, -1)}>−</button>
                <span data-testid={`secs-${id}`} data-value={state.secs[id]}>{state.secs[id]} δευτ.</span>
                <button data-testid={`plus-${id}`} aria-label={`${names[id]} ένα δευτερόλεπτο περισσότερο`}
                  disabled={!ready || state.secs[id] === 10} onClick={() => adjust(id, 1)}>+</button>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <Timeline state={state} />
      <Insight state={state} />
    </main>
  )
}
