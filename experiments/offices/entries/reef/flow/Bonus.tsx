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
  return (
    <section className="bonus-box">
      <button type="button" className="bonus-trigger" data-testid="bonus"
        aria-pressed={open} onClick={() => setOpen(!open)}>
        Ποια βάρδια να ελέγξω πρώτη;
      </button>
      {open && (
        <div className="bonus-body" data-testid="benefit" aria-live="polite">
          <h3>{labels[busiest.index]} · {busiest.first.name}</h3>
          <p>Ξεκίνα από την υποδοχή αυτού του μουσείου.
            Εδώ καταγράφηκε η μεγαλύτερη ημερήσια προσέλευση σε έναν χώρο
            στις {days.length} ημέρες της σύγκρισης.</p>
          <p><strong>{comparison(busiest.first, busiest.index)}</strong></p>
          {selected.length > 1 && <p>Αυτός ο χώρος δέχτηκε το{" "}
            <strong>{Math.round(100 * busiest.count / busiest.total)}%</strong> των επισκεπτών
            των {selected.length} μουσείων εκείνη την ημέρα.</p>}
          {focus.total === 0 ? (
            <p>{labels[day]} · Καμία καταγεγραμμένη επίσκεψη στα επιλεγμένα μουσεία.
              Έλεγξε το ωράριο πριν αλλάξεις βάρδιες.</p>
          ) : same ? (
            <p>Επέλεξες την ημέρα αιχμής για το συγκεκριμένο μουσείο.
              Εδώ καταγράφηκαν {focus.count} από τις {focus.total} επισκέψεις στα επιλεγμένα μουσεία.</p>
          ) : (
            <p>Προτεραιότητα για την επιλεγμένη ημέρα ·{" "}
              <strong>{labels[day]} · {focus.first.name}</strong>. {comparison(focus.first, day)}</p>
          )}
          <p>Για να αποφασίσεις πόσα άτομα χρειάζεται η βάρδια, έλεγξε και τις αφίξεις ανά ώρα.</p>
        </div>
      )}
    </section>
  );
}
