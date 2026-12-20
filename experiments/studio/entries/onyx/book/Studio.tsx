'use client'

import { useEffect, useRef, useState } from 'react'
import Groups from './Groups'

type Group = { slot: number, size: number }
type Ledger = { rows: Group[], changed: boolean, confirmed?: Group }
const key = 'onyx.book.v1'
const capacity = [4, 2, 0, 5]
const days = ['Σάββατο 12/6', 'Κυριακή 13/6']
const sessions = capacity.map((_, i) => {
  const day = days[Math.floor(i / 2)]
  const time = i % 2 ? '14:00' : '10:00'
  return { day, time, label: day + ' · ' + time }
})

const quote = (size: number) => size * (size >= 3 ? 2205 : 2450)
const euros = (cents: number) => (cents / 100).toFixed(2).replace('.', ',') + ' €'
const people = (n: number) => n + (n === 1 ? ' άτομο' : ' άτομα')
const seats = (n: number) => n + (n === 1 ? ' θέση' : ' θέσεις')

function remaining(rows: Group[], slot: number) {
  return rows.reduce((left, row) => row.slot === slot ? left - row.size : left, capacity[slot])
}

function decode(raw: string | null): Group[] | null {
  if (raw === null) return []
  try {
    const rows: unknown = JSON.parse(raw)
    if (!Array.isArray(rows) || rows.length > 11) return null
    const left = [...capacity]
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row) || Object.keys(row).length !== 2) return null
      const { slot, size } = row
      if (!Number.isInteger(slot) || slot < 0 || slot >= left.length) return null
      if (!Number.isInteger(size) || size < 1 || size > 4 || size > left[slot]) return null
      left[slot] -= size
    }
    return rows
  } catch {
    return null
  }
}

const swallow = (
  <svg className="print" viewBox="0 0 480 420" aria-hidden="true" fill="currentColor">
    <defs>
      <pattern id="grain" width="7" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)">
        <circle cx="2" cy="2" r="1.1" fill="var(--paper)" />
      </pattern>
      <path id="cross" fill="none" stroke="currentColor" strokeWidth="1.4"
        d="M-14 0H14 M0 -14V14 M8 0a8 8 0 1 1-16 0a8 8 0 1 1 16 0" />
    </defs>
    <use href="#cross" x="16" y="16" /><use href="#cross" x="464" y="16" />
    <use href="#cross" x="16" y="404" /><use href="#cross" x="464" y="404" />
    <circle cx="279" cy="191" r="154" fill="var(--red)" />
    <circle cx="272" cy="195" r="155" fill="url(#grain)" />
    <path d="M29 135l83 17-64-17 42 13z M76 92l52 24-37-15z M22 190l117-5-81 9z
      M359 279l84-42-53 30z M380 294l82-37-44 24z M41 336l74-37-42 26z" />
    <path d="M182 212Q116 150 54 20Q207 51 272 109L316 169L241 229Z" />
    <path fill="var(--paper)" d="M69 31Q177 72 225 119L167 77Z M80 49L207 149L119 85Z
      M97 72Q188 154 211 183L143 118Z M114 106L184 185L145 146Z M157 61L235 105L207 85Z
      M187 81L268 142L231 117Z M149 135L190 196L164 164Z M219 123L245 153L233 145Z" />
    <path d="M13 232Q106 224 173 208Q253 156 322 148Q356 101 408 129L465 124L410 148
      Q365 218 198 247L41 353Q95 289 142 246Q91 235 13 232Z" />
    <path fill="var(--paper)" d="M361 167Q327 207 215 235L278 209L215 222Q309 188 343 159L375 144Z
      M404 133L435 129L412 134Z M68 231L165 219L139 226Z M73 320L173 243L136 267Z
      M170 225L219 207L204 215Z M338 146Q356 124 389 129L366 130Z" />
    <circle cx="382" cy="135" r="5" fill="var(--paper)" />
    <circle cx="384" cy="135" r="2.7" />
    <path d="M260 184Q317 184 332 223Q373 309 361 410Q303 359 256 298L218 223Z" />
    <path fill="var(--paper)" d="M355 392L312 265L335 316Z M338 371L283 258L303 311Z
      M307 332L260 250L271 280Z M277 305L245 244L254 269Z M355 354L334 251L346 291Z
      M316 259L301 221L307 246Z M297 246L270 212L283 235Z M265 231L250 217L257 227Z" />
    <path d="M8 371Q110 369 223 288Q152 357 8 371 M52 390Q163 361 228 318Q159 374 52 390
      M144 397L255 343L217 367Z M223 395L279 359L267 371Z M407 367L468 331L443 350Z" />
  </svg>
)

