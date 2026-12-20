"use client"

import { useEffect, useRef, useState } from "react"
import Chart, { weekdays } from "./Chart"

const venues = [
  { name: "Ναυτικό", bit: 1, then: [40, 50, 0, 60, 80, 110, 90], now: [60, 45, 30, 55, 95, 120, 100] },
  { name: "Φωτογραφίας", bit: 2, then: [0, 20, 30, 40, 60, 75, 55], now: [0, 40, 35, 45, 50, 65, 80] },
  { name: "Κεραμικής", bit: 4, then: [0, 0, 0, 0, 0, 0, 0], now: [0, 0, 25, 25, 35, 60, 45] },
]
const ranges = [
  { name: "Όλη η εβδομάδα", days: [0, 1, 2, 3, 4, 5, 6] },
  { name: "Καθημερινές", days: [0, 1, 2, 3, 4] },
  { name: "Σαββατοκύριακο", days: [5, 6] },
]
const key = "r04-moss-flow"

function isScope(value: unknown): value is [number, number] {
  return Array.isArray(value) && value.length === 2 &&
    Number.isInteger(value[0]) && value[0] >= 1 && value[0] <= 7 &&
    Number.isInteger(value[1]) && value[1] >= 0 && value[1] <= 2
}

function percentage(value: number) {
  const sign = value > 0 ? "+" : value < 0 ? "−" : ""
  return sign + (Math.abs(value) / 10).toFixed(1).replace(".", ",") + "%"
}

function busiest<T extends { now: number }>(rows: T[]) {
  return rows.reduce((best, row) => row.now > best.now ? row : best)
}

