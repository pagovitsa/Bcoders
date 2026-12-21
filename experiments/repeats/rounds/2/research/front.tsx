import * as React from 'react'
import { names, sum, topics, valid, type State } from './model'

type Plan = { add: number[], remove: number[], cost: number, space: number }
const sections = (ids: number[]) => new Set(ids.map(id => topics[id])).size

function plans({ ids }: State) {
  const best: Plan[] = []
  for (let mask = 0; mask < 2 ** names.length; mask++) {
    const selected = (id: number) => Boolean(mask & (1 << id))
    if (ids.length && !selected(ids[0])) continue
    const remove = ids.filter(id => !selected(id))
    const add = names.map((_, id) => id).filter(id => selected(id) && !ids.includes(id))
    const next = { ids: [...ids.filter(selected), ...add] }
    if (!valid(next)) continue
    const count = sections(next.ids)
    const cost = add.length + remove.length
    if (!best[count] || cost < best[count].cost) {
      best[count] = { add, remove, cost, space: sum(next) }
    }
  }
  return best
}

const titles = (ids: number[]) => ids.map(id => `«${names[id]}»`).join(', ')

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  const { ids } = state
  const best = plans(state)
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>
      Κόστος ποικιλίας
    </button>
    {open && <section data-testid="answer" aria-live="polite">
      <strong>Χώρος {sum(state)}/11 · Ενότητες {sections(ids)}</strong>
      <div>{ids.length ? `Κράτησε πρώτο το «${names[ids[0]]}».` : 'Το φύλλο είναι κενό.'}</div>
      {ids.length > 1 && <div>{ids.length === 2 ? 'Ακολουθεί' : 'Ακολουθούν'} {titles(ids.slice(1))}.</div>}
      {best.map(({ add, remove, cost, space }, count) =>
        <div key={count} style={{ marginTop: '0.5rem', borderLeft: '2px solid var(--accent)', paddingLeft: '0.5rem' }}>
          <strong>{count} {count === 1 ? 'ενότητα' : 'ενότητες'} · {space}/11</strong>
          {cost === 0 ? <div>Καμία αλλαγή.</div>
            : <div>{cost} {cost === 1 ? 'αλλαγή' : 'αλλαγές'}</div>}
          {remove.length > 0 && <div>Αφαίρεσε {titles(remove)}.</div>}
          {add.length > 0 && <div>Πρόσθεσε {titles(add)}.</div>}
        </div>
      )}
      <p>Η μέτρηση αφορά μόνο την ποικιλία των ενοτήτων. Εσύ κρίνεις τη σημασία κάθε είδησης.</p>
    </section>}
  </div>
}
