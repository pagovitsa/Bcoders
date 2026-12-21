import { useState } from 'react'
import { names, sum, type State } from './model'

function rehearse(state: State, channel: number) {
  const muted = state.muted.map((m, i) => i === channel ? !m : m)
  const total = sum({ ...state, muted })
  const direction = total < 20 ? 1 : -1
  const taps = Math.abs(20 - total)
  const active = state.levels.map((level, i) => ({
    i, level, room: direction > 0 ? 10 - level : level
  })).filter(({ i, room }) => !muted[i] && room > 0)
  const moves: string[] = []
  let remaining = taps
  while (remaining && active.length) {
    const single = active.find(x => x.room >= remaining)
    const next = single ?? active.reduce((a, b) => a.room >= b.room ? a : b)
    const change = Math.min(next.room, remaining)
    moves.push(`${names[next.i]} ${next.level} → ${next.level + direction * change}`)
    active.splice(active.indexOf(next), 1)
    remaining -= change
  }
  return { total, taps, remaining, moves }
}

export default function Idea({ state }: { state: State }) {
  const [open, setOpen] = useState(false)
  const rows = names.map((name, i) => ({
    name, action: state.muted[i] ? 'Ενεργοποίηση' : 'Σίγαση', ...rehearse(state, i)
  }))
  const best = Math.min(...rows.filter(r => !r.remaining).map(r => r.taps))
  const choices = rows.filter(r => !r.remaining && r.taps === best)
  return <div className="idea">
    <button data-testid="idea" aria-expanded={open} onClick={() => setOpen(!open)}>Πρόβα σίγασης</button>
    {open && <section data-testid="answer" aria-live="polite">
      <div>Τώρα {sum(state)} · Στόχος 20</div>
      <strong>{choices.length
        ? `Συντομότερη λύση · ${choices.map(r => r.name).join(' ή ')}`
        : 'Μία αλλαγή σίγασης δεν αρκεί.'}</strong>
      {rows.map(r => <div key={r.name} style={{
        marginTop: '0.5rem', paddingLeft: '0.5rem',
        borderLeft: choices.includes(r) ? '3px solid var(--accent)' : '1px solid currentColor'
      }}>
        <b>{r.action} · {r.name}</b>
        <div>Σύνολο {r.total} · {r.remaining
          ? `Λείπουν ${r.remaining} ακόμη και στο 10`
          : `${r.taps} ${r.taps === 1 ? 'πάτημα' : 'πατήματα'} ±`}</div>
        {r.moves.length > 0 && <div>{r.moves.join(' · ')}</div>}
      </div>)}
    </section>}
  </div>
}
