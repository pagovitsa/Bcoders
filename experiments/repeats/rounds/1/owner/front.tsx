import * as React from 'react'
import { names, topics, sum, valid, type State } from './model'

const coverage = (ids: number[]) => new Set(ids.map(i => topics[i])).size
const sheets = names.reduce<number[][]>(
  (all, _, i) => all.concat(all.map(ids => [...ids, i])), [[]]
).filter(ids => valid({ids}))

function Edit({ state }: { state: State }) {
  const current = state.ids
  const options = sheets
    .filter(ids => !current.length || ids.includes(current[0]))
    .map(ids => ({
      sections: coverage(ids),
      removed: current.filter(i => !ids.includes(i)),
      added: ids.filter(i => !current.includes(i)),
      space: sum({ids})
    }))
  type Sheet = typeof options[number]
  function compare(a: Sheet, b: Sheet) {
    return b.sections - a.sections || a.removed.length - b.removed.length || b.space - a.space
  }
  const best = options.sort(compare)[0]
  const ties = options.filter(sheet => compare(sheet, best) === 0).length

  return <>
    <strong style={{borderLeft:'3px solid var(--accent, currentColor)', paddingLeft:'0.5em'}}>Ενότητες {coverage(current)} → {best.sections}</strong>
    <div>Χώρος {sum(state)}/11 → {best.space}/11</div>
    {current.length > 0 && <p>Κράτησε πρώτο το «{names[current[0]]}».</p>}
    {best.removed.map(i => <p key={i}>
      <b>Αφαίρεσε</b> «{names[i]}» · {topics[i]}
    </p>)}
    {best.added.map(i => <p key={i}>
      <b>Πρόσθεσε</b> «{names[i]}» · {topics[i]}
    </p>)}
    {!best.removed.length && !best.added.length && <p>Το φύλλο καλύπτει ήδη το μέγιστο των ενοτήτων.</p>}
    {ties > 1 && <p>Μία από {ties} ισοδύναμες συνθέσεις.</p>}
    <small>Η σύγκριση δεν αξιολογεί τη δημοσιογραφική αξία.</small>
  </>
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = React.useState(false)
  return <div className="idea">
    <button type="button" data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Κάλυψε περισσότερες ενότητες</button>
    {open && <section data-testid="answer" aria-live="polite"><Edit state={state} /></section>}
  </div>
}
