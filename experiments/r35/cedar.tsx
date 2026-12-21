"use client";

import { useEffect, useState } from "react";

type Site = "port" | "park";
type Stock = { site: Site; count: number; revision: number; previous: number | null };
const capacity = 6;
const key = (site: Site) => "containers.v1." + site;

function valid(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= capacity;
}

function read(site: Site): Stock {
  const raw = localStorage.getItem(key(site));
  if (raw === null) return { site, count: 4, revision: 0, previous: null };
  const { count, revision, previous } = JSON.parse(raw);
  if (!valid(count) || !Number.isSafeInteger(revision) || revision < 1 ||
      (previous !== null && (!valid(previous) || Math.abs(previous - count) !== 1))) {
    throw new Error("Άκυρη εγγραφή αποθέματος");
  }
  // Only the tab that made this revision can undo it, including after reload.
  const own = sessionStorage.getItem(key(site)) === String(revision);
  return { site, count, revision, previous: own ? previous : null };
}

export default function Studio() {
  const [stock, setStock] = useState<Stock | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const sync = () => {
      const site = new URLSearchParams(location.search).get("site") === "park" ? "park" : "port";
      try {
        setStock(read(site));
        setFailed(false);
      } catch {
        setFailed(true);
      }
    };
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("popstate", sync);
    sync();
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  function change(step: -1 | 1 | "undo") {
    if (!stock || failed) return;
    try {
      const current = read(stock.site);
      const undo = step === "undo";
      const count = undo ? current.previous : current.count + step;
      if (!valid(count) || (undo && current.revision !== stock.revision)) {
        setStock(current);
        return;
      }
      const revision = current.revision + 1;
      if (!Number.isSafeInteger(revision)) throw new Error("Όριο εγγραφών");
      const next = { site: stock.site, count, revision, previous: undo ? null : current.count };
      const id = key(stock.site);
      if (!undo) sessionStorage.setItem(id, String(revision));
      localStorage.setItem(id, JSON.stringify(next));
      setStock(next);
    } catch {
      setFailed(true);
    }
  }

  if (failed) return <main lang="el" role="alert">Δεν είναι δυνατή η πρόσβαση στο απόθεμα. Έλεγξε την τοπική αποθήκευση και ανανέωσε τη σελίδα.</main>;
  if (!stock) return <main lang="el" aria-busy="true">Ανάκτηση αποθέματος…</main>;

  const { count, previous, site } = stock;
  const hint = count === 0
    ? "Όλα τα δοχεία είναι σε χρήση. Όταν γυρίσει ένα, πάτησε «Επιστρέφω» για να προσθέσεις 1."
    : count === capacity
      ? "Ο σταθμός είναι πλήρης. Για να πάρεις ένα δοχείο, πάτησε «Παίρνω» για να αφαιρέσεις 1."
      : null;

  return (
    <main lang="el" className="depot" data-site={site}>
      <style>{`
        body { margin: 0 }
        .depot {
          --ink: #172534; --muted: #506070; --accent: #2148b5;
          --wash: #e7edfa; --paper: #fffefa; --line: #cdd4db;
          background: var(--wash); color: var(--ink);
          min-height: 100svh; padding: clamp(12px,4vw,48px);
          display: grid; place-items: center;
          font: 1rem/1.45 system-ui,sans-serif;
          font-variant-numeric: tabular-nums;
        }
        .depot[data-site=park] { --accent: #08624c; --wash: #e1efe6 }
        .depot, .depot * { box-sizing: border-box }
        .depot article {
          width: min(100%, 640px); min-width: 0;
          padding: clamp(16px,5vw,44px) clamp(16px,5vw,44px) 20px;
          background: var(--paper); border-radius: 20px;
          box-shadow: 0 12px 40px #17253410;
        }
        .depot header, .depot .counts, .depot .rack, .depot .actions {
          display: flex; align-items: center; gap: 12px;
        }
        .depot header { color: var(--accent); font-weight: 700 }
        .depot .pin {
          width: 18px; height: 18px; margin: 0 2px 3px;
          border: 6px solid; border-radius: 50% 50% 0 50%; transform: rotate(45deg);
        }
        .depot h1 {
          font-size: clamp(1.45rem,4.7vw,2.1rem); line-height: 1.18;
          margin: 12px 0 24px; padding-bottom: 24px;
          border-bottom: 1px solid var(--line); letter-spacing: -.035em;
        }
        .depot .counts { justify-content: space-between; align-items: end; flex-wrap: wrap }
        .depot .counts div { color: var(--muted); font-weight: 600 }
        .depot .counts div:last-child { text-align: right }
        .depot .counts strong {
          display: block; color: var(--ink);
          font-size: clamp(2rem,7vw,3rem); line-height: 1.12; margin-top: 4px;
        }
        .depot .counts b {
          color: var(--accent); font-size: clamp(4rem,15vw,6.5rem); letter-spacing: -.06em;
        }
        .depot .counts small { font-size: 1rem; color: var(--muted); font-weight: 500 }
        .depot .rack { gap: clamp(6px,2vw,16px); margin: 24px 0 32px }
        .depot .rack i {
          flex: 1; position: relative; aspect-ratio: 1.18; color: var(--accent);
          background: currentColor; border-radius: 4px 4px 14% 14%;
          border: 2px solid; box-shadow: inset 0 -5px #0001;
        }
        .depot .rack i::before, .depot .rack i::after {
          content: ""; position: absolute; border-radius: 4px;
        }
        .depot .rack i::before {
          inset: -10% -6% auto; height: 12%; background: currentColor;
          box-shadow: 0 2px var(--paper);
        }
        .depot .rack i::after { inset: 30% 31% auto; height: 12%; background: var(--paper) }
        .depot .rack .out { background: transparent; color: #788493; border-style: dashed; box-shadow: none }
        .depot .out::after { display: none }
        .depot .actions { gap: 12px; flex-wrap: wrap }
        .depot button {
          background: transparent; border: 2px solid var(--accent); color: var(--accent);
          border-radius: 12px; padding: 14px 6px; cursor: pointer; touch-action: manipulation;
          font: inherit; font-weight: 700; min-height: 48px;
        }
        .depot .actions button { flex: 1 1 7.25rem }
        .depot .actions span { font-size: 1.125rem; margin-right: 4px }
        .depot .actions button:first-child { background: var(--accent); color: white }
        .depot .actions button:disabled {
          color: var(--muted); border-color: var(--line); background: #eef0f2;
        }
        .depot .undo {
          display: block; margin: 12px auto 0; border: 0; padding: 8px;
          font-size: .9375rem;
        }
        .depot button:disabled { cursor: default; color: var(--muted) }
        .depot button:hover:enabled { text-decoration: underline; text-underline-offset: 4px }
        .depot button:active:enabled { transform: translateY(2px) }
        .depot button:focus-visible { outline: 3px solid var(--ink); outline-offset: 4px }
        .depot p { margin: 0 0 20px; padding: 12px 16px; background: var(--wash); border-left: 4px solid var(--accent) }
      `}</style>
      <article>
        <header><span className="pin" aria-hidden="true" />Σταθμός · {site === "park" ? "Πάρκο" : "Λιμάνι"}</header>
        <h1>Επιστρεφόμενα δοχεία</h1>
        <div role="status" aria-atomic="true">
          <div className="counts">
            <div>Διαθέσιμα<strong><b data-testid="stock">{count}</b> <small>από {capacity}</small></strong></div>
            <div>Σε χρήση<strong>{capacity - count}</strong></div>
          </div>
          <div className="rack" aria-hidden="true">
            {Array.from({ length: capacity }, (_, i) => <i key={i} className={i < count ? "" : "out"} />)}
          </div>
          {hint && <p data-testid="hint">{hint}</p>}
        </div>
        <div className="actions">
          <button type="button" data-testid="take" disabled={!count} onClick={() => change(-1)}>
            <span>−1</span> Παίρνω
          </button>
          <button type="button" data-testid="give" disabled={count === capacity} onClick={() => change(1)}>
            <span>+1</span> Επιστρέφω
          </button>
        </div>
        <button type="button" className="undo" data-testid="undo" disabled={previous === null} onClick={() => change("undo")}>
          <span aria-hidden="true">↶ </span>Αναίρεση τελευταίας κίνησης
        </button>
      </article>
    </main>
  );
}
