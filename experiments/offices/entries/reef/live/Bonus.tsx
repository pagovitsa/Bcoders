import { useState, type RefObject } from "react";

type Act = { name: string; stage: number; start: number; end: number; style: string };
const stages = ["Προβλήτα", "Θόλος", "Κήπος"];

function clock(minutes: number) {
  return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0");
}

function routes(acts: Act[], plan: number[]) {
  // Six acts give just 64 possible evenings. Keep each route chronological.
  const options = [];
  for (let mask = 0; mask < 1 << acts.length; mask++) {
    const ids = acts.map((_, id) => id).filter(id => mask & (1 << id));
    let walking = 0;
    const fits = ids.every((id, i) => {
      if (!i) return true;
      const previous = acts[ids[i - 1]];
      const transfer = previous.stage === acts[id].stage ? 0 : 10;
      walking += transfer;
      return previous.end + transfer <= acts[id].start;
    });
    if (!fits) continue;
    const music = ids.reduce((sum, id) => sum + acts[id].end - acts[id].start, 0);
    const missing = plan.filter(id => !ids.includes(id));
    options.push({ ids, music, missing, walking });
  }
  return options.sort((a, b) => b.music - a.music || a.walking - b.walking);
}

type Props = {
  acts: Act[];
  plan: number[];
  trigger: RefObject<HTMLButtonElement | null>;
  onAccept: (ids: number[]) => void;
};

export default function Bonus({ acts, plan, trigger, onAccept }: Props) {
  const [open, setOpen] = useState(false);
  const options = routes(acts, plan);
  const saved = plan.reduce((sum, id) => sum + acts[id].end - acts[id].start, 0);
  const best = options.find(route => !route.missing.length)!;
  const full = best.music === saved;
  const swap = full && options.find(route => route.missing.length === 1 && route.music > saved);
  const route = swap || best;
  const first = acts[route.ids[0]];
  const last = acts[route.ids[route.ids.length - 1]];
  const pause = last.end - first.start - route.music - route.walking;
  return (
    <section className="bonus-box">
      <button type="button" className="bonus-trigger" data-testid="bonus" ref={trigger}
        aria-pressed={open} onClick={() => setOpen(!open)}>
        Τι άλλο προλαβαίνω;
      </button>
      {open && (
        <div className="bonus-body" data-testid="benefit" aria-live="polite">
          <h3>{!plan.length ? "Η διαδρομή με την περισσότερη μουσική"
            : full ? "Δεν χωρά άλλη εμφάνιση" : `Άλλα ${best.music - saved}′ μουσικής`}</h3>
          {swap && (
            <p>Αν βγάλεις «{acts[swap.missing[0]].name}», κερδίζεις
              <strong> {swap.music - saved}′ </strong>με την παρακάτω διαδρομή.</p>
          )}
          <p><strong>{route.music}′ μουσικής</strong> · {route.walking}′ περπάτημα
            {pause > 0 && ` · ${pause}′ διάλειμμα`}</p>
          <ul>
            {route.ids.map((id, i) => {
              const act = acts[id];
              const next = acts[route.ids[i + 1]];
              return (
                <li key={id}>
                  {clock(act.start)} · {stages[act.stage]} · {" "}
                  {plan.includes(id) ? act.name : <strong>Πρόσθεσε «{act.name}»</strong>}
                  {next && next.stage !== act.stage && (
                    <p>Φύγε έως τις {clock(next.start - 10)} για τη σκηνή «{stages[next.stage]}».</p>
                  )}
                </li>
              );
            })}
          </ul>
          {!full && <button className="accept" onClick={() => {
            trigger.current?.focus()
            onAccept(best.ids)
          }}>Πρόσθεσε {best.ids.length - plan.length === 1
              ? "την εμφάνιση"
              : `και τις ${best.ids.length - plan.length} εμφανίσεις`}</button>}
        </div>
      )}
    </section>
  );
}
