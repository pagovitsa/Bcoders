"use client"

import { useEffect, useRef, useState } from "react"
import { Chart } from "./Art"
import { Extra } from "./Extra"

export type Venue = { name: string; now: number[]; then: number[] }
export type Point = { day: number; label: string; now: number; then: number }

const museums: Venue[] = [
  { name: "Ναυτικό", then: [40, 50, 0, 60, 80, 110, 90], now: [60, 45, 30, 55, 95, 120, 100] },
  { name: "Φωτογραφίας", then: [0, 20, 30, 40, 60, 75, 55], now: [0, 40, 35, 45, 50, 65, 80] },
  { name: "Κεραμικής", then: [0, 0, 0, 0, 0, 0, 0], now: [0, 0, 25, 25, 35, 60, 45] },
]
const days = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"]
const shortDays = ["Δευ", "Τρί", "Τετ", "Πέμ", "Παρ", "Σάβ", "Κυρ"]
const ranges = [
  { label: "Όλη η εβδομάδα", days: [0, 1, 2, 3, 4, 5, 6] },
  { label: "Δευ–Παρ", days: [0, 1, 2, 3, 4] },
  { label: "Σαββατοκύριακο", days: [5, 6] },
]
const storageKey = "r04-dune-flow"

function isSelection(value: unknown): value is [number, number] {
  if (!Array.isArray(value) || value.length !== 2) return false
  const [mask, range] = value
  return Number.isInteger(mask) && mask >= 1 && mask <= 7 &&
    Number.isInteger(range) && range >= 0 && range < ranges.length
}

function insight(points: Point[]) {
  const lifts = points.map(p => p.now - p.then)
  const biggest = Math.max(...lifts)
  const leaders = points.filter((_, i) => lifts[i] === biggest)
  const when = leaders.map(({ day, label }) => {
    const article = day === 5 ? "το" : day === 0 ? "τη" : "την"
    return article + " " + label
  })
  return "Στην επιλεγμένη περίοδο, η μεγαλύτερη αύξηση καταγράφηκε " + when.join(" και ") +
    " (+" + biggest + " επισκέπτες" + (leaders.length > 1 ? " ανά ημέρα" : "") + ")."
}

function difference({ now, then }: Point) {
  if (now === then) return now ? "Ίδιος αριθμός επισκεπτών" : "Καμία επίσκεψη και τις δύο εβδομάδες"
  return Math.abs(now - then) + (now > then ? " περισσότεροι" : " λιγότεροι") + " επισκέπτες"
}

