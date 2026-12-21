import * as React from 'react'
import { names, sum, topics, valid, type State } from './model'

const catalog = names.map((_, i) => i)
const coverage = (ids: number[]) => new Set(ids.map(i => topics[i])).size

function complete(state: State, removed: number) {
  const kept = state.ids.filter(i => i !== removed)
  const available = catalog.filter(i => !state.ids.includes(i))
  let ids = kept
  for (let mask = 1; mask < 2 ** available.length; mask++) {
    const added = available.filter((_, i) => mask & (1 << i))
    const next = [...kept, ...added]
    if (!valid({ ids: next })) continue
    const gain = coverage(next) - coverage(ids)
    if (gain > 0 || (gain === 0 && (next.length > ids.length ||
      (next.length === ids.length && sum({ ids: next }) < sum({ ids }))))) ids = next
  }
  return { removed, ids, count: coverage(ids), space: sum({ ids }) }
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  const plans = [-1, ...state.ids].map(id => complete(state, id))
  const best = plans.reduce((a, b) => {
    if (a.count !== b.count) return a.count > b.count ? a : b
    return a.removed === state.ids[0] ? b : a
  })
  const gain = best.count - plans[0].count
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Τι κερδίζω με μία αφαίρεση;</button>
    {open && <section data-testid="answer" aria-live="polite">
      <div>Τώρα {state.ids.length}/3 θέματα · {sum(state)}/11 χώρος · {coverage(state.ids)}/3 ενότητες</div>
      <p>{gain ? `Αφαίρεσε το «${names[best.removed]}» για +${gain} ${gain === 1 ? 'ενότητα' : 'ενότητες'}.`
        : state.ids.length ? 'Κράτησε τις επιλογές σου. Καμία αφαίρεση δεν αυξάνει την κάλυψη.'
        : 'Ξεκίνα με μία ιστορία από κάθε ενότητα.'}</p>
      {plans.map(plan => <div key={plan.removed} style={{ marginBlock: '.75rem', paddingInlineStart: '.5rem',
        borderInlineStart: plan === best ? '3px solid var(--accent)' : '1px solid currentColor' }}>
        <strong>{plan.removed < 0 ? 'Χωρίς αφαίρεση' : `Χωρίς «${names[plan.removed]}»`}</strong>
        <div>{plan.count}/3 ενότητες · {plan.space}/11 χώρος</div>
        {plan.ids.map((id, i) => <div key={id}>
          {i === 0 && <b>Πρώτο · </b>}{!state.ids.includes(id) && '+ '}{names[id]} · {topics[id]}
        </div>)}
      </div>)}
      <small>Το + δηλώνει προσθήκη. Η σύγκριση αφορά μόνο την κάλυψη ενοτήτων.</small>
    </section>}
  </div>
}
