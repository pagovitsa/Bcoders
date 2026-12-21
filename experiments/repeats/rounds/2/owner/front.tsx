import { useState } from 'react'
import { names, sum, topics, valid, type State } from './model'

function measure(ids: number[]) {
  const variety = new Set(ids.map(i => topics[i])).size
  const space = sum({ ids })
  return { ids, variety, space, label: `${variety} ${variety === 1 ? 'ενότητα' : 'ενότητες'} · ${space}/11` }
}

function compare(a: ReturnType<typeof measure>, b: ReturnType<typeof measure>) {
  return b.variety - a.variety || b.space - a.space
}

function complete(ids: number[], remove: boolean) {
  const options = remove ? ids.slice(1) : [-1]
  const drafts = options.flatMap(drop => {
    const sets = [ids.filter(i => i !== drop)]
    names.forEach((_, i) => {
      if (ids.includes(i)) return
      const additions = sets.map(set => [...set, i]).filter(ids => valid({ ids }))
      sets.push(...additions)
    })
    return sets.map(set => ({ ...measure(set), drop }))
  }).sort(compare)
  return drafts.filter(d => compare(d, drafts[0]) === 0)
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const { ids } = state
  const keep = complete(ids, false)
  const swap = complete(ids, true)
  const rank = swap.length ? compare(keep[0], swap[0]) : 0
  const advice = !swap.length ? 'Δεν υπάρχει δευτερεύον θέμα για αλλαγή.'
    : rank > 0 ? 'Αξίζει να αλλάξεις ένα δευτερεύον θέμα.'
    : rank < 0 ? 'Κράτησε όλα τα θέματα.' : 'Ισοπαλία σε ποικιλία και χώρο. Κράτησε τη σύνθεση.'
  return <div className="idea">
    <button data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Αξίζει η αλλαγή;</button>
    {open && <section data-testid="answer" aria-live="polite">
      <div>Τώρα {measure(ids).label}</div>
      <strong>{advice}</strong>
      {[keep, swap].map(group => group.map(d => <div key={d.ids.join('-')} style={{
        marginTop: '0.5rem', paddingLeft: '0.5rem',
        borderLeft: (group === keep ? rank <= 0 : rank >= 0) ? '3px solid var(--accent)' : '1px solid currentColor'
      }}>
        <b>{d.drop >= 0 ? `Χωρίς «${names[d.drop]}»` : ids.length ? 'Με όλα τα θέματα' : 'Προτεινόμενη σύνθεση'}</b>
        <div>{d.label}</div>
        {d.ids.map(i => <div key={i}>
          {ids.includes(i) ? i === ids[0] ? 'Πρώτο · ' : '' : '+ '}{names[i]}
        </div>)}
      </div>))}
    </section>}
  </div>
}
