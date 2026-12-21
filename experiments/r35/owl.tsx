"use client";

import { useEffect, useState } from "react";

const names = { none: "Καμία", alpha: "Άλφα", beta: "Βήτα", gamma: "Γάμμα" };
const sessions = [
  { id: "alpha", mon: "09:00", tue: "09:30" },
  { id: "beta", mon: "10:30", tue: "11:00" },
  { id: "gamma", mon: "12:00", tue: "12:30" },
] as const;
type Choice = keyof typeof names;
type Day = "mon" | "tue";
type Entry = { pick: Choice; before: Choice; owner: string };
const empty: Entry = { pick: "none", before: "none", owner: "" };
const tabKey = "agenda.v1.tab";
const dayKey = (day: Day) => "agenda.v1." + day;

function currentDay(): Day {
  return new URLSearchParams(location.search).get("day") === "tue" ? "tue" : "mon";
}

function identifyTab() {
  const saved = sessionStorage.getItem(tabKey);
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  // An opener can give a new tab a copy of its session storage.
  if (saved && !(window.opener && navigation?.type === "navigate")) return saved;
  const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
  sessionStorage.setItem(tabKey, id);
  return id;
}

function isChoice(value: unknown): value is Choice {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(names, value);
}

function read(day: Day): Entry {
  const raw = localStorage.getItem(dayKey(day));
  if (raw === null) return empty;
  const entry = JSON.parse(raw);
  if (!isChoice(entry?.pick) || !isChoice(entry?.before) || typeof entry.owner !== "string") {
    throw new Error("Invalid agenda entry");
  }
  return entry;
}

