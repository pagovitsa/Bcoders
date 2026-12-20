import { useState } from "react"
import type { Point, Venue } from "./Studio"

type Props = { venues: Venue[]; points: Point[]; selected: number }
const criteria = ["Μεγαλύτερη αύξηση", "Περισσότεροι επισκέπτες"]

function allocation(day: number, venues: Venue[], growth: boolean) {
  const rows = venues.map(v => ({
    name: v.name,
    count: v.now[day],
    lift: v.now[day] - v.then[day],
  }))
  const score = (row: typeof rows[number]) => growth ? row.lift : row.count
  const highest = Math.max(...rows.map(score))
  const leaders = rows.filter(row => highest > 0 && score(row) === highest)
  return {
    name: leaders.map(row => row.name).join(" ή ") || "Εφεδρεία",
    score: highest > 0 ? (growth ? "+" : "") + highest : "—",
    rows,
  }
}

export function Extra({ venues, points, selected }: Props) {
  const [open, setOpen] = useState(false)
  const [growth, setGrowth] = useState(true)
  const daily = points.map(p => ({ ...p, ...allocation(p.day, venues, growth) }))
  const detail = daily.find(p => p.day === selected) ?? daily[0]
  return (
    <div className="shifts">
      <button className="propose" data-testid="bonus" aria-pressed={open} onClick={() => setOpen(!open)}>
        Ενίσχυση υποδοχής ανά ημέρα <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <section data-testid="benefit" aria-label="Σχέδιο ενίσχυσης υποδοχής">
          <div className="policy">
            <h2>Πού να διατεθεί ένα επιπλέον άτομο;</h2>
            <p>Διάλεξε κριτήριο με βάση τις δύο εβδομάδες. Η πρόταση δεν λαμβάνει υπόψη τη χωρητικότητα κάθε μουσείου.</p>
            <div role="group" aria-label="Κριτήριο διάθεσης προσωπικού">
              {criteria.map((criterion, i) => (
                <button key={criterion} aria-pressed={growth === (i === 0)} onClick={() => setGrowth(i === 0)}>
                  {criterion}
                </button>
              ))}
            </div>
            <p>{growth
              ? "Αν πουθενά δεν αυξήθηκε η προσέλευση σε σχέση με την ίδια ημέρα της προηγούμενης εβδομάδας, το άτομο μένει σε εφεδρεία."
              : "Προτεραιότητα στην πιο πολυσύχναστη υποδοχή. Σε ημέρα χωρίς επισκέπτες το άτομο μένει σε εφεδρεία."}</p>
          </div>
          <div aria-live="polite">
            <table>
              <thead>
                <tr><th>Ημέρα</th><th>Πρόταση</th><th>{growth ? "Αύξηση" : "Πλήθος"}</th></tr>
              </thead>
              <tbody>
                {daily.map(p => (
                  <tr key={p.day} className={p.day === selected ? "chosen" : undefined}>
                    <th scope="row">{p.label}</th><td>{p.name}</td><td>{p.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h3>{detail.label} ανά μουσείο</h3>
            {detail.rows.map(row => (
              <div key={row.name} className="load">
                <span>{row.name}</span>
                <span className="rail" aria-hidden="true">
                  <i style={{ width: (100 * row.count / (detail.now || 1)) + "%" }} />
                </span>
                <b>{row.count} ({row.lift > 0 ? "+" : ""}{row.lift})</b>
              </div>
            ))}
            <small>Οι μπάρες δείχνουν το μερίδιο της ημέρας. Δίπλα φαίνονται οι επισκέπτες και σε παρένθεση η διαφορά από την προηγούμενη εβδομάδα.</small>
          </div>
        </section>
      )}
    </div>
  )
}
