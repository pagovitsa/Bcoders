'use client'

import { initial, names, total, valid, type State } from './model'
import { useSaved } from './useSaved'
import Art from './Art'
import Insight from './Insight'

const position = (index: number) => String(index + 1).padStart(2, '0')

function Timeline({ state }: { state: State }) {
  const seconds = total(state)
  const diff = seconds - 20
  const span = Math.max(25, Math.ceil(seconds / 5) * 5)
  return (
    <section className="timeline" aria-label="Χρονογραμμή">
      <div role="status" aria-atomic="true">
        <h2>Συνολική διάρκεια</h2>
        <div className="summary">
          <strong data-testid="total" data-value={seconds}>{seconds}″</strong>
          <span>{diff === 0 ? 'Ακριβώς στον στόχο' : `${diff > 0 ? 'Κόψε' : 'Πρόσθεσε'} ${Math.abs(diff)} δευτ.`}</span>
        </div>
        <span className="sr">Στόχος 20 δευτερόλεπτα. Σειρά {state.order.map(i => names[i]).join(', ')}.</span>
      </div>
      <div className="scale" aria-hidden="true">
        <div className="track">
          {state.order.map((i, index) => (
            <b key={i} data-clip={i} style={{width: `${100 * state.secs[i] / span}%`}}>{position(index)}</b>
          ))}
        </div>
        <div className="ticks" style={{backgroundSize: `${100 / span}% 100%`}}>
          {Array.from({length: span / 5 + 1}, (_, n) => <span key={n}>{5 * n}″</span>)}
        </div>
        <span className="goal" style={{left: `${2000 / span}%`}}>Στόχος 20″</span>
      </div>
    </section>
  )
}

export default function Studio() {
  const { state, update, ready, volatile } = useSaved(initial, valid)
  function move(index: number, step: number) {
    const next = index + step
    const order = [...state.order]
    if (next < 0 || next >= order.length) return
    order[index] = state.order[next]
    order[next] = state.order[index]
    update({ ...state, order })
  }
  function adjust(id: number, step: number) {
    update({ ...state, secs: state.secs.map((t, i) => i === id ? t + step : t) })
  }
  return (
    <main data-ready={ready}>
      <header>
        <svg className="mark" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M2 10 34 2l2 8-32 8zM4 20h33v13q0 4-4 4H8q-4 0-4-4z"/>
          <path d="m9 8 7 8m4-11 7 8M9 29h15" stroke="var(--base)" strokeWidth="3"/>
        </svg>
        <h1>Καρέ</h1>
        <span>Μοντάζ ταινίας</span>
        <button data-testid="reset" onClick={() => update(initial)} disabled={!ready}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4 10a8 8 0 1 1 1 7"/></svg>
          Επαναφορά
        </button>
      </header>
      {volatile && <p role="alert" data-testid="volatile">Οι αλλαγές είναι προσωρινές και θα χαθούν με την ανανέωση.</p>}
      <Timeline state={state}/>
      <section aria-labelledby="scenes">
        <div className="legend">
          <h2 id="scenes">Σκηνές</h2>
          <span>2–10 δευτ. ανά σκηνή</span>
        </div>
        <div className="scenes">
          {state.order.map((i, index) => {
            const length = state.secs[i]
            const start = state.order.slice(0, index).reduce((n, id) => n + state.secs[id], 0)
            return (
              <article key={i} data-scene={i} data-clip={i} aria-label={names[i]}>
                <div className="frame" aria-hidden="true"><Art id={i}/></div>
                <h3>
                  <b>{position(index)}</b>{names[i]}
                  <span title="Έναρξη σκηνής">00:{String(start).padStart(2, '0')}</span>
                </h3>
                <div className="tools">
                  <div className="move">
                    <button data-testid={`earlier-${i}`} disabled={!ready || index === 0} onClick={() => move(index, -1)}
                      title="Νωρίτερα" aria-label={`${names[i]} νωρίτερα`}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
                    </button>
                    <button data-testid={`later-${i}`} disabled={!ready || index === state.order.length - 1} onClick={() => move(index, 1)}
                      title="Αργότερα" aria-label={`${names[i]} αργότερα`}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
                    </button>
                  </div>
                  <div className="duration">
                    <button data-testid={`minus-${i}`} disabled={!ready || length === 2} onClick={() => adjust(i, -1)}
                      aria-label={`${names[i]} μείωση κατά ένα δευτερόλεπτο`}>−</button>
                    <strong data-testid={`secs-${i}`} data-value={length}>{length}″</strong>
                    <button data-testid={`plus-${i}`} disabled={!ready || length === 10} onClick={() => adjust(i, 1)}
                      aria-label={`${names[i]} αύξηση κατά ένα δευτερόλεπτο`}>+</button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>
      <Insight state={state}/>
    </main>
  )
}
