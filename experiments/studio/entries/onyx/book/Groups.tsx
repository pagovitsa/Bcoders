import { useState } from 'react'

type GroupsProps = {
  size: number
  slots: ReadonlyArray<{ label: string, left: number }>
  quote: (size: number) => number
}

const euros = new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' })

function seats(count: number) {
  return count === 1 ? '1 θέση' : `${count} θέσεις`
}

export default function Groups({ size, slots, quote }: GroupsProps) {
  const [open, setOpen] = useState(false)
  const [other, setOther] = useState(1)
  const total = size + other
  const firstPrice = quote(size)
  const secondPrice = quote(other)
  const shortage = total - Math.max(...slots.map(slot => slot.left))

  return (
    <div className="aid">
      <button type="button" data-testid="bonus" aria-pressed={open} aria-expanded={open}
        onClick={() => setOpen(value => !value)}>
        Κοινή ώρα για δύο ομάδες
      </button>
      {open && (
        <div className="aid-body" data-testid="benefit">
          <p>Η πρόβλεψη αφορά δύο νέες ομάδες. Διάλεξε πιο πάνω πόσα άτομα έχει η πρώτη.</p>
          <label>
            Άτομα δεύτερης ομάδας
            <select value={other} onChange={event => setOther(Number(event.currentTarget.value))}>
              {[1, 2, 3, 4].map(count => <option key={count} value={count}>{count}</option>)}
            </select>
          </label>
          <div role="status">
            <p>
              Πρώτη ομάδα · {seats(size)} · {euros.format(firstPrice / 100)}<br />
              Δεύτερη ομάδα · {seats(other)} · {euros.format(secondPrice / 100)}<br />
              <strong>Μαζί · {seats(total)} · {euros.format((firstPrice + secondPrice) / 100)}</strong>
            </p>
            <p>Η έκπτωση 10% ισχύει χωριστά για κάθε ομάδα με 3 ή 4 άτομα.</p>
            {shortage > 0 && (
              <p>Δεν υπάρχει κοινή ώρα. Στο τμήμα με τις περισσότερες ελεύθερες θέσεις
                {shortage === 1 ? ' λείπει 1 θέση.' : ` λείπουν ${seats(shortage)}.`}</p>
            )}
            <ul>
              {slots.map(({ label, left }) => (
                <li key={label}>
                  {label} · {left >= total
                    ? <strong>Χωρούν και οι δύο · υπόλοιπο {seats(left - total)}</strong>
                    : total - left === 1 ? 'Λείπει 1 θέση' : `Λείπουν ${seats(total - left)}`}
                </li>
              ))}
            </ul>
          </div>
          <p>Η δοκιμή δεν δεσμεύει θέσεις. Κάνε ξεχωριστή κράτηση για κάθε ομάδα.</p>
        </div>
      )}
    </div>
  )
}
