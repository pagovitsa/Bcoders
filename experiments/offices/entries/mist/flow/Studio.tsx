"use client"

import { useState } from "react"
import { Chart } from "./Chart"
import { useSaved } from "./saved"

const venues = [
  {
    name: "Ναυτικό", title: "Ναυτικό Μουσείο",
    then: [40, 50, 0, 60, 80, 110, 90],
    now: [60, 45, 30, 55, 95, 120, 100],
  },
  {
    name: "Φωτογραφίας", title: "Μουσείο Φωτογραφίας",
    then: [0, 20, 30, 40, 60, 75, 55],
    now: [0, 40, 35, 45, 50, 65, 80],
  },
  {
    name: "Κεραμικής", title: "Μουσείο Κεραμικής",
    then: [0, 0, 0, 0, 0, 0, 0],
    now: [0, 0, 25, 25, 35, 60, 45],
  },
]

const weekdays = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"]
const ranges = [
  { name: "Όλη η εβδομάδα", days: [0, 1, 2, 3, 4, 5, 6] },
  { name: "Καθημερινές", days: [0, 1, 2, 3, 4] },
  { name: "Σαββατοκύριακο", days: [5, 6] },
]
const initial = [7, 0]

function valid(raw: unknown) {
  if (!Array.isArray(raw) || raw.length !== 2) return false
  const [mask, range] = raw
  return Number.isInteger(mask) && mask >= 1 && mask <= 7
    && Number.isInteger(range) && range >= 0 && range < ranges.length
}

type Venue = typeof venues[number]

function series(active: Venue[], week: "now" | "then") {
  return weekdays.map((_, day) => active.reduce((sum, venue) => sum + venue[week][day], 0))
}

function percentage(tenths: number) {
  const sign = tenths > 0 ? "+" : tenths < 0 ? "−" : ""
  return sign + (Math.abs(tenths) / 10).toFixed(1).replace(".", ",") + "%"
}

function movement(active: Venue[], day: number) {
  const shifts = active.map(venue => ({
    title: venue.title,
    change: venue.now[day] - venue.then[day],
  }))
  const total = shifts.reduce((sum, item) => sum + item.change, 0)
  const sign = (value: number) => value > 0 ? `+${value}` : String(value).replace("-", "−")
  const delta = total === 0 ? "Ίδιο σύνολο" : `Διαφορά ${sign(total)}`
  if (shifts.length === 1) return delta
  const max = Math.max(...shifts.map(item => Math.abs(item.change)))
  if (max === 0) return "Αμετάβλητη προσέλευση σε κάθε επιλεγμένο μουσείο"
  const drivers = shifts.filter(item => Math.abs(item.change) === max)
  const values = drivers.map(item => `${item.title} (${sign(item.change)})`)
  return `${delta} · Μεγαλύτερη μεταβολή στο ${values.join(" και στο ")}`
}

type ReceptionProps = { active: Venue[], days: number[], selected: number }

function Reception({ active, days, selected }: ReceptionProps) {
  const [open, setOpen] = useState(false)
  const [limit, setLimit] = useState(75)
  const observations = days.flatMap(day =>
    active.map(venue => ({ day, title: venue.title, count: venue.now[day] }))
  )
  const pressure = observations.filter(row => row.count > limit).sort((a, b) => b.count - a.count)
  const second = pressure[1]

  function advice(rows: typeof observations) {
    const largest = rows.reduce((a, b) => b.count > a.count ? b : a)
    if (largest.count === 0) {
      return (
        <div className="advice">
          <strong>{weekdays[largest.day]} · 0 επισκέπτες</strong>
          <span>Καμία προσέλευση στους επιλεγμένους χώρους.</span>
          <b className="within">Περιθώριο ανά μουσείο {limit}</b>
        </div>
      )
    }
    const ties = rows.filter(row => row.count === largest.count).length
    const over = largest.count - limit

    return (
      <div className="advice">
        <strong>{largest.title} · {weekdays[largest.day]}</strong>
        <span>{largest.count} επισκέπτες</span>
        <b className={over > 0 ? "excess" : "within"}>
          {over === 0 ? "Ακριβώς στο όριο" : over > 0
            ? `Υπέρβαση κατά ${over}`
            : `Χωρίς υπέρβαση · περιθώριο ${Math.abs(over)}`}
        </b>
        {ties > 1 && <small>Πρώτη από {ties} ισόπαλες μετρήσεις.</small>}
      </div>
    )
  }

  return (
    <section className="reception" aria-label="Σχεδιασμός υποδοχής">
      <button className="question" data-testid="bonus" aria-pressed={open}
        aria-expanded={open} onClick={() => setOpen(!open)}>
        Πού να ενισχύσω την υποδοχή;
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="estimate" data-testid="benefit">
          <div className="limits" role="group" aria-label="Υποθετικό όριο επισκεπτών">
            <p>Υποθετικό όριο επισκεπτών ανά μουσείο και ημέρα</p>
            <div className="choices">
              {[50, 75, 100, 125].map(value => (
                <button key={value} aria-pressed={limit === value} onClick={() => setLimit(value)}>
                  {value}
                </button>
              ))}
            </div>
          </div>
          <div className="recommendations" aria-live="polite">
            <div>
              <h3>Μεγαλύτερη προσέλευση σε έναν χώρο</h3>
              {advice(observations)}
            </div>
            <div>
              <h3>Αιχμή την επιλεγμένη ημέρα</h3>
              {advice(observations.filter(row => row.day === selected))}
            </div>
          </div>
          <p className="basis">
            Το όριο ξεπεράστηκε σε {pressure.length} από τις {observations.length} μετρήσεις αυτής της εβδομάδας.
            {second && ` Επίσης χρειάζεται προσοχή το ${second.title} (${weekdays[second.day]}, ${second.count} επισκέπτες).`}
          </p>
        </div>
      )}
    </section>
  )
}

