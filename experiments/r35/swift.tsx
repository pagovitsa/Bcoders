"use client";

import { useEffect, useState } from "react";

const names = ["Καμία", "Άλφα", "Βήτα", "Γάμμα"] as const;
const sessions = [
  { id: "alpha", n: 1, start: "09:30", mon: "Η πόλη με τα πόδια", tue: "Το λιμάνι το πρωί" },
  { id: "beta", n: 2, start: "11:00", mon: "Μικροί δημόσιοι χώροι", tue: "Γειτονιές σε διάλογο" },
  { id: "gamma", n: 3, start: "14:30", mon: "Χάρτες από μνήμης", tue: "Σχεδιάζοντας τη σκιά" },
] as const;

type Day = "mon" | "tue";
type Pick = 0 | 1 | 2 | 3;
type Entry = { pick: Pick; before: Pick; owner: string; version: string };
const empty: Entry = { pick: 0, before: 0, owner: "", version: "" };
const key = (day: Day) => "forum:agenda:1:" + day;

function currentDay(): Day {
  return new URLSearchParams(location.search).get("day") === "tue" ? "tue" : "mon";
}

let identity = "";
function tabId() {
  if (identity) return identity;
  const slot = "forum:tab";
  const saved = sessionStorage.getItem(slot);
  // A new window can inherit a copy of the opener's session storage.
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (saved && !(window.opener && history.length === 1 && nav?.type === "navigate")) {
    identity = saved;
  } else {
    const fresh = crypto.randomUUID();
    sessionStorage.setItem(slot, fresh);
    identity = fresh;
  }
  return identity;
}

