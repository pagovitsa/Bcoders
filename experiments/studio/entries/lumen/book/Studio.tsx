'use client'

import { useEffect, useRef, useState } from 'react'
import Print from './Print'

const storageKey = 'lumen-book-v1'
const slots = [
  { day: 'Σάββατο 12/6', time: '10:00', capacity: 4 },
  { day: 'Σάββατο 12/6', time: '14:00', capacity: 2 },
  { day: 'Κυριακή 13/6', time: '10:00', capacity: 0 },
  { day: 'Κυριακή 13/6', time: '14:00', capacity: 5 },
]
const sizes = [1, 2, 3, 4]
const tickets = Array.from({ length: slots.reduce((n, s) => n + s.capacity, 0) }, (_, i) => i + 1)
const price = 2450
type Group = { id: number, slot: number, size: number }
type Ledger = { groups: Group[], change?: string, cancelled?: boolean }

function total(size: number) {
  const subtotal = size * price
  return size >= 3 ? subtotal - subtotal / 10 : subtotal
}

function euros(cents: number) {
  return (cents / 100).toFixed(2).replace('.', ',') + ' €'
}

function people(n: number) {
  return n === 1 ? '1 άτομο' : `${n} άτομα`
}

function seats(n: number) {
  return n === 1 ? '1 θέση' : `${n} θέσεις`
}

function availability(groups: Group[]) {
  const left = slots.map(s => s.capacity)
  for (const group of groups) left[group.slot] -= group.size
  return left
}

function restore(raw: string): Group[] {
  if (raw.length > 2048) throw new Error()
  const groups: unknown = JSON.parse(raw)
  if (!Array.isArray(groups) || groups.length > tickets.length) throw new Error()
  const used = new Set<number>()
  for (const group of groups) {
    if (!group || typeof group !== 'object' || Array.isArray(group) ||
        Object.keys(group).length !== 3 || !tickets.includes(group.id) || used.has(group.id) ||
        !sizes.includes(group.size) || !Number.isInteger(group.slot) ||
        group.slot < 0 || group.slot >= slots.length) throw new Error()
    used.add(group.id)
  }
  if (availability(groups).some(n => n < 0)) throw new Error()
  return groups
}

function Shortlist({ left, size }: { left: number[], size: number }) {
  return (
    <div className="shortlist" id="matches" data-testid="benefit" role="status">
      {left.some(n => n >= size) ? (
        <>
          <p>Μετά την κράτηση για {people(size)} θα μείνουν</p>
          <ul>
            {slots.map((slot, i) => left[i] >= size && (
              <li key={i}>
                <span>{slot.day} · {slot.time}</span> <strong>{seats(left[i] - size)}</strong>
              </li>
            ))}
          </ul>
        </>
      ) : <p>Καμία ώρα με αρκετές θέσεις για {people(size)}.</p>}
    </div>
  )
}

