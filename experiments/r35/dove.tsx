"use client";

import { useEffect, useState } from "react";

const sessions = [
  ["alpha", "Άλφα", "09:30", "Σχεδιασμός για όλους", "10:00", "Η πόλη σε κίνηση"],
  ["beta", "Βήτα", "11:00", "Μια γειτονιά αφηγείται", "12:00", "Χάρτες της μνήμης"],
  ["gamma", "Γάμμα", "14:30", "Το μέλλον της πλατείας", "15:00", "Κοινότητες σε δράση"],
] as const;
const empty = "Καμία";
type Choice = typeof sessions[number][1] | typeof empty;
type Entry = { pick: Choice; previous: Choice | null; owner: string };
const initial: Entry = { pick: empty, previous: null, owner: "" };
const identity = "forum:tab";
const failure = "Η αλλαγή δεν αποθηκεύτηκε. Έλεγξε τον χώρο του προγράμματος περιήγησης και δοκίμασε ξανά.";

function isChoice(value: unknown): value is Choice {
  return value === empty || sessions.some(([, name]) => value === name);
}

function read(key: string): Entry {
  const raw = localStorage.getItem(key);
  if (raw === null) return initial;
  const entry = JSON.parse(raw);
  if (!isChoice(entry?.pick) || typeof entry.owner !== "string" ||
      !(entry.previous === null || isChoice(entry.previous))) throw Error();
  return entry;
}

function owns(entry: Entry) {
  return entry.previous !== null && !!entry.owner && sessionStorage.getItem(identity) === entry.owner;
}

function dateKey() {
  return new URLSearchParams(location.search).get("day") === "tue" ? "forum:tue" : "forum:mon";
}

function tabId() {
  const existing = sessionStorage.getItem(identity);
  if (existing) return existing;
  const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
  sessionStorage.setItem(identity, id);
  return id;
}

