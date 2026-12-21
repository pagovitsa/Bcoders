import * as React from 'react'
import { names, sum, topics, valid, type State } from './model'

const coverage = (ids: number[]) => new Set(ids.map(i => topics[i])).size
const title = (i: number) => `«${names[i]}»`

function compare(state: State) {
  const { ids } = state
  const unused = names.map((_, i) => i).filter(i => !ids.includes(i))
  const options: { cut?: number, add: number[], count: number, space: number }[] = []

  function extend(kept: number[], add: number[], start: number, cut?: number) {
    const next = { ids: [...kept, ...add] }
    if (!valid(next)) return
    options.push({ cut, add, count: coverage(next.ids), space: sum(next) })
    for (let k = start; k < unused.length; k++) {
      extend(kept, [...add, unused[k]], k + 1, cut)
    }
  }
  extend(ids, [], 0)
  for (const cut of ids.slice(1)) extend(ids.filter(i => i !== cut), [], 0, cut)
  options.sort((a, b) => b.count - a.count || a.add.length - b.add.length || a.space - b.space)
  const keep = options.find(o => o.cut === undefined)!
  const trim = options.find(o => o.cut !== undefined)

  return <>
    <div>Τώρα · Ενότητες {coverage(ids)}/3 · Χώρος {sum(state)}/11</div>
    <div>{ids.length ? `Πρώτο ${title(ids[0])}` : 'Κενό φύλλο'}</div>
    {ids.length > 1 && <div>Στη συνέχεια {ids.slice(1).map(title).join(' και ')}</div>}
    {[keep, trim].map((option, i) => <p key={i}>
      <strong>{i ? 'Με μία αφαίρεση' : 'Μόνο προσθήκες'}</strong><br />
      {option ? <>
        Ενότητες {option.count}/3 · Χώρος {option.space}/11<br />
        {option.cut !== undefined && <>Αφαίρεσε {title(option.cut)}.<br /></>}
        {option.add.length ? `Πρόσθεσε ${option.add.map(title).join(' και ')}.` : 'Καμία προσθήκη.'}
      </> : 'Δεν υπάρχει δεύτερο θέμα για αφαίρεση.'}
    </p>)}
    <strong style={{ color: 'var(--accent)' }}>
      {!trim ? 'Ξεκίνα με τις προσθήκες.'
        : trim.count > keep.count ? `Αφαίρεσε ${title(trim.cut!)} για κάλυψη ${trim.count}/3.`
        : trim.count === keep.count ? 'Κράτησε τα θέματα. Η κάλυψη είναι ίδια.'
        : 'Κράτησε τα θέματα για μεγαλύτερη κάλυψη.'}
    </strong>
  </>
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>
      Τι κερδίζω αν κόψω ένα θέμα;
    </button>
    {open && <section data-testid="answer" aria-live="polite">{compare(state)}</section>}
  </div>
}
