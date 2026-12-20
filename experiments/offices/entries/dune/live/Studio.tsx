"use client";

import { useEffect, useRef, useState } from "react";
import { Poster } from "./Art";
import { Extra } from "./Extra";

export type Act = { name: string; genre: string; stage: number; start: number; end: number };

const stages: string[] = ["Προβλήτα", "Θόλος", "Κήπος"];
const acts: Act[] = [
  { name: "Χάλκινα Ψάρια", genre: "Βαλκανικά πνευστά", stage: 0, start: 1080, end: 1120 },
  { name: "Ίριδα Νότου", genre: "Ονειρική ποπ", stage: 1, start: 1110, end: 1140 },
  { name: "Νυχτερινό Τραμ", genre: "Ψυχεδελικό ροκ", stage: 2, start: 1130, end: 1170 },
  { name: "Χάρτινα Λιμάνια", genre: "Σύγχρονο ρεμπέτικο", stage: 0, start: 1170, end: 1200 },
  { name: "Δυο Σταγόνες Μπλε", genre: "Τζαζ αυτοσχεδιασμός", stage: 2, start: 1170, end: 1210 },
  { name: "Ρεύμα Δύσης", genre: "Μελωδική τέκνο", stage: 1, start: 1210, end: 1260 },
];
const key = "r04-dune-live";
const walk = 10;

function gap(a: Act, b: Act) {
  return Math.max(a.start, b.start) - Math.min(a.end, b.end);
}

function compatible(a: Act, b: Act) {
  return gap(a, b) >= (a.stage === b.stage ? 0 : walk);
}

function feasible(ids: number[]): boolean {
  return ids.every((id, i) =>
    Number.isInteger(id) && id >= 0 && id < acts.length &&
    (i === 0 || (id > ids[i - 1] && compatible(acts[ids[i - 1]], acts[id])))
  );
}

function decode(raw: string): number[] | null {
  try {
    const saved: unknown = JSON.parse(raw);
    if (Array.isArray(saved) && feasible(saved)) return saved;
  } catch {
    return null;
  }
  return null;
}

function clock(minutes: number) {
  return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0");
}

function Showtime({ act }: { act: Act }) {
  return (
    <span className="showtime">
      <time>{clock(act.start)}</time><span>–</span><time>{clock(act.end)}</time>
    </span>
  );
}

function Stage({ index }: { index: number }) {
  return (
    <span className="stage" data-stage={index}>
      <span className="marker" aria-hidden="true" />{stages[index]}
    </span>
  );
}