export default function Studio() {
  const [[mask, range], save, message] = useSaved(initial, valid)
  const [choice, setChoice] = useState<number | null>(null)
  const [blocked, setBlocked] = useState(false)
  const active = venues.filter((_, i) => mask & (1 << i))
  const { days } = ranges[range]
  const selected = choice !== null && days.includes(choice) ? choice : days[0]
  const now = series(active, "now")
  const then = series(active, "then")
  const total = days.reduce((sum, day) => sum + now[day], 0)
  const prior = days.reduce((sum, day) => sum + then[day], 0)
  const delta = prior ? Math.round(1000 * (total - prior) / prior) : "na"
  const peak = days.reduce((a, b) => now[b] > now[a] ? b : a)
  const peaks = days.filter(day => now[day] === now[peak])

  function toggleVenue(i: number) {
    const next = mask ^ (1 << i)
    setBlocked(next === 0)
    if (next) save([next, range])
  }

  function changeRange(i: number) {
    if (i === range) return
    setChoice(null)
    setBlocked(false)
    save([mask, i])
  }

  return (
    <main className="flow" lang="el">
      <header className="masthead">
        <h1>Ροή</h1>
        <div className="edition">
          <p>Δίκτυο μουσείων</p>
          <h2>Εβδομαδιαία κίνηση επισκεπτών</h2>
        </div>
      </header>

      <section className="filters" aria-label="Επιλογές σύγκρισης">
        <div className="venues" role="group" aria-label="Μουσεία">
          <span className="filter-label">Μουσεία</span>
          <div className="choices">
            {venues.map((venue, i) => (
              <button key={i} data-testid={`venue-${i}`} aria-pressed={Boolean(mask & (1 << i))}
                onClick={() => toggleVenue(i)}>{venue.name}</button>
            ))}
          </div>
        </div>
        <div className="ranges" role="group" aria-label="Ημέρες">
          <span className="filter-label">Ημέρες</span>
          <div className="choices">
            {ranges.map((item, i) => (
              <button key={i} data-testid={`range-${i}`} aria-pressed={range === i}
                onClick={() => changeRange(i)}>{item.name}</button>
            ))}
          </div>
        </div>
      </section>
      {blocked && <p className="notice" role="status">Επιλέξτε άλλο μουσείο πριν αφαιρέσετε το τελευταίο.</p>}
      {message && <p className="notice" role="status">{message}</p>}

      <section className="comparison" aria-label="Σύνολα επισκεπτών" aria-live="polite">
        <dl className="figures">
          <div className="current">
            <dt>Αυτή την εβδομάδα</dt>
            <dd data-testid="total" data-value={total}>{total}</dd>
          </div>
          <div className="previous">
            <dt>Την προηγούμενη</dt>
            <dd data-testid="prior" data-value={prior}>{prior}</dd>
          </div>
          <div className="change">
            <dt>Μεταβολή</dt>
            <dd data-testid="delta" data-value={delta}>{delta === "na" ? "—" : percentage(delta)}</dd>
          </div>
          <div className="peak">
            <dt>{peaks.length > 1 ? "Πρώτη ημέρα αιχμής" : "Ημέρα αιχμής"}</dt>
            <dd data-testid="peak" data-value={peak}>{weekdays[peak]}</dd>
          </div>
        </dl>
        {delta === "na" && (
          <p className="zero">Δεν υπολογίζεται ποσοστό μεταβολής. Τις ίδιες ημέρες της προηγούμενης
            εβδομάδας οι επισκέπτες ήταν μηδέν.</p>
        )}
      </section>

      <section className="daily" aria-label="Ημερήσια σύγκριση">
        <div className="plot-heading">
          <h2>Επισκέπτες ανά ημέρα</h2>
          <p>{weekdays[days[0]]} – {weekdays[days[days.length - 1]]} · {peaks.length > 1
            ? `${peaks.map(day => weekdays[day]).join(" και ")} μοιράζονται την κορυφή με ${now[peak]} επισκέπτες`
            : "Ίδιες ημέρες και στις δύο εβδομάδες"}</p>
        </div>
        <div className="plot">
          <Chart days={days} now={now} then={then} selected={selected} />
          <div className="day-buttons" role="group" aria-label="Επιλογή ημέρας"
            style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
            {days.map(day => (
              <button key={day} data-testid={`day-${day}`} data-value={now[day]}
                aria-description={`${weekdays[day]}, επισκέπτες αυτή την εβδομάδα`}
                aria-pressed={selected === day} onClick={() => setChoice(day)}>
                <span>{weekdays[day].slice(0, 3)}</span>{" "}
                <strong>{now[day]}</strong>
              </button>
            ))}
          </div>
        </div>
        <div className="detail" aria-live="polite">
          <h3>{weekdays[selected]}</h3>
          <p>Αυτή την εβδομάδα <strong data-testid="now" data-value={now[selected]}>{now[selected]}</strong></p>
          <p>Την προηγούμενη <strong data-testid="then" data-value={then[selected]}>{then[selected]}</strong></p>
        </div>
        <p className="movement" aria-live="polite">{movement(active, selected)}</p>
      </section>
      <Reception active={active} days={days} selected={selected} />
    </main>
  )
}