export default function Studio() {
  const [day, setDay] = useState<Day>("mon");
  const [tab, setTab] = useState("");
  const [entry, setEntry] = useState(empty);
  const [error, setError] = useState("");
  const canUndo = !!tab && entry.owner === tab;
  const unpicked = entry.pick === "none";

  useEffect(() => {
    function sync() {
      const active = currentDay();
      setDay(active);
      try {
        setEntry(read(active));
        setError("");
      } catch {
        setError("Δεν ήταν δυνατή η ανάγνωση της αποθηκευμένης επιλογής.");
      }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === null || event.key === dayKey(currentDay())) sync();
    }
    sync();
    try {
      setTab(identifyTab());
    } catch {
      setError("Η αποθήκευση στην καρτέλα δεν είναι διαθέσιμη. Επίτρεψε την αποθήκευση και ανανέωσε τη σελίδα.");
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  async function change(action: Choice | "undo") {
    if (!tab) return;
    function commit() {
      if (currentDay() !== day) return;
      const latest = read(day);
      setEntry(latest);
      setError("");
      if (action === "undo" && latest.owner !== tab) return;
      const pick = action === "undo" ? latest.before : action;
      if (pick === latest.pick) return;
      // One write replaces both the selection and the right to undo it.
      const next = { pick, before: latest.pick, owner: action === "undo" ? "" : tab };
      localStorage.setItem(dayKey(day), JSON.stringify(next));
      setEntry(next);
    }
    try {
      if (navigator.locks) await navigator.locks.request(dayKey(day), commit);
      else commit();
    } catch {
      setError("Η αλλαγή δεν αποθηκεύτηκε. Δοκίμασε ξανά.");
    }
  }

  return (
    <main className="agenda" lang="el">
      <style>{styles}</style>
      <div className="sheet">
        <header>
          <strong>ΕΣΩΤΕΡΙΚΟ ΣΥΝΕΔΡΙΟ</strong>
          <span>Ημέρα {day === "mon" ? "01" : "02"} / 02</span>
        </header>
        <h1>Πρόγραμμα <em>{day === "mon" ? "Δευτέρας" : "Τρίτης"}</em></h1>
        <div className="summary">
          <div role="status" aria-atomic="true">
            Αγαπημένη συνεδρία
            <b data-testid="pick">{names[entry.pick]}</b>
          </div>
          <div className="actions">
            <button type="button" data-testid="undo" disabled={!canUndo} onClick={() => change("undo")}>
              Αναίρεση
            </button>
            <button type="button" data-testid="clear" disabled={!tab || unpicked} onClick={() => change("none")}>
              Εκκαθάριση
            </button>
          </div>
        </div>
        <p data-testid="hint" role="status" aria-live="polite" aria-atomic="true">
          {unpicked ? "Επίλεξε μία συνεδρία από τη λίστα." : "Επίλεξε άλλη συνεδρία για να αλλάξεις αγαπημένη."}
          {canUndo && " Πάτησε «Αναίρεση» για να ακυρώσεις την τελευταία αλλαγή."}
        </p>
        {error && <p className="problem" role="alert">{error}</p>}
        <section aria-label="Συνεδρίες">
          {sessions.map(item => {
            const selected = entry.pick === item.id;
            return (
              <button key={item.id} type="button" data-testid={item.id}
                aria-pressed={selected} disabled={!tab} onClick={() => change(item.id)}>
                <time>{item[day]}</time>
                <strong>{names[item.id]}</strong>
                <span>{selected ? "Επιλεγμένη" : "Επιλογή"}</span>
              </button>
            );
          })}
        </section>
      </div>
    </main>
  );
}

const styles = `
.agenda {
  --ink:#152e37; --paper:#f8f6ef; --sea:#006653; --line:#b6c3bd;
  color:var(--ink); background:var(--paper); min-height:100vh;
  font:1rem/1.5 system-ui,sans-serif; padding:clamp(16px,5vw,56px) 4%;
}
.agenda,.agenda * { box-sizing:border-box }
.agenda .sheet { max-width:44rem; margin:auto }
.agenda header,.agenda .summary,.agenda .actions {
  display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px;
}
.agenda header {
  font-size:.875rem; border-bottom:2px solid; padding-bottom:16px;
  font-variant-numeric:tabular-nums;
}
.agenda header strong { letter-spacing:.08em }
.agenda header strong:before {
  content:""; display:inline-block; width:12px; height:12px; margin-right:12px;
  border-radius:50%; background:#de502b; box-shadow:5px 0 var(--ink);
}
.agenda h1 {
  margin:clamp(24px,5vw,44px) 0; font:normal clamp(2rem,7vw,3.75rem)/1.12 Georgia,serif;
  letter-spacing:-.03em; overflow-wrap:anywhere;
}
.agenda h1 em { color:var(--sea) }
.agenda .summary {
  background:var(--ink); color:white; padding:20px; border-radius:8px;
}
.agenda .summary b { display:block; font-size:1.75rem; color:#b8f5d6 }
.agenda button {
  font:inherit; cursor:pointer; color:inherit; background:none; min-height:48px;
  padding:8px 12px; border:1px solid; border-radius:4px; touch-action:manipulation;
}
.agenda button:disabled { cursor:default; color:#bdcacc; border-color:#647981 }
.agenda button:focus-visible { outline:3px solid #ac3200; outline-offset:3px }
.agenda .actions { justify-content:flex-start; gap:8px }
.agenda .actions button:focus-visible { outline-color:#ffc47a }
.agenda .actions button:enabled:hover { background:white; color:var(--ink) }
.agenda p { margin:16px 0; color:#3e565c }
.agenda .problem { color:#972e14; font-weight:bold }
.agenda section { border-top:1px solid var(--line) }
.agenda section button {
  display:grid; grid-template-columns:auto 1fr auto; text-align:left; align-items:center;
  gap:clamp(8px,3vw,24px); width:100%; padding:20px 12px;
  border:0; border-bottom:1px solid var(--line); border-radius:0;
}
.agenda time { font-variant-numeric:tabular-nums }
.agenda section strong { font-size:1.375rem }
.agenda section span { color:var(--sea); font-weight:600 }
.agenda section button:enabled:hover { background:#e9efea }
.agenda section button[aria-pressed=true] {
  box-shadow:inset 4px 0 var(--sea); background:#d8f0e2;
}
@media (max-width:28rem) {
  .agenda .summary { padding:16px }
  .agenda .actions button { padding:8px; font-size:.9rem }
  .agenda section button { grid-template-columns:1fr auto; gap:0 8px; padding:12px }
  .agenda section strong { grid-column:1 }
  .agenda section span { grid-area:1/2/3/3; font-size:.9rem }
}
`;
