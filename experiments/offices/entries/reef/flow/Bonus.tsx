import { useState } from "react";

type Venue = { name: string; now: number[]; then: number[] };
type Props = { venues: Venue[]; mask: number; days: number[]; day: number };
const labels = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"];

function comparison(venue: Venue, day: number) {
  const now = venue.now[day];
  const then = venue.then[day];
  const diff = now - then;
  const change = diff > 0 ? `+${diff}` : String(diff);
  return `${now} επισκέπτες από ${then} την προηγούμενη εβδομάδα (${change}).`;
}

export default function Bonus({ venues, mask, days, day }: Props) {
  const [open, setOpen] = useState(false);
  const selected = venues.filter((_, id) => mask & (1 << id));
  const daily = days.map(index => {
    const first = selected.reduce((a, b) => b.now[index] > a.now[index] ? b : a);
    const total = selected.reduce((sum, venue) => sum + venue.now[index], 0);
    return { index, first, count: first.now[index], total };
  });
  const busiest = daily.reduce((a, b) => b.count > a.count ? b : a);
  const focus = daily.find(item => item.index === day)!;
  const same = busiest.index === day;
  const ranking = [...selected].sort((a, b) => b.now[busiest.index] - a.now[busiest.index]);
  return (
    <section className="bonus-box">
      <button type="button" className="bonus-trigger" data-testid="bonus"
        aria-pressed={open} onClick={() => setOpen(!open)}>
        Ποια υποδοχή να ελέγξω πρώτη;
      </button>
      {open && (
        <div className="bonus-body" data-testid="benefit" aria-live="polite">
          <div>
            <h3>{labels[busiest.index]} · {busiest.first.name}</h3>
            <p>Εδώ καταγράφηκε η μεγαλύτερη ημερήσια προσέλευση σε έναν χώρο
              μέσα στις {days.length} ημέρες της σύγκρισης.</p>
            <p><strong>{comparison(busiest.first, busiest.index)}</strong></p>
            {focus.total === 0 ? (
              <p>{labels[day]} · Καμία καταγεγραμμένη επίσκεψη στα επιλεγμένα μουσεία.
                Έλεγξε το ωράριο πριν αλλάξεις βάρδιες.</p>
            ) : same ? (
              <p>Η ημέρα που επέλεξες έχει και τη μεγαλύτερη κίνηση στη συγκεκριμένη υποδοχή.</p>
            ) : (
              <p>Προτεραιότητα για την επιλεγμένη ημέρα ·{" "}
                <strong>{labels[day]} · {focus.first.name}</strong>. {comparison(focus.first, day)}</p>
            )}
            <p>Πριν ορίσεις πόσα άτομα θα χρειαστεί η βάρδια, έλεγξε και τις αφίξεις ανά ώρα.</p>
          </div>
          <div className="ranking">
            <h3>{labels[busiest.index]} · {busiest.total} επισκέψεις</h3>
            <p>Κατανομή στα επιλεγμένα μουσεία</p>
            <ol>
              {ranking.map(venue => {
                const count = venue.now[busiest.index];
                const share = 100 * count / busiest.total;
                return (
                  <li key={venue.name}>
                    <span>{venue.name}</span>
                    <strong>{count} · {Math.round(share)}%</strong>
                    <div aria-hidden="true"><div style={{ width: `${share}%` }} /></div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
