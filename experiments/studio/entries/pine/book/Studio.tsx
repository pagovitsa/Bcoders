'use client'

import { useState } from 'react'
import { Print } from './Print'
import { euros, sessions, usePlanner } from './model'

const poster = (
  <header className="poster">
    <div className="masthead">
      <h1>Ίχνος</h1>
      <div className="imprint">
        <svg aria-hidden="true" viewBox="0 0 84 34" width="72">
          <path fill="currentColor" d="M1 21Q14 5 28 15T57 16Q70 7 83 11L81 18Q71 14 60 23T24 22Q14 16 2 28ZM2 31Q13 19 25 27T58 27Q71 17 81 22L80 26Q71 23 62 30Q44 39 22 31Q13 26 2 34Z" />
          <path fill="var(--red)" d="M26 10Q31 -2 43 1Q55 1 59 10Q47 21 26 10Z" />
        </svg>
        ΕΡΓΑΣΤΗΡΙΟ<br />ΧΑΡΑΚΤΙΚΗΣ
      </div>
    </div>
    <div className="portrait"><Print compact={false} /></div>
    <div className="panorama"><Print compact /></div>
    <p>Χαράζουμε τον γλάρο στο λινόλεουμ και τυπώνουμε με δύο μελάνια.</p>
  </header>
)

function people(n: number) {
  return n === 1 ? '1 άτομο' : `${n} άτομα`
}

function seats(n: number) {
  return n === 1 ? '1 θέση' : `${n} θέσεις`
}

function supplies(n: number) {
  return `${n} ${n === 1 ? 'πλάκα' : 'πλάκες'} · ${3 * n} φύλλα`
}

function sessionName(i: number) {
  return `${sessions[i].day} · ${sessions[i].time}`
}

export default function Studio() {
  const { slot, chooseSlot, size, chooseSize, left, quote, fits,
    reserve, cancel, bookings, warning } = usePlanner()
  const [packing, setPacking] = useState(false)
  const confirmed = bookings.reduce((sum, group) => sum + group.size, 0)
  const here = bookings.filter(group => group.slot === slot)
  const alternative = left.findIndex(count => count >= size)
  const selection = `${sessionName(slot)} · ${people(size)}`

  return (
    <main className="workshop" lang="el">
      {poster}
      <section className="planner" aria-labelledby="planner-title">
        <p className="dates">12–13 ΙΟΥΝΙΟΥ 2027</p>
        <h2 id="planner-title">Κράτηση θέσεων</h2>
        <div className="sessions" role="group" aria-label="Ημέρα και ώρα">
          {sessions.map(({ day, time }, i) => (
            <button type="button" key={i} data-testid={`slot-${i}`} data-left={left[i]}
              aria-pressed={slot === i} disabled={left[i] === 0} onClick={() => chooseSlot(i)}>
              <span>{day}</span>
              <strong>{time}</strong>
              <span>{left[i] === 0 ? 'Πλήρες · 0 θέσεις' : seats(left[i]) + ' ακόμη'}</span>
            </button>
          ))}
        </div>

        <div className="terms">
          <h3 id="party">Άτομα</h3>
          <p>{euros(2450)} / άτομο · <b>−10% για 3 ή 4</b></p>
        </div>
        <div className="sizes" role="group" aria-labelledby="party">
          {[1, 2, 3, 4].map(n => (
            <button key={n} type="button" data-testid={`size-${n}`}
              aria-pressed={n === size} aria-label={people(n)} onClick={() => chooseSize(n)}>
              {n}
            </button>
          ))}
        </div>

        <div className="summary" role="status">
          <p>{selection}</p>
          {!fits && (
            <p className="problem">
              {left[slot] === 0 ? 'Το τμήμα γέμισε.' : `Μόνο ${seats(left[slot])} για ${people(size)}.`}{' '}
              {alternative >= 0 ? `Δοκίμασε ${sessionName(alternative)}.`
                : left.some(Boolean) ? 'Διάλεξε μικρότερη ομάδα σε διαθέσιμο τμήμα.'
                : 'Όλα τα τμήματα γέμισαν. Ακύρωσε μια κράτηση για να ελευθερωθούν θέσεις.'}
            </p>
          )}
        </div>
        <div className="order">
          <div>
            <span>{size >= 3 ? 'Σύνολο με −10%' : 'Σύνολο'}</span>
            <strong data-testid="quote" data-cents={quote}>{euros(quote)}</strong>
          </div>
          <button type="button" data-testid="reserve" disabled={!fits} onClick={reserve}>
            Κράτηση ομάδας
          </button>
        </div>
        <p role="status" className="receipt">
          {here.length > 0 && `Κρατήσεις στο τμήμα · ${here.length} για ${people(here.reduce((sum, group) => sum + group.size, 0))} συνολικά.`}
        </p>
        {warning && <p role="alert" className="problem">{warning}</p>}

        <button type="button" className="packing" data-testid="bonus" aria-pressed={packing}
          aria-expanded={packing} onClick={() => setPacking(open => !open)}>
          Πλάνο υλικών <span aria-hidden="true">{packing ? '−' : '+'}</span>
        </button>
        {packing && (
          <div className="materials" data-testid="benefit" aria-live="polite">
            <p>Για κάθε άτομο ετοίμασε μία πλάκα χάραξης και τρία φύλλα χαρτιού.</p>
            <div className="packed">
              <p>Για τις καταχωρισμένες ομάδες και των δύο ημερών ({people(confirmed)})</p>
              <strong>{supplies(confirmed)}</strong>
            </div>
            {fits ? (
              <>
                <p>Εκτίμηση για μία ακόμη ομάδα ({selection})</p>
                <strong>{supplies(size)}</strong>
                <p>Αν γίνει η νέα κράτηση, θα χρειαστείς συνολικά <b>{supplies(confirmed + size)}</b>.</p>
              </>
            ) : <p>Χωρίς επιπλέον υλικά. Η ομάδα δεν χωράει ({selection}).</p>}
          </div>
        )}

        <section className="ledger" aria-labelledby="groups">
          <h3 id="groups" aria-live="polite">Οι κρατήσεις μου ({bookings.length})</h3>
          <p>Τοπική προσομοίωση χωρίς χρέωση.</p>
          {bookings.map(booking => (
            <div className="group" key={booking.id} data-testid="reservation"
              data-slot={booking.slot} data-size={booking.size} data-cents={booking.cents}>
              <div>
                <b>{sessionName(booking.slot)}</b>
                <p>№ {booking.id} · {people(booking.size)} · {euros(booking.cents)}</p>
              </div>
              <button type="button" data-testid="cancel" aria-label={`Ακύρωση κράτησης ${booking.id}`}
                onClick={() => cancel(booking.id)}>Ακύρωση</button>
            </div>
          ))}
        </section>
      </section>
    </main>
  )
}