function isPick(value: unknown): value is Pick {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

function read(day: Day): Entry {
  const raw = localStorage.getItem(key(day));
  if (raw === null) return empty;
  const record: Partial<Entry> | null = JSON.parse(raw);
  if (!record || !isPick(record.pick) || !isPick(record.before) ||
      typeof record.owner !== "string" || typeof record.version !== "string") {
    throw new Error("Invalid agenda entry");
  }
  return { pick: record.pick, before: record.before, owner: record.owner, version: record.version };
}

export default function Studio() {
  const [day, setDay] = useState<Day>("mon");
  const [entry, setEntry] = useState(empty);
  const [tab, setTab] = useState("");
  const [problem, setProblem] = useState(false);

  useEffect(() => {
    function sync() {
      const active = currentDay();
      setDay(active);
      try {
        setEntry(read(active));
        setTab(tabId());
        setProblem(false);
      } catch {
        setProblem(true);
      }
    }
    function receive(event: StorageEvent) {
      if (event.key === null || event.key === key(currentDay())) sync();
    }
    window.addEventListener("storage", receive);
    window.addEventListener("pageshow", sync);
    window.addEventListener("popstate", sync);
    sync();
    return () => {
      window.removeEventListener("storage", receive);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  async function change(action: Pick | "undo") {
    function commit() {
      if (day !== currentDay()) return;
      const latest = read(day);
      setEntry(latest);
      const author = tabId();
      setTab(author);
      setProblem(false);
      const undo = action === "undo";
      if (undo && (latest.owner !== author || latest.version !== entry.version)) return;
      const pick = undo ? latest.before : action;
      if (pick === latest.pick) return;
      // One atomic write carries the selection and its single-use undo right.
      const next: Entry = {
        pick, before: latest.pick, owner: undo ? "" : author, version: crypto.randomUUID(),
      };
      localStorage.setItem(key(day), JSON.stringify(next));
      setEntry(next);
    }
    try {
      if (navigator.locks) await navigator.locks.request(key(day), commit);
      else commit();
    } catch {
      setProblem(true);
    }
  }

  const canUndo = !!tab && entry.owner === tab;
  const hint = entry.pick === 0
    ? "Επίλεξε μία συνεδρία από το πρόγραμμα." + (canUndo ? " Πάτησε «Αναίρεση» για επαναφορά." : "")
    : canUndo
      ? "Πάτησε «Αναίρεση» για να επαναφέρεις την προηγούμενη επιλογή."
      : "Επίλεξε άλλη συνεδρία για αλλαγή ή πάτησε «Καθαρισμός».";

  return (
    <main className="forum" lang="el">
      <style>{`
        .forum{--ink:#132e35;--soft:#435d60;--line:#abbab5;--red:#a83117;
          box-sizing:border-box;min-height:100vh;padding:clamp(16px,5vw,64px) 16px;
          background:#f7f5eb;color:var(--ink);font:16px/1.45 system-ui,sans-serif}
        .forum *{box-sizing:border-box}
        .forum article{max-width:680px;margin:auto}
        .forum header,.forum .bar,.forum .actions{display:flex;align-items:center;
          justify-content:space-between;gap:12px;flex-wrap:wrap}
        .forum header{font-size:.875rem;font-weight:650;border-top:4px solid;
          border-bottom:1px solid var(--line);padding:12px 0}
        .forum header span{color:var(--red)}
        .forum h1{font:700 clamp(2.4rem,8vw,4.25rem)/1.12 Georgia,serif;
          margin:24px 0;letter-spacing:-.04em}
        .forum h2,.forum p{margin:0}
        .forum h2{font-size:1rem}
        .forum .bar{border-bottom:2px solid;padding-bottom:8px}
        .forum .bar span,.forum small{color:var(--soft);font-size:.875rem}
        .forum button{color:inherit;cursor:pointer;background:transparent;
          border:0;font:inherit;min-height:44px}
        .forum button:focus-visible{outline:3px solid #0064c8;outline-offset:3px}
        .forum .slot{width:100%;text-align:left;display:grid;align-items:center;
          grid-template-columns:4.5rem 1fr auto;gap:8px;padding:14px 12px;
          border-bottom:1px solid var(--line)}
        .forum time{font-weight:600;font-variant-numeric:tabular-nums}
        .forum b{display:block;font-size:1.125rem}
        .forum .mark{color:var(--red);font:1.75rem/1 system-ui}
        .forum .slot:hover{background:#eeeadd}
        .forum .slot[aria-pressed=true]{background:#fae3cf;box-shadow:inset 4px 0 var(--red)}
        .forum footer{margin-top:24px;background:var(--ink);color:#fff;padding:20px}
        .forum strong{color:#ffce93;font-size:1.375rem;display:block}
        .forum .actions{gap:8px;justify-content:start}
        .forum .actions button{border:1px solid #e1eee9;border-radius:4px;
          font-size:.9375rem;font-weight:600;padding:8px 12px}
        .forum .actions button:enabled:hover{background:#fff;color:var(--ink)}
        .forum .actions button:disabled{color:#b4c6c6;border-color:#789396;cursor:default}
        .forum footer button:focus-visible{outline-color:#ffce93}
        .forum footer p{margin-top:12px;font-size:.9375rem}
        .forum [role=alert]{color:#ffce93;font-weight:700}
        @media(max-width:440px){
          .forum .slot{grid-template-columns:3.5rem 1fr auto;padding:12px 8px}
          .forum footer{padding:12px}
          .forum .actions button{padding:8px}
        }
      `}</style>
      <article>
        <header>Συνέδριο πόλης <span>{day === "mon" ? "Ημέρα 01" : "Ημέρα 02"} / 02</span></header>
        <h1>{day === "mon" ? "Δευτέρα" : "Τρίτη"}</h1>
        <div className="bar">
          <h2>Πρόγραμμα</h2>
          <span>Κεντρική σκηνή</span>
        </div>
        {sessions.map(({ id, n, start, ...topics }) => (
          <button key={id} type="button" className="slot" data-testid={id}
            aria-pressed={entry.pick === n} onClick={() => change(n)}>
            <time>{start}</time>
            <span><b>{names[n]}</b><small>{topics[day]}</small></span>
            <span className="mark" aria-hidden="true">{entry.pick === n ? "★" : "☆"}</span>
          </button>
        ))}
        <footer>
          <div className="actions">
            <div style={{ marginRight: "auto" }} role="status" aria-atomic="true">
              Αγαπημένη συνεδρία
              <strong data-testid="pick">{names[entry.pick]}</strong>
            </div>
            <button type="button" data-testid="undo" disabled={!canUndo}
              onClick={() => change("undo")}>Αναίρεση</button>
            <button type="button" data-testid="clear" disabled={!entry.pick}
              onClick={() => change(0)}>Καθαρισμός</button>
          </div>
          <p data-testid="hint" aria-live="polite" aria-atomic="true">{hint}</p>
          {problem && <p role="alert">Η τοπική αποθήκευση απέτυχε. Δοκίμασε ξανά.</p>}
        </footer>
      </article>
    </main>
  );
}