export default function Studio() {
  const [slot, setSlot] = useState(0)
  const [size, setSize] = useState(1)
  const [ledger, setLedger] = useState<Ledger | null>(null)
  const [temporary, setTemporary] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const bookings = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let raw = null
    try { raw = localStorage.getItem(key) } catch { setTemporary(true) }
    const rows = decode(raw)
    setInvalid(rows === null)
    setLedger({ rows: rows ?? [], changed: false })
  }, [])

  useEffect(() => {
    if (!ledger?.changed || temporary) return
    try { localStorage.setItem(key, JSON.stringify(ledger.rows)) }
    catch { setTemporary(true) }
  }, [ledger, temporary])

  function reserve() {
    setLedger(current => {
      if (!current || remaining(current.rows, slot) < size) return current
      const confirmed = { slot, size }
      return { rows: [...current.rows, confirmed], changed: true, confirmed }
    })
  }
  function cancel(group: Group) {
    bookings.current?.focus()
    setLedger(current => current && {
      rows: current.rows.filter(row => row !== group), changed: true
    })
  }

  const rows = ledger?.rows ?? []
  const confirmed = ledger?.confirmed
  const slots = sessions.map((session, i) => ({ ...session, left: remaining(rows, i) }))
  const { left, label } = slots[slot]
  const reason = !ledger ? 'Ανάκτηση κρατήσεων…'
    : !left ? 'Η ώρα έχει συμπληρωθεί. Διάλεξε άλλη ώρα.'
    : left < size ? 'Για νέα κράτηση χρειάζονται ' + seats(size) + '. ' + (left === 1 ? 'Απομένει ' : 'Απομένουν ') + seats(left) + '.'
    : ''

  return (
    <main className="workshop" lang="el">
      <header className="poster">
        <div>
          <p>Εργαστήριο χαρακτικής</p>
          <h1>Ίχνος</h1>
        </div>
        {swallow}
        <div className="date"><b>12–13</b> Ιουνίου 2027</div>
      </header>
      <section className="desk" aria-labelledby="title">
        <div className="heading">
          <h2 id="title">Κράτηση θέσεων</h2>
          <small>Τοπική προσομοίωση</small>
        </div>
        <h3 id="hours">Ημέρα και ώρα</h3>
        <div className="times" role="group" aria-labelledby="hours">
          {slots.map(({ day, time, left }, i) => (
            <button key={i} data-testid={'slot-' + i} data-left={left} aria-pressed={i === slot}
              disabled={!left} onClick={() => setSlot(i)}>
              <span>{day}</span>
              <b>{time}</b>
              <span>{seats(left)}{!left && <small> · Πλήρες</small>}</span>
            </button>
          ))}
        </div>
        <div className="heading">
          <h3 id="size">Άτομα</h3>
          <span>24,50 € ανά άτομο</span>
        </div>
        <div className="sizes" role="group" aria-labelledby="size">
          {[1, 2, 3, 4].map(n => (
            <button key={n} data-testid={'size-' + n} aria-label={people(n)}
              aria-pressed={size === n} onClick={() => setSize(n)}>{n}</button>
          ))}
        </div>
        <div className="receipt" aria-live="polite">
          <div>
            <strong>{label} · {people(size)}</strong>
            <p>{size >= 3 ? 'Έκπτωση 10% για όλους · −' + euros(2450 * size - quote(size))
              : 'Έκπτωση 10% για 3 ή 4 άτομα'}</p>
          </div>
          <div>Σύνολο <b data-testid="quote" data-cents={quote(size)}>{euros(quote(size))}</b></div>
        </div>
        <button className="reserve" data-testid="reserve" disabled={!!reason}
          aria-describedby="reason" onClick={reserve}>Κράτηση για {people(size)} <span aria-hidden="true">→</span></button>
        <p className="confirmation" role="status">
          {confirmed && <>
            <strong>Καταχωρίστηκε η κράτηση {rows.length}.</strong>{' '}
            {sessions[confirmed.slot].label} · {people(confirmed.size)}
          </>}
        </p>
        <p id="reason" role="status">{reason}</p>
        {temporary && <p role="alert">Δεν είναι δυνατή η αποθήκευση. Οι αλλαγές ισχύουν μέχρι την ανανέωση.</p>}
        {invalid && !ledger?.changed && <p role="alert">Άκυρα δεδομένα. Η επόμενη κράτηση θα ξεκινήσει νέα λίστα.</p>}
        <Groups size={size} slots={slots} quote={quote} />
        <section className="ledger" aria-labelledby="bookings">
          <h3 id="bookings" ref={bookings} tabIndex={-1} aria-live="polite">Κρατήσεις ομάδων ({rows.length})</h3>
          {ledger && !rows.length ? <p>Δεν έχει καταχωριστεί καμία ομάδα.</p> : null}
          <ol>
            {rows.map((group, i) => (
              <li key={i} data-testid="reservation" data-slot={group.slot} data-size={group.size}
                data-cents={quote(group.size)}>
                <div>
                  <strong>{i + 1}. {slots[group.slot].label}</strong>
                  <p>{people(group.size)} · {euros(quote(group.size))}</p>
                </div>
                <button data-testid="cancel" aria-label={'Ακύρωση κράτησης ' + (i + 1) + ' · ' + slots[group.slot].label + ' · ' + people(group.size)}
                  onClick={() => cancel(group)}>Ακύρωση</button>
              </li>
            ))}
          </ol>
        </section>
      </section>
    </main>
  )
}