export default function Studio() {
  const [[mask, range], setSelection] = useState<[number, number]>([7, 0])
  const [selected, setSelected] = useState(0)
  const [warning, setWarning] = useState("")
  const [feedback, setFeedback] = useState("")
  const storage = useRef<Storage | null>(null)
  const readStarted = useRef(false)

  useEffect(() => {
    if (readStarted.current) return
    readStarted.current = true
    let raw: string | null
    try {
      const local = window.localStorage
      raw = local.getItem(storageKey)
      storage.current = local
    } catch {
      setWarning("Δεν ήταν δυνατή η ανάγνωση των φίλτρων. Οι αλλαγές ισχύουν μόνο μέχρι την ανανέωση της σελίδας.")
      return
    }
    if (raw === null) return
    try {
      const saved: unknown = JSON.parse(raw)
      if (isSelection(saved)) {
        setSelection(saved)
        setSelected(ranges[saved[1]].days[0])
      }
    } catch {
      // Keep the full default selection until the user changes a filter.
    }
  }, [])

  function choose(nextMask: number, nextRange: number) {
    if (!nextMask) {
      setFeedback("Κράτησε τουλάχιστον ένα μουσείο στην επιλογή.")
      return
    }
    setFeedback("")
    if (mask === nextMask && range === nextRange) return
    const next: [number, number] = [nextMask, nextRange]
    setSelection(next)
    if (range !== nextRange) setSelected(ranges[nextRange].days[0])
    if (!storage.current) return
    try {
      storage.current.setItem(storageKey, JSON.stringify(next))
      setWarning("")
    } catch {
      setWarning("Τα νέα φίλτρα εφαρμόστηκαν αλλά δεν αποθηκεύτηκαν στη συσκευή.")
    }
  }

  const venues = museums.filter((_, i) => mask & (1 << i))
  const points: Point[] = ranges[range].days.map(day => ({
    day, label: days[day],
    now: venues.reduce((sum, v) => sum + v.now[day], 0),
    then: venues.reduce((sum, v) => sum + v.then[day], 0),
  }))
  const total = points.reduce((sum, p) => sum + p.now, 0)
  const prior = points.reduce((sum, p) => sum + p.then, 0)
  const delta = prior ? Math.round(1000 * (total - prior) / prior) : null
  const peak = points.reduce((best, p) => p.now > best.now ? p : best)
  const peakDays = points.filter(p => p.now === peak.now)
  const current = points.find(p => p.day === selected) ?? points[0]

  return (
    <main className="flow">
      <header className="masthead">
        <p className="kicker">Δίκτυο μουσείων <span>Έρευνα κοινού</span></p>
        <h1>Ροή επισκεπτών</h1>
        <p className="deck">Σύγκριση δύο διαδοχικών εβδομάδων, ημέρα προς ημέρα.</p>
      </header>

      <div className="filters">
        <div className="filter venues" role="group" aria-label="Μουσεία">
          <span className="filter-label">Μουσεία</span>
          <div className="options">
            {museums.map(({ name }, i) => (
              <button key={name} data-testid={"venue-" + i} aria-pressed={Boolean(mask & (1 << i))}
                onClick={() => choose(mask ^ (1 << i), range)}>
                <span className="check" aria-hidden="true">{mask & (1 << i) ? "✓" : ""}</span>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="filter ranges" role="group" aria-label="Ημέρες">
          <span className="filter-label">Ημέρες</span>
          <div className="options">
            {ranges.map(({ label }, i) => (
              <button key={label} data-testid={"range-" + i} aria-pressed={range === i}
                onClick={() => choose(mask, i)}>{label}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="messages" role="status">
        {feedback && <p>{feedback}</p>}
        {warning && <p>{warning}</p>}
      </div>

      <dl className="totals" aria-label="Επισκέπτες στις επιλεγμένες ημέρες" aria-live="polite">
        <div className="total">
          <dt>Αυτή την εβδομάδα</dt>
          <dd data-testid="total" data-value={total}>{total.toLocaleString("el-GR")}</dd>
        </div>
        <div className="prior">
          <dt>Την προηγούμενη</dt>
          <dd data-testid="prior" data-value={prior}>{prior.toLocaleString("el-GR")}</dd>
        </div>
        <div className="delta">
          <dt>Μεταβολή</dt>
          <dd data-testid="delta" data-value={delta ?? "na"}>
            {delta === null
              ? <small>Δεν ορίζεται ποσοστό με μηδέν επισκέπτες την προηγούμενη εβδομάδα.</small>
              : (delta > 0 ? "+" : "") + (delta / 10).toFixed(1).replace(".", ",") + "%"}
          </dd>
        </div>
        <div className="peak">
          <dt>Ημέρα αιχμής</dt>
          <dd data-testid="peak" data-value={peak.day}>{peak.label}</dd>
        </div>
      </dl>

      <figure className="plot">
        <figcaption className="plot-heading">
          <h2>Επισκέπτες ανά ημέρα</h2>
          <div className="legend">
            <span><i className="swatch-now" />Αυτή την εβδομάδα</span>
            <span><i className="swatch-then" />Την προηγούμενη</span>
          </div>
        </figcaption>
        <Chart points={points} selected={selected} />
        <p className="insight">
          {peakDays.length > 1 && (
            <strong>{peakDays.map(p => p.label).join(" και ")} μοιράζονται την κορυφή με {peak.now} επισκέπτες ανά ημέρα. </strong>
          )}
          {insight(points)}
        </p>
      </figure>

      <section className="days" aria-label="Ανάλυση ημέρας">
        <div className="day-buttons" role="group" aria-label="Επιλογή ημέρας">
          {points.map(({ day, label, now }) => (
            <button key={day} data-testid={"day-" + day} data-value={now} aria-pressed={day === selected}
              aria-description={label + ", " + now + " επισκέπτες"} onClick={() => setSelected(day)}>
              <span>{shortDays[day]}</span>{" "}<strong>{now}</strong>
            </button>
          ))}
        </div>
        <div className="detail" aria-live="polite">
          <h2>{current.label}</h2>
          <dl>
            <div>
              <dt>Αυτή την εβδομάδα</dt>
              <dd data-testid="now" data-value={current.now}>{current.now}</dd>
            </div>
            <div>
              <dt>Την προηγούμενη</dt>
              <dd data-testid="then" data-value={current.then}>{current.then}</dd>
            </div>
          </dl>
          <p className="difference">{difference(current)}</p>
        </div>
      </section>
      <Extra venues={venues} points={points} selected={selected} />
    </main>
  )
}
