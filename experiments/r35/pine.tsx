"use client";

import { useEffect, useState } from "react";

const sites = { port: "Λιμάνι", park: "Πάρκο" };
type Site = keyof typeof sites;
type Stock = { n: number; before: number | null; id: string };
type View = Stock & { site: Site; message: string };

function currentSite(): Site {
  return new URLSearchParams(window.location.search).get("site") === "park" ? "park" : "port";
}

function valid(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 6;
}

function read(key: string): Stock {
  const raw = localStorage.getItem(key);
  if (raw === null) return { n: 4, before: null, id: "" };
  const { n, before, id } = JSON.parse(raw) as Partial<Stock>;
  if (!valid(n) || typeof id !== "string" ||
      (before !== null && (!valid(before) || Math.abs(before - n) !== 1))) {
    throw new Error("Άκυρη καταχώριση");
  }
  // Only the tab that committed this exact change retains its undo across reloads.
  return { n, id, before: sessionStorage.getItem(key) === id ? before : null };
}

const keyFor = (site: Site) => "containers.v1." + site;

export default function Studio() {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    function sync(event?: Event) {
      const site = currentSite();
      const key = keyFor(site);
      if (event instanceof StorageEvent && event.key !== null && event.key !== key) return;
      try {
        const stock = read(key);
        setView(old => {
          if (old?.site === site && old.id === stock.id) return old;
          return { ...stock, site, message: old?.site === site ? "Ενημέρωση από άλλη καρτέλα" : "" };
        });
        setError(false);
      } catch {
        setError(true);
      }
    }
    const events = ["storage", "popstate", "pageshow", "focus"];
    events.forEach(name => window.addEventListener(name, sync));
    sync();
    return () => events.forEach(name => window.removeEventListener(name, sync));
  }, []);

  async function change(step: -1 | 0 | 1) {
    if (!view) return;
    const { site, id } = view;
    const key = keyFor(site);
    function commit() {
      if (site !== currentSite()) return;
      const last = read(key);
      const n = step ? last.n + step : last.before;
      if (!valid(n) || (!step && last.id !== id)) {
        setView({ ...last, site, message: "Η κίνηση δεν έγινε. Έλεγξε το απόθεμα." });
        return;
      }
      const next = {
        n,
        before: step ? last.n : null,
        id: crypto.getRandomValues(new Uint32Array(4)).join("-")
      };
      localStorage.setItem(key, JSON.stringify(next));
      if (step) sessionStorage.setItem(key, next.id);
      const message = step === -1 ? "Δανεισμός −1" : step === 1 ? "Επιστροφή +1" : "Έγινε αναίρεση";
      setView({ ...next, site, message });
    }
    try {
      if (navigator.locks) await navigator.locks.request(key, commit);
      else commit();
    } catch {
      setError(true);
    }
  }

  if (error) return <main lang="el"><p role="alert">Δεν επιβεβαιώθηκε το απόθεμα. Έλεγξε την τοπική αποθήκευση και ανανέωσε τη σελίδα πριν συνεχίσεις.</p></main>;
  if (!view) return <main lang="el"><p role="status">Ανάκτηση αποθέματος…</p></main>;

  const { n, before, site, message } = view;
  const hint = n === 0
    ? "Άδειο ράφι. Μόλις σου επιστρέψουν δοχείο, πάτησε «Επιστροφή» (+1)."
    : n === 6
      ? "Γεμάτο ράφι. Όταν δώσεις ένα δοχείο, πάτησε «Δανεισμός» (−1)."
      : "";

  return (
    <main className="depot" lang="el" data-site={site}>
      <style>{`
        body{margin:0}
        .depot{--ink:#143839;--deep:#006557;--mark:#c8f079;--muted:#486363;
          background:#f3f2ea;color:var(--ink);font:1rem/1.45 system-ui,sans-serif;
          display:grid;place-items:center;min-height:100svh;padding:1rem;box-sizing:border-box}
        .depot[data-site=port]{--deep:#174d79;--mark:#94e4ec;--ink:#142e44}
        .depot *{box-sizing:border-box}
        .depot article{width:min(100%,34rem);min-width:0;overflow-wrap:anywhere}
        .depot header,.depot .counts,.depot footer{display:flex;align-items:center;
          justify-content:space-between;gap:.75rem;flex-wrap:wrap}
        .depot header{padding-bottom:1rem;border-bottom:2px solid}
        .depot h1{font-size:clamp(1.7rem,6vw,2.4rem);line-height:1.15;letter-spacing:-.03em;margin:0}
        .depot header span{font-size:.875rem;font-weight:650;max-width:9rem;line-height:1.25}
        .depot .counts{padding:1.5rem 0 1rem;align-items:end}
        .depot .counts div{font-weight:600;display:grid;gap:.5rem}
        .depot .counts div+div{text-align:right;color:var(--muted)}
        .depot b{display:block;font-size:clamp(4.5rem,15vw,6.5rem);line-height:.95;
          letter-spacing:-.06em;font-variant-numeric:tabular-nums}
        .depot b small{font-size:1.75rem;letter-spacing:0;font-weight:500;color:var(--muted)}
        .depot .counts strong{font-size:2.5rem;line-height:1.1}
        .depot .shelf{display:grid;grid-template-columns:repeat(6,1fr);gap:clamp(4px,2vw,12px);
          border-bottom:5px solid var(--ink);padding:10px 0 5px}
        .depot i{position:relative;background:var(--deep);color:var(--deep);
          aspect-ratio:4/5;border-radius:4px 4px 22% 22%;margin:0 6%;border:2px solid}
        .depot i:before,.depot i:after{content:"";position:absolute;background:currentColor}
        .depot i:before{inset:-10% -12% auto;height:12%;border-radius:3px;box-shadow:0 2px #f3f2ea}
        .depot i:after{inset:36% 22% 42%;border-radius:2px;background:var(--mark)}
        .depot i.away{background:none;color:#718483;border-style:dashed}
        .depot i.away:after{background:currentColor;height:2px;top:50%}
        .depot p{margin:0}
        .depot .guide{min-height:4.75rem;display:flex;align-items:center;
          font-size:.9375rem;color:var(--muted);padding:.75rem 0}
        .depot .guide p{background:#ffdf9e;color:#503209;padding:.75rem;font-weight:600;width:100%}
        .depot .actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}
        .depot button{appearance:none;touch-action:manipulation;cursor:pointer;min-height:3rem;
          border:2px solid var(--deep);border-radius:8px;color:var(--deep);font:inherit;
          font-weight:700;background:transparent;padding:.75rem .25rem}
        .depot .actions button:first-child{color:white;background:var(--deep)}
        .depot button span{display:block;font-size:1.5rem}
        .depot .actions button:disabled{background:#e2e5df;border-color:#a2afaa;color:#516261;cursor:default}
        .depot button:enabled:hover{text-decoration:underline;text-underline-offset:4px}
        .depot button:enabled:active{transform:translateY(2px)}
        .depot button:focus-visible{outline:3px solid #ad3900;outline-offset:3px}
        .depot footer{margin-top:1rem;font-size:.9375rem}
        .depot footer button{border:0;padding:.5rem 0}
        .depot footer button:disabled{cursor:default;color:#586965}
        .depot footer p{color:var(--muted)}
        @media(max-width:23rem){.depot header span{max-width:8rem}
          .depot .actions{gap:.5rem;font-size:.875rem}}
      `}</style>
      <article>
        <header><h1>{sites[site]}</h1><span>Επιστρεφόμενα δοχεία</span></header>
        <div className="counts">
          <div>Διαθέσιμα<b><span data-testid="stock">{n}</span><small> από 6</small></b></div>
          <div>Σε χρήση<strong>{6 - n}</strong></div>
        </div>
        <div className="shelf" aria-hidden="true">
          {[0,1,2,3,4,5].map(i => <i key={i} className={i < n ? "" : "away"} />)}
        </div>
        <div className="guide" id="guide" aria-live="polite">
          {hint ? <p data-testid="hint">{hint}</p> : "Καταχώρισε ένα δοχείο κάθε φορά."}
        </div>
        <div className="actions">
          <button type="button" data-testid="take" disabled={!n} onClick={() => change(-1)}>
            Δανεισμός <span>−1</span>
          </button>
          <button type="button" data-testid="give" disabled={n === 6} onClick={() => change(1)}>
            Επιστροφή <span>+1</span>
          </button>
        </div>
        <footer>
          <button type="button" data-testid="undo" disabled={before === null} onClick={() => change(0)}>
            <span aria-hidden="true" style={{display:"inline",fontSize:"1.2em"}}>↶ </span>
            Αναίρεση{before !== null && ` στα ${before}`}
          </button>
          <p role="status" aria-atomic="true">{message && `${message} · ${n} από 6`}</p>
        </footer>
      </article>
    </main>
  );
}
