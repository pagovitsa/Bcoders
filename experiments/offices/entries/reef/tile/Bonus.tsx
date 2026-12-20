import { useState } from "react";

type Props = { cells: number[]; brush: number; names: string[]; colors: string[] };

export default function Bonus({ cells, brush, names, colors }: Props) {
  const [open, setOpen] = useState(false);
  const repeats = 3 * 3;
  const total = cells.length * repeats;
  const quantities = names.map((name, ink) => {
    const unit = cells.filter(cell => cell === ink).length;
    const count = unit * repeats;
    return { name, ink, unit, count, packs: Math.ceil(count / 10) };
  });
  const packs = quantities.reduce((sum, item) => sum + item.packs, 0);
  const active = quantities[brush];
  return (
    <section className="bonus-box">
      <button type="button" className="bonus-trigger" data-testid="bonus"
        aria-pressed={open} onClick={() => setOpen(!open)}>
        Υπολόγισε υλικά για τον τοίχο
      </button>
      {open && (
        <div className="bonus-body" data-testid="benefit" aria-live="polite">
          <h3>{total} ψηφίδες για 9 μοτίβα</h3>
          <p>Με το επιλεγμένο χρώμα «{active.name}» έχεις
            <strong> {active.unit} </strong>ανά μοτίβο και <strong>{active.count}</strong> στον τοίχο.</p>
          <p>Αν κάθε χρώμα πωλείται σε δεκάδες, πάρε <strong>{packs} πακέτα</strong>.</p>
          <table aria-label="Ποσότητες για όλο τον τοίχο">
            <thead>
              <tr><th>Χρώμα</th><th>Ψηφίδες</th><th>Πακέτα</th></tr>
            </thead>
            <tbody>
              {quantities.map(({ name, ink, count, packs }) => (
                <tr key={ink} data-active={ink === brush}>
                  <th scope="row"><i style={{ backgroundColor: colors[ink] }} />{name}</th>
                  <td>{count}</td><td>{packs}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Θα περισσέψουν {packs * 10 - total} ψηφίδες, αν δεν έχεις απώλειες.</p>
        </div>
      )}
    </section>
  );
}
