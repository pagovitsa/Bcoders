"use client"

import { useState } from "react"
import Chart from "./Chart"
import Bonus from "./Bonus"
import { useStored } from "./useStored"

const venues = [
  { name: "Ναυτικό", now: [60, 45, 30, 55, 95, 120, 100], then: [40, 50, 0, 60, 80, 110, 90] },
  { name: "Φωτογραφίας", now: [0, 40, 35, 45, 50, 65, 80], then: [0, 20, 30, 40, 60, 75, 55] },
  { name: "Κεραμικής", now: [0, 0, 25, 25, 35, 60, 45], then: [0, 0, 0, 0, 0, 0, 0] },
]
const names = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"]
const week = [0, 1, 2, 3, 4, 5, 6]
const periods = [week, week.slice(0, 5), week.slice(5)]
const initial = [7, 0]
function valid(a: number[]): boolean {
  return a.length === 2 && a[0] >= 1 && a[0] <= 7 && a[1] >= 0 && a[1] <= 2
}

export default function Studio() {
  const [[mask, range], save, warning] = useStored(initial, valid)
  const [selected, select] = useState(0)
  const [hint, showHint] = useState(false)
  const days = periods[range]
  const day = days.includes(selected) ? selected : days[0]
  const included = venues.filter((_, i) => mask & (1 << i))
  const aggregate = (key: "now" | "then") =>
    week.map(i => included.reduce((sum, venue) => sum + venue[key][i], 0))
  const now = aggregate("now")
  const then = aggregate("then")
  const total = days.reduce((sum, i) => sum + now[i], 0)
  const prior = days.reduce((sum, i) => sum + then[i], 0)
  const peak = days.reduce((best, i) => now[i] > now[best] ? i : best)
  const delta = prior ? Math.round(1000 * (total - prior) / prior) : "na"
  const difference = now[day] - then[day]

  function toggle(i: number) {
    const next = mask ^ (1 << i)
    showHint(next === 0)
    if (next) save([next, range])
  }

  function changeRange(i: number) {
    if (i === range) return
    select(periods[i][0])
    save([mask, i])
  }

  return (
    <main className="journal">
      <header>
        <div className="title">
          <span className="museum" aria-hidden="true" />
          <div><p>Δίκτυο μουσείων</p><h1>Ροή επισκεπτών</h1></div>
        </div>
        <div className="periods" role="group" aria-label="Ημέρες σύγκρισης">
          {["Εβδομάδα", "Δευτ. – Παρ.", "Σαββατοκύριακο"].map((label, i) =>
            <button key={i} data-testid={`range-${i}`} aria-pressed={i === range}
              onClick={() => changeRange(i)}>{label}</button>
          )}
        </div>
      </header>
      <div className="venues" role="group" aria-label="Μουσεία">
        {venues.map((venue, i) =>
          <button key={i} data-testid={`venue-${i}`} aria-pressed={!!(mask & (1 << i))}
            onClick={() => toggle(i)}>{venue.name}</button>
        )}
      </div>
      {hint && <p role="status">Επίλεξε άλλο μουσείο πριν αφαιρέσεις το τελευταίο.</p>}
      {warning && <p role="status">{warning}</p>}

      <dl className="summary" aria-label="Επισκέπτες για τις επιλεγμένες ημέρες">
        <div><dt>Αυτή την εβδομάδα</dt>
          <dd data-testid="total" data-value={total}>{total.toString().replace(/(\d)(\d{3})$/, "$1.$2")}</dd>
        </div>
        <div><dt>Προηγούμενη</dt><dd data-testid="prior" data-value={prior}>{prior}</dd></div>
        <div><dt>Μεταβολή</dt>
          <dd data-testid="delta" data-value={delta}>
            {delta === "na" ? <small>Χωρίς ποσοστό<br/>Προηγούμενη τιμή 0</small>
              : (delta > 0 ? "+" : "") + (delta / 10).toFixed(1).replace(".", ",") + "%"}
          </dd>
        </div>
        <div><dt>Ημέρα αιχμής</dt><dd data-testid="peak" data-value={peak}>{names[peak]}</dd></div>
      </dl>

      <div className="spread">
        <figure>
          <figcaption>
            <h2>Επισκέπτες ανά ημέρα</h2>
            <div className="legend"><span>Αυτή την εβδομάδα</span><span>Προηγούμενη</span></div>
          </figcaption>
          <Chart now={now} then={then} days={days} day={day} />
          <div className="days" role="group" aria-label="Επίλεξε ημέρα για ανάλυση ανά μουσείο">
            {days.map(i =>
              <button key={i} data-testid={`day-${i}`} data-value={now[i]} aria-pressed={day === i}
                aria-label={`${names[i]}, αυτή την εβδομάδα ${now[i]}, προηγούμενη ${then[i]}`}
                onClick={() => select(i)}>
                {names[i].slice(0, 3)}.<strong>{now[i]}</strong>
              </button>
            )}
          </div>
        </figure>

        <section className="detail" aria-live="polite">
          <p>Ανάλυση ημέρας</p>
          <h2>{names[day]}</h2>
          <table>
            <thead><tr><th>Μουσείο</th><th>Τώρα</th><th>Πριν</th></tr></thead>
            <tbody>
              {included.map(v =>
                <tr key={v.name}><th scope="row">{v.name}</th><td>{v.now[day]}</td><td>{v.then[day]}</td></tr>
              )}
            </tbody>
            <tfoot>
              <tr><th scope="row">Σύνολο</th>
                <td data-testid="now" data-value={now[day]}>{now[day]}</td>
                <td data-testid="then" data-value={then[day]}>{then[day]}</td>
              </tr>
            </tfoot>
          </table>
          <div className="difference">Διαφορά επισκεπτών <b>{difference > 0 && "+"}{difference}</b></div>
        </section>
      </div>
      <Bonus venues={venues} mask={mask} days={days} day={day} />
    </main>
  )
}
