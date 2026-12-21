"use client";

import { count, initial, kg, names, stock, valid, weight } from "./model";
import { useSaved } from "./useSaved";
import Art from "./Art";
import Insight from "./Insight";

function Masthead({ reset }: { reset: () => void }) {
  return (
    <header className="masthead">
      <svg width="54" height="48" viewBox="0 0 54 48" aria-hidden="true">
        <path d="M12 30V2l34 9-30 10v9z" fill="var(--signal)" />
        <path d="M2 32q6 5 12 0t12 0 12 0 12 0M2 41q6 5 12 0t12 0 12 0 12 0"
          fill="none" stroke="currentColor" strokeWidth="4" />
      </svg>
      <h1>Έρμα</h1>
      <p>Φόρτωση πλοίου</p>
      <button data-testid="reset" onClick={reset}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3 3v5h5M3 8a7 7 0 1 1 1 6" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        Επαναφορά
      </button>
    </header>
  );
}

function Capacity({ boxes, load }: { boxes: number; load: number }) {
  return (
    <section className="vessel" aria-label="Χωρητικότητα πλοίου">
      <div className="chart" aria-hidden="true"><Art id={0} /></div>
      <div className="gauges" aria-live="polite" aria-atomic="true">
        <p>Θέσεις <span><b data-testid="count" data-value={boxes}>{boxes}</b> / 10</span></p>
        <div className="berths" aria-hidden="true">
          {Array.from({ length: 10 }, (_, n) => <i key={n} className={n < boxes ? "loaded" : ""} />)}
        </div>
        <p>Βάρος <span><b data-testid="weight" data-value={load}>{load}</b> / 120 kg</span></p>
        <progress value={load} max="120" aria-label="Συνολικό βάρος σε κιλά" />
        <div className="balance">
          {boxes === 10 ? "Όλες οι θέσεις είναι κατειλημμένες" :
            `Ελεύθερες θέσεις ${10 - boxes} · Υπόλοιπο ${120 - load} kg`}
        </div>
      </div>
    </section>
  );
}

const icons = [
  "M16 11C4 4 2 20 10 27q2 2 6 0 4 2 6 0c8-7 6-23-6-16Zm0 0q1-5-3-8m4 5q0-6 7-6-1 6-7 6Z",
  "M25 4H10a4 4 0 0 0 0 8h15zm-15 4h15M8 12H5v8h19a4 4 0 0 0 0-8zm-3 4h17M26 20H9a4 4 0 0 0 0 8h17zm-16 4h16",
  "M7 5h16a5 5 0 0 1 0 10 5 5 0 1 1 5-5v17H17L5 23V10q0-5 5-5m13 5h.2M9 10v11l8 3m-4-14v9l3 1",
  "M11 3h10v3q-4 4 2 8c5 4 3 10-1 15H10c-4-5-6-11-1-15q6-4 2-8zm0 3h10M7 18h18M7 22h18"
];

export default function Studio() {
  const { state, update, ready, volatile } = useSaved(initial, valid);
  const boxes = count(state);
  const load = weight(state);

  function change(index: number, step: number) {
    update({ qty: state.qty.map((q, i) => i === index ? q + step : q) });
  }

  return (
    <main className="erma" data-ready={ready}>
      <Masthead reset={() => update(initial)} />
      {volatile && <p role="alert" data-testid="volatile">Οι αλλαγές είναι προσωρινές. Η αποθήκευση δεν είναι διαθέσιμη.</p>}
      <div className="hold">
        <Capacity boxes={boxes} load={load} />
        <section className="manifest" aria-label="Κατανομή φορτίου">
          <div className="headings"><h2>Είδος φορτίου</h2><span>Κιβώτια</span></div>
          {names.map((name, i) => {
            const quantity = state.qty[i];
            const left = stock[i] - quantity;
            const excess = load + kg[i] - 120;
            const reason = !left ? "Τέλος αποθέματος" : boxes === 10 ? "Δεν υπάρχει θέση" :
              excess > 0 ? `Υπέρβαση κατά ${excess} kg` : "";
            return (
              <div className="cargo-row" key={name}>
                <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" stroke="currentColor"
                  strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={icons[i]} />
                </svg>
                <div className="item" id={`item-${i}`}>
                  <strong>{name}</strong>
                  <span>{kg[i]} kg · {left} {left === 1 ? "διαθέσιμο" : "διαθέσιμα"}</span>
                  {reason && <small>{reason}</small>}
                </div>
                <div className="stepper" role="group" aria-labelledby={`item-${i}`}>
                  <button data-testid={`minus-${i}`} aria-label={`Αφαίρεση κιβωτίου · ${name}`}
                    disabled={!quantity || !ready} onClick={() => change(i, -1)}>−</button>
                  <output data-testid={`qty-${i}`} data-value={quantity} aria-label={name}>{quantity}</output>
                  <button data-testid={`plus-${i}`} aria-label={`Προσθήκη κιβωτίου · ${name}`}
                    disabled={!!reason || !ready} onClick={() => change(i, 1)}>+</button>
                </div>
              </div>
            );
          })}
        </section>
      </div>
      <Insight state={state} />
    </main>
  );
}
