import { useState } from 'react'
import { names, topics, sum, valid, type State } from './model'

function measure(ids: number[]) {
  return { sections: new Set(ids.map(i => topics[i])).size, space: sum({ ids }) }
}

function compare({ ids }: State) {
  const options = []
  for (let mask = 0; mask < 1 << names.length; mask++) {
    const added = names.map((_, i) => i).filter(i => !ids.includes(i) && (mask & (1 << i)))
    for (const removed of [-1, ...ids.slice(1)]) {
      if (removed !== -1 && !added.length) continue
      const page = [...ids.filter(i => i !== removed), ...added]
      if (valid({ ids: page })) options.push({ removed, added, ...measure(page) })
    }
  }
  options.sort((a, b) => b.sections - a.sections || b.space - a.space)
  return [options.find(o => o.removed === -1)!, options.find(o => o.removed !== -1)] as const
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const now = measure(state.ids)
  const [keep, swap] = compare(state)
  const variety = swap ? swap.sections - keep.sections : 0
  const space = swap ? swap.space - keep.space : 0
  const better = variety > 0 || (variety === 0 && space > 0)
  const signed = (n: number) => n > 0 ? `+${n}` : n
  const summary = (s: typeof now) => `${s.sections === 1 ? '1 ενότητα' : s.sections + ' ενότητες'} · Χώρος ${s.space}/11`
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Αξίζει η αντικατάσταση;</button>
    {open && <section data-testid="answer" aria-live="polite">
      <strong>Τώρα · {summary(now)}</strong>
      <div>{state.ids.map(i => names[i]).join(' · ') || 'Κενό φύλλο'}</div>
      {[keep, swap].map((p, i) => <div key={i} style={{ marginBlock: '0.75rem', paddingInlineStart: '0.5rem',
        borderInlineStart: `3px solid ${p === (better ? swap : keep) ? 'var(--accent)' : 'currentColor'}` }}>
        <strong>{i ? 'Μία αντικατάσταση' : 'Μόνο προσθήκες'}</strong>
        {p ? <>
          <div>{summary(p)}</div>
          {i === 1 && <div>Αφαίρεσε «{names[p.removed]}»</div>}
          {p.added.map(id => <div key={id}>Πρόσθεσε «{names[id]}»</div>)}
          {!p.added.length && <div>Κράτησε το φύλλο ως έχει.</div>}
        </> : <div>Χρειάζεται δεύτερο θέμα. Το πρώτο διατηρείται.</div>}
      </div>)}
      {swap && <div>Διαφορά · Ενότητες {signed(variety)} · Χώρος {signed(space)}</div>}
      <strong>{better ? 'Προτίμησε την αντικατάσταση.' : swap && !variety && !space
        ? 'Ισοπαλία. Κράτησε τα θέματα.' : 'Κράτησε τα υπάρχοντα θέματα.'}</strong>
      <div>Προέχει η ποικιλία και μετά η κάλυψη χώρου. Η δημοσιογραφική αξία μένει στη δική σου κρίση.</div>
    </section>}
  </div>
}