export default function Studio() {
  const [[mask, range], setScope] = useState<[number, number]>([7, 0])
  const [focus, select] = useState(0)
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState("")
  const storage = useRef<"initial" | "ready" | "blocked">("initial")

  useEffect(() => {
    if (storage.current !== "initial") return
    let raw: string | null
    try {
      raw = localStorage.getItem(key)
      storage.current = "ready"
    } catch {
      storage.current = "blocked"
      setNotice("Αδυναμία ανάγνωσης. Τα φίλτρα ισχύουν μόνο μέχρι την ανανέωση της σελίδας.")
      return
    }
    if (raw === null) return
    try {
      const saved: unknown = JSON.parse(raw)
      if (isScope(saved)) {
        setScope(saved)
        select(ranges[saved[1]].days[0])
        return
      }
    } catch {
      // Το περιεχόμενο ήταν αναγνώσιμο αλλά το JSON ήταν άκυρο.
    }
    setNotice("Τα αποθηκευμένα φίλτρα ήταν άκυρα. Εμφανίζονται όλα τα μουσεία και οι ημέρες.")
  }, [])

  function change(nextMask: number, nextRange: number) {
    if (!nextMask || (mask === nextMask && nextRange === range)) return
    const next: [number, number] = [nextMask, nextRange]
    setScope(next)
    if (nextRange !== range) select(ranges[nextRange].days[0])
    if (storage.current !== "ready") return
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setNotice("")
    } catch {
      setNotice("Τα νέα φίλτρα ισχύουν, αλλά δεν αποθηκεύτηκαν στη συσκευή.")
    }
  }

  const selected = venues.filter(venue => mask & venue.bit)
  const visits = (day: number) => selected.map(venue => ({
    day, name: venue.name, now: venue.now[day], then: venue.then[day],
  }))
  const series = ranges[range].days.map(day => ({
    day,
    now: selected.reduce((sum, venue) => sum + venue.now[day], 0),
    then: selected.reduce((sum, venue) => sum + venue.then[day], 0),
  }))
  const total = series.reduce((sum, row) => sum + row.now, 0)
  const prior = series.reduce((sum, row) => sum + row.then, 0)
  const delta = prior ? Math.round(1000 * (total - prior) / prior) : "na"
  const peak = busiest(series)
  const detail = series.find(row => row.day === focus)!
  const breakdown = visits(focus)
  const candidates = ranges[range].days.flatMap(visits)
  const shift = busiest(candidates)
  const local = busiest(breakdown)
  const tied = candidates.filter(row => row.now === shift.now).length > 1

  return (
    <main className="flow">
      <header className="mast">
        <h1>Ροή</h1>
        <p>Δίκτυο μουσείων · Εβδομαδιαίο δελτίο επισκεψιμότητας</p>
      </header>
      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="filters">
        <div className="venues" role="group" aria-label="Μουσεία">
          <span>Μουσεία</span>
          {venues.map(({ bit, name }, id) => (
            <button type="button" key={bit} data-testid={`venue-${id}`}
              aria-pressed={Boolean(mask & bit)} aria-disabled={mask === bit}
              onClick={() => change(mask ^ bit, range)}>{name}</button>
          ))}
        </div>
        <div className="ranges" role="group" aria-label="Ημέρες">
          <span>Ημέρες</span>
          {ranges.map(({ name }, id) => (
            <button type="button" key={id} data-testid={`range-${id}`}
              aria-pressed={id === range} onClick={() => change(mask, id)}>{name}</button>
          ))}
        </div>
      </div>
      <dl className="metrics" aria-live="polite">
        <div><dt>Αυτή την εβδομάδα</dt><dd data-testid="total" data-value={total}>{total}</dd></div>
        <div><dt>Προηγούμενη</dt><dd data-testid="prior" data-value={prior}>{prior}</dd></div>
        <div>
          <dt>Μεταβολή</dt>
          <dd data-testid="delta" data-value={delta}>
            {delta === "na" ? <small>Χωρίς ποσοστό λόγω μηδενικής βάσης</small> : percentage(delta)}
          </dd>
        </div>
        <div>
          <dt>Ημέρα αιχμής</dt>
          <dd data-testid="peak" data-value={peak.day}>{weekdays[peak.day]}</dd>
        </div>
      </dl>
      <div className="report">
        <Chart series={series} focus={focus} select={select} />
        <aside className="detail" aria-label="Ανάλυση ημέρας">
          <h2>{weekdays[focus]}</h2>
          <table aria-label={`Επισκέπτες ανά μουσείο, ${weekdays[focus]}`}>
            <thead>
              <tr><th scope="col">Μουσείο</th><th scope="col">Τώρα</th><th scope="col">Πριν</th></tr>
            </thead>
            <tbody>
              {breakdown.map(row => (
                <tr key={row.name}><th scope="row">{row.name}</th><td>{row.now}</td><td>{row.then}</td></tr>
              ))}
            </tbody>
            <tfoot aria-live="polite">
              <tr>
                <th scope="row">Σύνολο</th>
                <td data-testid="now" data-value={detail.now}>{detail.now}</td>
                <td data-testid="then" data-value={detail.then}>{detail.then}</td>
              </tr>
            </tfoot>
          </table>
          <button type="button" className="shiftToggle" data-testid="bonus" aria-pressed={open}
            aria-expanded={open} onClick={() => setOpen(!open)}>Πρόταση για επιπλέον βάρδια</button>
          {open && (
            <section className="shift" data-testid="benefit" aria-live="polite">
              <h3>{weekdays[shift.day]} · {shift.name}</h3>
              <p>Από τις {total} επισκέψεις της περιόδου, η μεγαλύτερη ημερήσια προσέλευση σε ένα μουσείο
                {" "}ήταν <strong>{shift.now} επισκέπτες</strong> έναντι {shift.then} την ίδια μέρα μια εβδομάδα πριν.</p>
              {shift.day === focus ? (
                <p>Η ημέρα που επέλεξες έχει προτεραιότητα για την ενίσχυση της υποδοχής.</p>
              ) : (
                <p><strong>{weekdays[focus]} · {local.name}</strong> {local.now} επισκέπτες,
                  {" "}{local.now === shift.now ? "ίση προτεραιότητα." : `${shift.now - local.now} λιγότεροι από την αιχμή.`}</p>
              )}
              <small>{tied && "Σε ισοπαλία προηγείται η πρώτη ημέρα και μετά η σειρά των μουσείων. "}
                Δεν γνωρίζουμε τις ωριαίες αφίξεις ή το διαθέσιμο προσωπικό. Έλεγξέ τα πριν ορίσεις βάρδια.</small>
            </section>
          )}
        </aside>
      </div>
    </main>
  )
}
