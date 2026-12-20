"use client"

import Emblem from "./Emblem"
import Plot from "./Plot"
import { useStored } from "./stored"
import { useState } from "react"

const museums = [
  { name: "Ναυτικό", before: [40, 50, 0, 60, 80, 110, 90], after: [60, 45, 30, 55, 95, 120, 100] },
  { name: "Φωτογραφίας", before: [0, 20, 30, 40, 60, 75, 55], after: [0, 40, 35, 45, 50, 65, 80] },
  { name: "Κεραμικής", before: [0, 0, 0, 0, 0, 0, 0], after: [0, 0, 25, 25, 35, 60, 45] },
]
const weekdays = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"]
const ranges = [
  { name: "Εβδομάδα", days: [0, 1, 2, 3, 4, 5, 6] },
  { name: "Δευτέρα έως Παρασκευή", days: [0, 1, 2, 3, 4] },
  { name: "Σαββατοκύριακο", days: [5, 6] },
]

const initial: number[] = [7, 0]
function valid(raw: unknown): raw is number[] {
  return Array.isArray(raw) && raw.length === 2 &&
    Number.isInteger(raw[0]) && raw[0] >= 1 && raw[0] <= 7 &&
    Number.isInteger(raw[1]) && raw[1] >= 0 && raw[1] <= 2
}

function signed(value: number, precision = 0) {
  const sign = value > 0 ? "+" : value < 0 ? "−" : ""
  return sign + Math.abs(value).toFixed(precision).replace(".", ",")
}

function museumName(name: string) {
  return name === "Ναυτικό" ? "Ναυτικό Μουσείο" : "Μουσείο " + name
}