export default function Studio() {
  const [ids, setIds] = useState<number[]>([]);
  const [filter, setFilter] = useState(-1);
  const [conflict, setConflict] = useState<{ id: number; message: string } | null>(null);
  const [notice, setNotice] = useState("");
  const store = useRef<Storage | null | undefined>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (store.current !== undefined) return;
    // Keep writes disabled for the entire mount if the first read fails.
    store.current = null;
    try {
      const local = window.localStorage;
      const raw = local.getItem(key);
      store.current = local;
      if (raw === null) return;
      const saved = decode(raw);
      if (saved) setIds(saved);
      else setNotice("Το αποθηκευμένο πρόγραμμα δεν είναι έγκυρο. Ξεκινάς με άδεια διαδρομή.");
    } catch {
      setNotice("Δεν διαβάστηκε το πρόγραμμά σου. Οι αλλαγές θα χαθούν με την ανανέωση.");
    }
  }, []);

  function apply(next: number[]): void {
    if (!feasible(next)) return;
    setIds(next);
    setConflict(null);
    if (!store.current) return;
    try {
      store.current.setItem(key, JSON.stringify(next));
      setNotice("");
    } catch {
      setNotice("Η αποθήκευση απέτυχε. Οι τελευταίες αλλαγές θα χαθούν με την ανανέωση.");
    }
  }

  function toggle(id: number) {
    if (ids.includes(id)) {
      apply(ids.filter(item => item !== id));
      return;
    }
    const act = acts[id];
    const obstacle = ids.map(item => acts[item]).find(other => !compatible(act, other));
    if (obstacle) {
      const reason = gap(act, obstacle) < 0
        ? "Οι ώρες των δύο συναυλιών συμπίπτουν."
        : "Δεν προλαβαίνεις τα 10 λεπτά που χρειάζονται για αλλαγή σκηνής.";
      setConflict({
        id,
        message: "Δεν γίνεται να δεις και «" + act.name + "» και «" + obstacle.name +
          "» (" + stages[obstacle.stage] + ", " + clock(obstacle.start) + "–" +
          clock(obstacle.end) + "). " + reason,
      });
      return;
    }
    apply([...ids, id].sort((a, b) => a - b));
  }

  const minutes = ids.reduce((sum, id) => sum + acts[id].end - acts[id].start, 0);
  const visible = (id: number) => filter === -1 || acts[id].stage === filter;
  const warning = conflict && (
    <p className="conflict" data-testid="conflict" role="alert">{conflict.message}</p>
  );

  return (
    <main className="festival">
      <header className="hero">
        <div className="masthead">
          <p className="kicker">Μουσικό φεστιβάλ στην προκυμαία</p>
          <h1>Συχνότητα</h1>
          <p className="details">
            <strong>17 Ιουλίου</strong> <span>18:00–21:00</span> <span>3 σκηνές</span>
          </p>
        </div>
        <div className="poster" aria-hidden="true"><Poster /></div>
      </header>

      <div className="lineup">
        <section className="schedule" aria-labelledby="program">
          <div className="schedule-head">
            <h2 id="program" tabIndex={-1}>Πρόγραμμα</h2>
            <a className="jump" href="#plan" aria-live="polite">Η διαδρομή μου ({ids.length}) ↓</a>
          </div>
          <div className="filters" role="group" aria-label="Φίλτρο σκηνής">
            <button type="button" data-testid="stage-all" aria-pressed={filter === -1}
              onClick={() => setFilter(-1)}>Όλες</button>
            {stages.map((name, index) => (
              <button type="button" key={name} data-testid={"stage-" + index}
                aria-pressed={filter === index} onClick={() => setFilter(index)}>
                <Stage index={index} />
              </button>
            ))}
          </div>
          <p className="rule">10′ με τα πόδια για αλλαγή σκηνής. Στην ίδια σκηνή δεν χρειάζεται κενό.</p>
          {conflict && !visible(conflict.id) && warning}
          <ol className="acts">
            {acts.map((act, id) => {
              if (!visible(id)) return null;
              const picked = ids.includes(id);
              const label = picked ? "Αφαίρεση" : "Προσθήκη";
              return (
                <li key={id} className="act" data-testid={"act-" + id}
                  data-stage={act.stage} data-picked={picked}>
                  <div className="when">
                    <Showtime act={act} />
                    <Stage index={act.stage} />
                  </div>
                  <div className="artist">
                    <h3>{act.name}</h3>
                    <span className="genre">{act.genre}</span>
                  </div>
                  <button type="button" className="pick" data-testid={"pick-" + id}
                    aria-label={label + " · " + act.name} aria-pressed={picked}
                    onClick={() => toggle(id)}>
                    <span aria-hidden="true">{picked ? "−" : "+"}</span> {label}
                  </button>
                  {conflict?.id === id && warning}
                </li>
              );
            })}
          </ol>
        </section>

        <aside className="itinerary" aria-labelledby="plan">
          <h2 id="plan" ref={heading} tabIndex={-1}>Η διαδρομή μου</h2>
          <div className="totals" aria-live="polite" aria-atomic="true">
            <span data-testid="count" data-value={ids.length}>
              <strong>{ids.length}</strong> {ids.length === 1 ? "συναυλία" : "συναυλίες"}
            </span>
            <span data-testid="minutes" data-value={minutes}>
              <strong>{minutes}</strong> λεπτά μουσικής
            </span>
          </div>
          {notice && <p className="notice" role="status">{notice}</p>}
          {ids.length === 0 ? (
            <div className="empty">
              <h3>Πού θα ακούσεις την πρώτη νότα;</h3>
              <p>Πάτησε «Προσθήκη» δίπλα στο αγαπημένο σου σχήμα. Εδώ θα δεις τη σειρά και τις μετακινήσεις σου.</p>
            </div>
          ) : (
            <ol className="slots">
              {ids.map((id, i) => {
                const act = acts[id];
                const previous = acts[ids[i - 1]];
                return (
                  <li key={id} className="slot" data-testid={"slot-" + id} data-stage={act.stage}>
                    {previous && previous.stage !== act.stage && (
                      <span className="transfer">10′ περπάτημα</span>
                    )}
                    <div className="slot-info">
                      <Showtime act={act} />
                      <h3>{act.name}</h3>
                      <Stage index={act.stage} />
                    </div>
                    <button type="button" className="drop" data-testid={"drop-" + id}
                      aria-label={"Αφαίρεση από τη διαδρομή · " + act.name}
                      onClick={() => { toggle(id); heading.current?.focus(); }}>Αφαίρεση</button>
                  </li>
                );
              })}
            </ol>
          )}
          <Extra acts={acts} stages={stages} ids={ids} feasible={feasible} onApply={apply} />
          <a className="back-program" href="#program">Επιστροφή στο πρόγραμμα ↑</a>
        </aside>
      </div>
    </main>
  );
}