export default function Studio() {
  const [day, setDay] = useState("");
  const [pick, setPick] = useState<Choice>(empty);
  const [canUndo, setCanUndo] = useState(false);
  const [notice, setNotice] = useState("");

  function refresh(message = "") {
    const key = dateKey();
    setDay(key);
    try {
      const current = read(key);
      setPick(current.pick);
      setCanUndo(owns(current));
      setNotice(message);
    } catch {
      setCanUndo(false);
      setNotice("Αδυναμία ανάγνωσης. Επίτρεψε την τοπική αποθήκευση και ανανέωσε τη σελίδα.");
    }
  }

  useEffect(() => {
    // A window opened from this page can inherit a copy of sessionStorage.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (window.opener && nav?.type === "navigate") {
      try { sessionStorage.removeItem(identity); } catch { setCanUndo(false); }
    }
    const sync = () => refresh();
    const storage = (e: StorageEvent) => {
      if (e.key === dateKey() || e.key === null) sync();
    };
    sync();
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", sync);
    window.addEventListener("popstate", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  async function change(action: Choice | "undo") {
    const commit = () => {
      if (day !== dateKey()) return refresh();
      const current = read(day);
      let next: Entry;
      if (action === "undo") {
        if (!owns(current) || current.previous === null) {
          return refresh("Δεν υπάρχει αλλαγή για αναίρεση σε αυτή την καρτέλα.");
        }
        next = { pick: current.previous, previous: null, owner: "" };
      } else {
        if (action === current.pick) return refresh(action === empty
          ? "Δεν έχεις αγαπημένη συνεδρία." : "Η συνεδρία είναι ήδη αγαπημένη.");
        next = { pick: action, previous: current.pick, owner: tabId() };
      }
      // Commit the choice and its only valid undo together.
      localStorage.setItem(day, JSON.stringify(next));
      refresh();
    };
    try {
      if (navigator.locks) await navigator.locks.request(day, commit);
      else commit();
    } catch {
      refresh(failure);
    }
  }

  const tue = day === "forum:tue";
  const hint = pick === empty
    ? "Επίλεξε Άλφα, Βήτα ή Γάμμα από το πρόγραμμα." + (canUndo ? " Με την Αναίρεση επαναφέρεις την επιλογή σου." : "")
    : canUndo ? "Πάτησε «Αναίρεση» για να επιστρέψεις στην προηγούμενη επιλογή."
      : "Επίλεξε άλλη συνεδρία ή πάτησε «Καθαρισμός». Η αναίρεση ισχύει μόνο για αλλαγές σου εδώ.";

  return (
    <main className="forum" lang="el">
      <style>{`
        body{margin:0}
        .forum{--ink:#152f39;--paper:#f8f6ed;--lime:#d6f781;--line:#b3beb9;
          box-sizing:border-box;min-height:100vh;padding:clamp(16px,5vw,56px);
          color:var(--ink);background:var(--paper);font:1rem/1.45 system-ui,sans-serif}
        .forum *{box-sizing:border-box}
        .forum article{max-width:740px;margin:auto}
        .forum header,.forum .bar,.forum footer{display:flex;align-items:center;
          justify-content:space-between;gap:12px;flex-wrap:wrap}
        .forum header{font-size:.875rem;border-top:4px solid;padding:12px 0 24px}
        .forum header b{letter-spacing:.07em}
        .forum h1{font:normal clamp(2rem,6vw,3.5rem)/1.1 Georgia,serif;margin:0 0 20px}
        .forum button{color:inherit;cursor:pointer;background:transparent;
          min-height:48px;font:inherit;border:1px solid;border-radius:4px;padding:8px 16px}
        .forum button:focus-visible{outline:3px solid #ae371b;outline-offset:3px;z-index:1}
        .forum .slot{display:grid;position:relative;text-align:left;width:100%;
          grid-template-columns:4rem 1fr auto;align-items:center;gap:12px;
          padding:16px;border:0;border-bottom:1px solid var(--line);border-radius:0}
        .forum .slot:first-child{border-top:1px solid var(--line)}
        .forum time{font-weight:600;font-variant-numeric:tabular-nums}
        .forum .slot b{display:block;font-size:1.25rem}
        .forum .star{font:1.75rem/1 system-ui}
        .forum .slot[aria-pressed=true]{background:var(--lime);box-shadow:inset 4px 0 var(--ink)}
        .forum .bar{margin-top:24px;padding:20px;background:var(--ink);color:var(--paper)}
        .forum output{font:2rem/1.15 Georgia,serif;color:var(--lime)}
        .forum p{margin:12px 0 20px;max-width:60ch}
        .forum footer{justify-content:flex-start}
        .forum footer button:first-child{font-weight:650}
        .forum footer button+button{border-color:transparent;text-decoration:underline;text-underline-offset:4px}
        @media(hover:hover){.forum button:hover{box-shadow:inset 0 0 0 2px var(--ink)}}
        @media(max-width:480px){
          .forum .slot{padding:12px 8px;grid-template-columns:1fr auto;gap:4px}
          .forum time{grid-column:1;font-size:.875rem}
          .forum .star{grid-column:2;grid-row:1/3}
          .forum footer{gap:4px}.forum footer button{padding:8px}
        }
      `}</style>
      <article>
        <header><b>ΠΟΛΗ / 26</b><span>Συνέδριο αστικού πολιτισμού</span></header>
        <h1>Πρόγραμμα{day && (tue ? " Τρίτης" : " Δευτέρας")}</h1>
        <div role="group" aria-label="Επιλογή αγαπημένης συνεδρίας">
          {sessions.map(([id, name, monTime, monTitle, tueTime, tueTitle]) => (
            <button type="button" className="slot" key={id} data-testid={id}
              disabled={!day} aria-pressed={pick === name} onClick={() => change(name)}>
              <time>{tue ? tueTime : monTime}</time>
              <span><b>{name}</b>{tue ? tueTitle : monTitle}</span>
              <span className="star" aria-hidden="true">{pick === name ? "★" : "☆"}</span>
            </button>
          ))}
        </div>
        <div className="bar">
          <label htmlFor="favorite">Αγαπημένη συνεδρία</label>
          <output id="favorite" data-testid="pick" aria-live="polite">{pick}</output>
        </div>
        <p data-testid="hint" role="status" aria-live="polite" aria-atomic="true">
          {notice && <strong>{notice} </strong>}{hint}
        </p>
        <footer>
          <button type="button" data-testid="undo" disabled={!day} onClick={() => change("undo")}>Αναίρεση</button>
          <button type="button" data-testid="clear" disabled={!day} onClick={() => change(empty)}>Καθαρισμός</button>
        </footer>
      </article>
    </main>
  );
}
