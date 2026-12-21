"use client"

import { useEffect, useState } from "react"

type Stock = { n: number; delta: number; id: string }
type View = Stock & { site: string; canUndo: boolean; message: string }

const station = () => new URLSearchParams(location.search).get("site") === "park" ? "park" : "port"
const key = (site: string) => "returnables.v1." + site
const inRange = (n: number) => Number.isInteger(n) && n >= 0 && n <= 6

function read(site: string) {
  const raw = localStorage.getItem(key(site))
  const item: Stock = raw === null ? { n: 4, delta: 0, id: "" } : JSON.parse(raw)
  if (!inRange(item.n) || ![-1, 0, 1].includes(item.delta) ||
      !inRange(item.n - item.delta) || typeof item.id !== "string" ||
      (item.delta !== 0 && !item.id)) throw new Error("Άκυρη εγγραφή")
  const canUndo = item.delta !== 0 && sessionStorage.getItem(key(site)) === item.id
  return { ...item, site, canUndo }
}

export default function Studio() {
  const [view, setView] = useState<View | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    function sync(event?: Event) {
      const site = station()
      if (event instanceof StorageEvent && event.key && event.key !== key(site)) return
      try {
        const fresh = read(site)
        setView(old => {
          if (old?.site !== site) return { ...fresh, message: fresh.canUndo
            ? fresh.delta < 0 ? "Τελευταία κίνηση · Δανεισμός" : "Τελευταία κίνηση · Επιστροφή"
            : "Έτοιμο για καταχώριση" }
          if (old.id === fresh.id) return old
          return { ...fresh, message: "Ενημέρωση από άλλη καρτέλα" }
        })
        setFailed(false)
      } catch {
        setFailed(true)
      }
    }
    sync()
    window.addEventListener("storage", sync)
    window.addEventListener("pageshow", sync)
    window.addEventListener("popstate", sync)
    return () => {
      window.removeEventListener("storage", sync)
      window.removeEventListener("pageshow", sync)
      window.removeEventListener("popstate", sync)
    }
  }, [])

  async function change(delta: -1 | 0 | 1) {
    if (!view || failed) return
    const { site, id } = view
    function commit() {
      if (station() !== site) return
      const latest = read(site)
      if (!delta && (!latest.canUndo || latest.id !== id)) {
        setView({ ...latest, message: "Το απόθεμα άλλαξε. Η αναίρεση ακυρώθηκε." })
        return
      }
      const n = latest.n + (delta || -latest.delta)
      if (!inRange(n)) {
        setView({ ...latest, message: "Η κίνηση δεν έγινε. Το απόθεμα έφτασε στο όριο." })
        return
      }
      // Η καρτέλα θυμάται μόνο τη δική της κίνηση, ακόμη και μετά την ανανέωση.
      const next = { n, delta, id: crypto.getRandomValues(new Uint32Array(4)).join("-") }
      if (delta) sessionStorage.setItem(key(site), next.id)
      localStorage.setItem(key(site), JSON.stringify(next))
      const message = delta < 0 ? "Καταχωρίστηκε δανεισμός · −1"
        : delta > 0 ? "Καταχωρίστηκε επιστροφή · +1" : "Η τελευταία κίνηση αναιρέθηκε"
      setView({ ...next, site, canUndo: !!delta, message })
    }
    try {
      if (navigator.locks) await navigator.locks.request(key(site), commit)
      else commit()
    } catch {
      setFailed(true)
    }
  }

  const park = view?.site === "park"
  const n = view?.n ?? 0
  const hint = n === 0 ? "Όλα τα δοχεία είναι σε χρήση. Μόλις γυρίσει ένα, πάτησε «Επιστροφή» (+1)."
    : n === 6 ? "Το ράφι γέμισε. Για να δώσεις ένα δοχείο, πάτησε «Δανεισμός» (−1)." : ""

  return <main className="depot" lang="el" data-site={view?.site}>
    <style>{`
      body:has(.depot){margin:0}
      .depot,.depot *{box-sizing:border-box}
      .depot{--ink:#172e36;--tone:#04576c;--paper:#e4edee;--soft:#496068;
        background:var(--paper);color:var(--ink);font:1rem/1.45 system-ui,sans-serif;
        min-height:100svh;display:grid;place-items:center;padding:clamp(.75rem,4vw,3rem)}
      .depot[data-site=park]{--tone:#226045;--paper:#e9eee2;--ink:#1b3325;--soft:#465e51}
      .depot article{width:min(100%,36rem);min-width:0;background:#fffefa;
        border-radius:1rem;overflow:hidden;box-shadow:0 6px 24px #142b350d}
      .depot header,.depot section{padding:clamp(1rem,5vw,2rem)}
      .depot header,.depot footer,.depot .counts{display:flex;align-items:center;
        justify-content:space-between;gap:.75rem;flex-wrap:wrap}
      .depot header{background:var(--tone);color:white}
      .depot header span{font-size:.875rem;font-weight:600;letter-spacing:.025em}
      .depot h1{font-size:clamp(2rem,7vw,2.5rem);margin:.25rem 0 0;line-height:1.15}
      .depot .stamp{display:flex;gap:.3rem;transform:skewX(-20deg);margin-right:.5rem}
      .depot .stamp i{background:#ffcf61;width:.6rem;height:2.5rem}
      .depot .counts{align-items:baseline;color:var(--soft);font-weight:600}
      .depot .counts b{font-size:clamp(4rem,14vw,5.25rem);line-height:1;color:var(--ink)}
      .depot .counts small{font-size:1.25rem;font-weight:600}
      .depot .shelf{display:grid;grid-template-columns:repeat(6,1fr);gap:2%;
        border-bottom:3px solid var(--ink);padding:.75rem 0 .25rem;margin-bottom:1.5rem}
      .depot .shelf i{aspect-ratio:1.1;border:2px dashed #829192;border-radius:4px 4px 15% 15%;
        display:flex;flex-direction:column;align-items:center}
      .depot .shelf .here{background:var(--tone);border:0}
      .depot .here:before,.depot .here:after{content:"";display:block}
      .depot .here:before{width:100%;height:13%;border-bottom:2px solid #fffefa}
      .depot .here:after{width:38%;height:10%;border-radius:1rem;background:#fffefa;margin-top:12%}
      .depot .actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:.75rem}
      .depot button{font:inherit;font-weight:700;cursor:pointer;border:2px solid var(--tone);
        padding:.875rem .25rem;border-radius:.5rem;color:var(--tone);background:transparent;
        min-height:3rem;touch-action:manipulation}
      .depot .primary{background:var(--tone);color:white}
      .depot button:disabled{background:#ecefed;border-color:#ecefed;color:#606b69;cursor:default}
      .depot button:enabled:hover{text-decoration:underline;text-underline-offset:.2rem}
      .depot button:enabled:active{transform:translateY(2px)}
      .depot button:focus-visible{outline:3px solid #a93d08;outline-offset:3px}
      .depot footer{border-top:1px solid #c5d0ce;margin-top:1.25rem;padding-top:1rem;
        font-size:.9375rem;color:var(--soft)}
      .depot footer button{padding:.5rem;border:0;text-decoration:underline}
      .depot footer button:disabled{background:none;text-decoration:none}
      .depot p{margin:1rem 0 0;padding:.75rem;background:#fff1c8;border-left:4px solid #a76600}
      @media(max-width:26rem){.depot .stamp{display:none}.depot footer{gap:.25rem}}
    `}</style>
    <article>
      <header>
        <div>
          <span>Επιστρεφόμενα δοχεία</span>
          <h1>{view ? park ? "Πάρκο" : "Λιμάνι" : "Απόθεμα"}</h1>
        </div>
        <div className="stamp" aria-hidden="true"><i/><i/><i/></div>
      </header>
      <section>
        {failed ? <p role="alert">Αδυναμία πρόσβασης στο απόθεμα. Έλεγξε την τοπική αποθήκευση και ανανέωσε τη σελίδα.</p>
        : !view ? <div role="status">Ανάκτηση αποθέματος…</div>
        : <>
          <div className="counts">
            <div><b data-testid="stock">{n}</b> <small>/ 6</small><br/>Διαθέσιμα</div>
            <div>{6 - n} σε χρήση</div>
          </div>
          <div className="shelf" aria-hidden="true">
            {[0,1,2,3,4,5].map(i => <i key={i} className={i < n ? "here" : ""}/>)}
          </div>
          <div className="actions">
            <button type="button" className="primary" data-testid="take" disabled={!n}
              onClick={() => change(-1)}>Δανεισμός −1</button>
            <button type="button" data-testid="give" disabled={n === 6}
              onClick={() => change(1)}>Επιστροφή +1</button>
          </div>
          {hint && <p data-testid="hint">{hint}</p>}
          <footer>
            <div role="status" aria-atomic="true">{view.message}<br/>Διαθέσιμα τώρα · {n} από 6</div>
            <button type="button" data-testid="undo" disabled={!view.canUndo}
              onClick={() => change(0)}>↶ Αναίρεση</button>
          </footer>
        </>}
      </section>
    </article>
  </main>
}
