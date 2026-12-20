'use client'

import { useRef, useState } from 'react'
import { useBookings, cost, money } from './model'
import { Press, Allocation } from './Press'

const days = ['Σάββατο 12', 'Κυριακή 13']
const times = ['10:00', '14:00']
const sessions = days.flatMap(day => times.map(time => ({ day, time })))

function when(slot: number) {
  const { day, time } = sessions[slot]
  return `${day} Ιουνίου, ${time}`
}

function people(size: number) {
  return size === 1 ? '1 άτομο' : `${size} άτομα`
}

function seats(count: number) {
  return count === 1 ? '1 θέση' : `${count} θέσεις`
}

export default function Studio() {
  const { rows, left, reserve, cancel, warning } = useBookings()
  const [slot, setSlot] = useState(0)
  const [size, setSize] = useState(1)
  const [allocation, setAllocation] = useState(false)
  const [added, setAdded] = useState('')
  const [removed, setRemoved] = useState('')
  const listHeading = useRef<HTMLHeadingElement>(null)
  const price = cost(size)
  const saving = cost(1) * size - price
  const remaining = left[slot]
  const fits = size <= remaining

  function book() {
    if (!fits) return
    reserve(slot, size)
    setAdded(`Καταχωρίστηκε κράτηση για ${people(size)} · ${when(slot)}.`)
    setRemoved('')
  }

  function release(index: number) {
    const row = rows[index]
    cancel(index)
    setRemoved(`Ακυρώθηκε η κράτηση για ${people(row.size)} · ${when(row.slot)}.`)
    setAdded('')
    listHeading.current?.focus()
  }

  return (
    <main className="printshop" lang="el">
      <header className="edition">
        <strong>12–13 Ιουνίου 2027</strong>
        <span>Τοπική προσομοίωση</span>
      </header>
      <div className="spread">
        <div className="poster">
          <div>
            <h1>Ίχνος</h1>
            <p>Εργαστήριο χαρακτικής</p>
          </div>
          <div className="woodcut">
            <Press slot={slot} size={size} />
          </div>
        </div>

        <section className="planner" aria-label="Κράτηση θέσεων">
          <h2>Ημέρα και ώρα</h2>
          <div className="sessions" role="group" aria-label="Διαθέσιμες ώρες">
            {sessions.map(({ day, time }, index) => (
              <button key={index} data-testid={`slot-${index}`} data-left={left[index]}
                aria-pressed={slot === index} disabled={!left[index]}
                onClick={() => { setSlot(index); setAdded('') }}>
                <span>{day}</span>
                <strong>{time}</strong>
                <span>{seats(left[index])}{!left[index] && ' · Πλήρες'}</span>
              </button>
            ))}
          </div>

          <div className="size-title">
            <h2>Άτομα</h2>
            <span>{money(cost(1))} / άτομο</span>
          </div>
          <div className="sizes" role="group" aria-label="Αριθμός ατόμων">
            {[1, 2, 3, 4].map(count => (
              <button key={count} data-testid={`size-${count}`} aria-pressed={size === count}
                aria-label={people(count)} onClick={() => { setSize(count); setAdded('') }}>
                {count}
              </button>
            ))}
          </div>

          <div className="amount" aria-live="polite">
            <div>
              <strong>Σύνολο ομάδας</strong>
              <p>{saving ? `Με έκπτωση 10% (−${money(saving)})` : 'Έκπτωση 10% για 3 ή 4 άτομα'}</p>
            </div>
            <strong data-testid="quote" data-cents={price}>{money(price)}</strong>
          </div>
          <button className="reserve" data-testid="reserve" disabled={!fits}
            aria-describedby="availability" onClick={book}>
            Κράτηση για {people(size)}
          </button>
          <div className="availability" id="availability" role="status">
            {added && <p>{added}</p>}
            {warning && <p>{warning}</p>}
            {fits ? `Με την επόμενη κράτηση θα ${remaining - size === 1 ? 'μείνει' : 'μείνουν'} ${seats(remaining - size)}.`
              : remaining ? `Μόνο ${seats(remaining)} για ${people(size)}. Άλλαξε ώρα ή αριθμό ατόμων.`
              : 'Το τμήμα είναι πλήρες. Επίλεξε άλλη ώρα ή ακύρωσε μια κράτηση.'}
          </div>
          <button className="allocate" data-testid="bonus" aria-pressed={allocation}
            onClick={() => setAllocation(show => !show)}>
            Κατανομή ομάδων <span aria-hidden="true">{allocation ? '−' : '+'}</span>
          </button>
          {allocation && <Allocation left={left} size={size} />}
        </section>
      </div>

      <section className="register" aria-label="Κρατήσεις">
        <h2 ref={listHeading} tabIndex={-1}>Κρατήσεις ({rows.length})</h2>
        <p role="status">{removed}</p>
        {removed && warning && <p>{warning}</p>}
        {rows.length === 0 && <p>Δεν έχει καταχωριστεί ακόμη κράτηση.</p>}
        <ol>
          {rows.map((row, index) => (
            <li key={index} data-testid="reservation" data-slot={row.slot}
              data-size={row.size} data-cents={cost(row.size)}>
              <strong>{when(row.slot)}</strong>
              <span>{people(row.size)}</span>
              <b>{money(cost(row.size))}</b>
              <button data-testid="cancel" onClick={() => release(index)}
                aria-label={`Ακύρωση κράτησης ${index + 1} για ${people(row.size)}, ${when(row.slot)}`}>
                Ακύρωση
              </button>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