export default function Studio() {
  const [slot, setSlot] = useState(0)
  const [size, setSize] = useState(1)
  const [compare, setCompare] = useState(false)
  const [ledger, setLedger] = useState<Ledger | null>(null)
  const [warning, setWarning] = useState('')
  const canWrite = useRef(false)
  const selectedSize = useRef<HTMLButtonElement>(null)
  const listHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let raw: string | null
    try {
      raw = localStorage.getItem(storageKey)
      canWrite.current = true
    } catch {
      canWrite.current = false
      setLedger({ groups: [] })
      setWarning('Η αποθήκευση δεν είναι διαθέσιμη. Οι νέες κρατήσεις ισχύουν μόνο μέχρι την ανανέωση της σελίδας.')
      return
    }
    try {
      setLedger({ groups: raw === null ? [] : restore(raw) })
      setWarning('')
    } catch {
      setWarning('Τα αποθηκευμένα στοιχεία δεν είναι έγκυρα. Η επόμενη κράτηση θα δημιουργήσει νέα λίστα.')
      setLedger({ groups: [] })
    }
  }, [])

  useEffect(() => {
    if (!ledger?.change || !canWrite.current) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(ledger.groups))
      setWarning('')
    } catch {
      setWarning('Η αλλαγή ισχύει μόνο σε αυτή την καρτέλα. Δεν αποθηκεύτηκε.')
    }
  }, [ledger])

  const groups = ledger?.groups ?? []
  const left = availability(groups)
  const free = left[slot]
  const cents = total(size)

  function reserve() {
    if (!ledger || free < size) return
    setLedger(current => {
      if (!current || availability(current.groups)[slot] < size) return current
      const id = tickets.find(n => !current.groups.some(group => group.id === n))
      if (!id) return current
      return {
        groups: [...current.groups, { id, slot, size }],
        change: `Έγινε κράτηση για ${people(size)} · ${slots[slot].day} στις ${slots[slot].time}`,
      }
    })
    if (free - size < size) selectedSize.current?.focus()
  }

  function cancel(group: Group) {
    setLedger(current => {
      if (!current?.groups.includes(group)) return current
      return {
        groups: current.groups.filter(g => g !== group),
        cancelled: true,
        change: `Ακυρώθηκε η κράτηση για ${people(group.size)} · ${slots[group.slot].day} στις ${slots[group.slot].time}`,
      }
    })
    listHeading.current?.focus()
  }

  return (
    <main className="book" lang="el">
      <header className="masthead">
        <div className="brand">
          <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
            <path fill="#df431e" d="M1 8 33 1l5 31-31 7Z" />
            <path fill="#191912" d="m3 3 35 3-4 30L1 32Z" />
            <path fill="#f6f0dc" d="m6 28 9-21-3 20Zm8 2L24 9l-5 20Zm8 1 11-21-5 19Z" />
          </svg>
          Ίχνος
        </div>
        <span className="local">Τοπική προσομοίωση κρατήσεων</span>
      </header>

      <div className="spread">
        <div className="poster">
          <p className="dates">12 &amp; 13 Ιουνίου 2027</p>
          <h1>Εργαστήριο <span>χαρακτικής</span></h1>
          <Print />
        </div>
        <section className="planner" aria-label="Νέα κράτηση">
          <h2 id="times">Ημέρα και ώρα</h2>
          <div className="slots" role="group" aria-labelledby="times">
            {slots.map((s, i) => (
              <button key={i} className="ticket" data-testid={`slot-${i}`} data-left={left[i]}
                aria-pressed={slot === i} disabled={!left[i]} onClick={() => setSlot(i)}>
                <span className="day">{s.day}</span>
                <strong className="hour">{s.time}</strong>
                <span className="places">{left[i] ? seats(left[i]) : 'Πλήρες · 0 θέσεις'}</span>
              </button>
            ))}
          </div>
          <div className="size-head">
            <h2 id="party">Άτομα</h2>
            <button className="bonus" data-testid="bonus" aria-pressed={compare}
              onClick={() => setCompare(!compare)}>
              Πού χωράμε <span aria-hidden="true">{compare ? '−' : '+'}</span>
            </button>
          </div>
          <div className="sizes" role="group" aria-labelledby="party">
            {sizes.map(n => (
              <button key={n} ref={n === size ? selectedSize : null} data-testid={`size-${n}`}
                aria-label={people(n)} aria-pressed={size === n} onClick={() => setSize(n)}>{n}</button>
            ))}
          </div>
          {compare && <Shortlist left={left} size={size} />}
          <div className="price" aria-live="polite">
            <div className="breakdown">
              <span>{size} × {euros(price)}</span>
              <span>{size >= 3 ? `Έκπτωση 10% · −${euros(price * size - cents)}` : 'Έκπτωση 10% από 3 άτομα'}</span>
            </div>
            <div className="total">
              <span>Σύνολο</span>
              <strong data-testid="quote" data-cents={cents}>{euros(cents)}</strong>
            </div>
          </div>
          <button className="reserve" data-testid="reserve" disabled={!ledger || free < size}
            onClick={reserve}>Κράτηση για {people(size)}</button>
          <div className="feedback" role="status" aria-atomic="true">
            {ledger?.change && !ledger.cancelled && (
              <a href="#reservations">{ledger.change} · Κρατήσεις ({groups.length}) ↓</a>
            )}
          </div>
          <div className="notice" role="status">
            {!free ? 'Το τμήμα γέμισε. Για νέα κράτηση διάλεξε άλλη ώρα.' :
              free < size ? `Μόνο ${seats(free)} για ${people(size)}. Διάλεξε άλλη ώρα ή λιγότερα άτομα.` : null}
          </div>
        </section>
      </div>

      <section className="reservations" aria-labelledby="reservations">
        <h2 id="reservations" tabIndex={-1} ref={listHeading}>Οι κρατήσεις μου <span>({groups.length})</span></h2>
        {warning && <p className="warning" role="alert">{warning}</p>}
        <div className="feedback" role="status">{ledger?.cancelled && ledger.change}</div>
        {!groups.length && <p className="empty">Διάλεξε ώρα και άτομα για την πρώτη σου κράτηση.</p>}
        <ol>
          {groups.map(({ slot, size, id }, i) => (
            <li key={id} className="booking" data-testid="reservation"
              data-slot={slot} data-size={size} data-cents={total(size)}>
              <span>{slots[slot].day} · {slots[slot].time}</span>
              <span>{people(size)}</span>
              <strong>{euros(total(size))}</strong>
              <button data-testid="cancel" aria-label={`Ακύρωση κράτησης ${i + 1} για ${people(size)}`}
                onClick={() => cancel(groups[i])}>Ακύρωση</button>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