export default function Studio() {
  const [selection, save, warning] = useStored(initial, valid)
  const [mask, rangeIndex] = selection
  const [day, selectDay] = useState<number | null>(null)
  const [staffing, setStaffing] = useState(false)
  const active = museums.filter((_, i) => mask & (1 << i))
  const range = ranges[rangeIndex]
  const series = range.days.map(id => ({
    id, name: weekdays[id],
    current: active.reduce((sum, m) => sum + m.after[id], 0),
    prior: active.reduce((sum, m) => sum + m.before[id], 0),
  }))
  const detail = series.find(row => row.id === day) ?? series[0]
  const total = series.reduce((sum, row) => sum + row.current, 0)
  const prior = series.reduce((sum, row) => sum + row.prior, 0)
  const delta = prior ? Math.round(1000 * (total - prior) / prior) : "na"
  const peak = series.reduce((a, b) => b.current > a.current ? b : a)
  const ties = series.filter(d => d.id !== peak.id && d.current === peak.current)
  const increases = range.days.flatMap(id => active.map(m => ({
    id, museum: m.name, before: m.before[id], after: m.after[id],
    growth: m.after[id] - m.before[id],
  }))).filter(s => s.growth > 0).sort((a, b) => b.growth - a.growth)
  const shifts = increases.slice(0, 2)
  const priority = increases.find(s => s.id === detail.id)
  const ceramics = mask & 4 ? range.days.reduce((sum, id) => sum + museums[2].after[id], 0) : 0
  const fastest = series.reduce((a, b) => b.current - b.prior > a.current - a.prior ? b : a)

  return (
    <main className="paper">
      <header className="masthead">
        <Emblem />
        <h1>Ροή</h1>
        <p>Δίκτυο μουσείων<br />Εβδομαδιαίο δελτίο επισκεψιμότητας</p>
        <button type="button" className="staff-toggle" data-testid="bonus"
          aria-pressed={staffing} onClick={() => setStaffing(!staffing)}>
          {staffing ? "Κλείσιμο προτάσεων" : "Πού χρειάζεται προσωπικό;"}
        </button>
      </header>

      <div className="filters">
        <div className="venues" role="group" aria-label="Μουσεία">
          {museums.map((m, i) => {
            const bit = 1 << i
            return (
              <button type="button" key={m.name} data-testid={`venue-${i}`}
                aria-pressed={!!(mask & bit)} disabled={mask === bit}
                onClick={() => save([mask ^ bit, rangeIndex])}>
                {m.name}
              </button>
            )
          })}
        </div>
        <div className="ranges" role="group" aria-label="Ημέρες σύγκρισης">
          {ranges.map((r, i) => (
            <button type="button" key={r.name} data-testid={`range-${i}`}
              aria-pressed={i === rangeIndex} onClick={() => {
                if (i === rangeIndex) return
                selectDay(null)
                save([mask, i])
              }}>
              {r.name}
            </button>
          ))}
        </div>
      </div>
      {warning && <p className="warning" role="status">{warning}</p>}

      {staffing && (
        <section className="staffing" data-testid="benefit" aria-label="Προτάσεις στελέχωσης">
          <div className="staff-heading">
            <p className="scope">{active.map(m => m.name).join(" · ")} / {range.name}</p>
            <h2>Προτεραιότητες υποδοχής</h2>
            <p>{shifts.length
              ? "Δώσε προτεραιότητα στις μεγαλύτερες αυξήσεις σε σχέση με την ίδια ημέρα της περασμένης εβδομάδας. Έλεγξε τους χρόνους αναμονής πριν μετακινήσεις προσωπικό."
              : "Δεν σημειώθηκε αύξηση. Διατήρησε τις υπάρχουσες βάρδιες."}</p>
            <p className="daily-priority" aria-live="polite">
              <strong>{detail.name} · </strong>
              {priority
                ? `Μεγαλύτερη άνοδος στο ${museumName(priority.museum)} (${signed(priority.growth)}).`
                : "Δεν αυξήθηκαν οι επισκέπτες σε κανένα επιλεγμένο μουσείο."}
            </p>
          </div>
          <ol className="shifts">
            {shifts.map(s => (
              <li key={s.museum + s.id}>
                <h3>{s.museum} · {weekdays[s.id]}</h3>
                <strong>{signed(s.growth)} επισκέπτες</strong>
                <p>{s.before ? `Από ${s.before} σε ${s.after}` : `Από μηδενική κίνηση σε ${s.after}`}</p>
                <button aria-pressed={s.id === detail.id} onClick={() => selectDay(s.id)}
                  aria-label={`Επιλογή ημέρας στο γράφημα, ${weekdays[s.id]}`}>
                  {s.id === detail.id ? "Επιλεγμένη ημέρα" : "Επιλογή ημέρας"}
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="lead" aria-label="Σύνοψη επισκεψιμότητας" aria-live="polite">
        <div className="headline">
          <p className="eyebrow">Ημέρα αιχμής</p>
          <h2><span data-testid="peak" data-value={peak.id}>{peak.name}</span> με {peak.current} επισκέπτες</h2>
          {ties.map(d => <p key={d.id}>{d.id === 5 ? "Το" : "Η"} {d.name} είχε επίσης {d.current} επισκέπτες.</p>)}
        </div>
        <dl className="totals">
          <div>
            <dt>Αυτή την εβδομάδα</dt>
            <dd data-testid="total" data-value={total}>{total}</dd>
          </div>
          <div>
            <dt>Την προηγούμενη</dt>
            <dd data-testid="prior" data-value={prior}>{prior}</dd>
          </div>
          <div>
            <dt>Μεταβολή</dt>
            <dd data-testid="delta" data-value={delta}>
              {delta === "na"
                ? <small>Χωρίς ποσοστό λόγω μηδενικής βάσης</small>
                : signed(delta / 10, 1) + "%"}
            </dd>
          </div>
        </dl>
      </section>

      <div className="spread">
        <Plot series={series} selected={detail.id} onSelect={selectDay} />
        <section className="detail" aria-live="polite" aria-label="Στοιχεία ημέρας">
          <p className="eyebrow">Η ημέρα σε αριθμούς</p>
          <h2>{detail.name}</h2>
          <dl className="day-stats">
            <div>
              <dt>Τώρα</dt>
              <dd data-testid="now" data-value={detail.current}>{detail.current}</dd>
            </div>
            <div>
              <dt>Πριν</dt>
              <dd data-testid="then" data-value={detail.prior}>{detail.prior}</dd>
            </div>
          </dl>
          <table>
            <thead><tr><th>Μουσείο</th><th>Τώρα</th><th>Διαφορά</th></tr></thead>
            <tbody>
              {active.map(m => (
                <tr key={m.name}>
                  <th scope="row">{m.name}</th>
                  <td>{m.after[detail.id]}</td>
                  <td>{signed(m.after[detail.id] - m.before[detail.id])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <section className="reading">
        <h2>Πίσω από την άνοδο</h2>
        <p>Συνολικά <strong>{total - prior} επιπλέον επισκέπτες</strong> στις επιλεγμένες ημέρες.
          {ceramics > 0 && prior > 0
            ? ` Οι ${ceramics} προέρχονται από το Μουσείο Κεραμικής, που είχε μηδενική κίνηση την προηγούμενη εβδομάδα. Χωρίς αυτό, η μεταβολή θα ήταν ${signed(Math.round(1000 * (total - ceramics - prior) / prior) / 10, 1)}%.`
            : ` Μέρα με τη μεγαλύτερη αύξηση ήταν ${fastest.id === 5 ? "το" : "η"} ${fastest.name}, με ${fastest.current} επισκέπτες έναντι ${fastest.prior} την προηγούμενη εβδομάδα.`}
        </p>
      </section>
    </main>
  )
}
