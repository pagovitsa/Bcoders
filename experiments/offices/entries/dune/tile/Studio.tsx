"use client"

import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { Glaze, Repeat } from "./Art"
import { Extra } from "./Extra"

export const inks: { name: string; color: string }[] = [
  { name: "Πορσελάνη", color: "#FFF6E3" },
  { name: "Κοβάλτιο", color: "#153F8F" },
  { name: "Παπαρούνα", color: "#D43C27" },
  { name: "Ώχρα", color: "#E8A129" },
]

const motif = [
  0, 0, 1, 1, 0, 0,
  0, 1, 0, 2, 1, 0,
  1, 2, 3, 3, 0, 1,
  1, 0, 3, 3, 2, 1,
  0, 1, 2, 0, 1, 0,
  0, 0, 1, 1, 0, 0,
]
const modes = [
  { name: "Ελεύθερο", help: "Βάφεις μία ψηφίδα κάθε φορά." },
  { name: "Καθρέφτης", help: "Βάφεις ταυτόχρονα δεξιά και αριστερά." },
  { name: "Περιστροφή", help: "Βάφεις τέσσερις θέσεις, με στροφή 90°." },
]
const key = "r04-dune-tile"
const size = 6
const last = size - 1
type History = { past: number[][]; cells: number[]; future: number[][] }

function isDesign(data: unknown): data is number[] {
  return Array.isArray(data) && data.length === size * size &&
    data.every(value => Number.isInteger(value) && value >= 0 && value < inks.length)
}

function stroke(index: number, mode: number) {
  const row = Math.floor(index / size)
  const col = index % size
  if (mode === 1) return [index, row * size + last - col]
  if (mode === 2) {
    return [
      index,
      col * size + last - row,
      (last - row) * size + last - col,
      (last - col) * size + row,
    ]
  }
  return [index]
}

function Stamp() {
  return (
    <svg className="stamp" width="52" height="52" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="1" y="1" width="46" height="46" rx="5" fill={inks[1].color} />
      {[0, 90, 180, 270].map(angle => (
        <g transform={`rotate(${angle} 24 24)`} key={angle}>
          <path d="M24 3 34 13 24 19 14 13Z" fill={inks[0].color} />
          <path d="M24 6 30 12 24 15Z" fill={inks[2].color} />
          <path d="M5 5 15 7 7 15Z" fill={inks[3].color} />
        </g>
      ))}
      <path d="M24 17 31 24 24 31 17 24Z" fill={inks[3].color} />
    </svg>
  )
}

export default function Studio() {
  const [history, setHistory] = useState<History>({ past: [], cells: motif, future: [] })
  const { past, cells, future } = history
  const [brush, setBrush] = useState(1)
  const [mode, setMode] = useState(0)
  const [notice, setNotice] = useState("")
  const [cursor, setCursor] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const [focused, setFocused] = useState<number | null>(null)
  const target = hovered ?? focused
  const linked = target === null ? [] : stroke(target, mode).slice(1)
  const storage = useRef<"pending" | "ready" | "blocked">("pending")

  useEffect(() => {
    if (storage.current !== "pending") return
    let raw: string | null
    try {
      raw = localStorage.getItem(key)
    } catch {
      storage.current = "blocked"
      setNotice("Η ανάγνωση απέτυχε. Οι αλλαγές μένουν μόνο στη μνήμη μέχρι να κλείσεις ή να ανανεώσεις τη σελίδα.")
      return
    }
    storage.current = "ready"
    if (raw === null) return
    try {
      const saved: unknown = JSON.parse(raw)
      if (isDesign(saved)) {
        setHistory({ past: [], cells: saved, future: [] })
        return
      }
    } catch {
      // Unreadable JSON and invalid cell values share the same recovery path.
    }
    setNotice("Το αποθηκευμένο σχέδιο είναι ελλιπές ή κατεστραμμένο. Η επόμενη αλλαγή θα το αντικαταστήσει.")
  }, [])

  function commit(next: History) {
    setHistory(next)
    if (storage.current !== "ready") return
    try {
      localStorage.setItem(key, JSON.stringify(next.cells))
      setNotice("")
    } catch {
      setNotice("Η αποθήκευση απέτυχε. Το τρέχον σχέδιο μένει μόνο στη μνήμη της σελίδας.")
    }
  }

  function edit(next: number[]) {
    if (cells.every((color, i) => color === next[i])) return
    commit({ past: [...past.slice(-99), cells], cells: next, future: [] })
  }

  function paint(index: number) {
    const next = cells.slice()
    for (const target of stroke(index, mode)) next[target] = brush
    edit(next)
  }

  function undo() {
    if (past.length) {
      commit({ past: past.slice(0, -1), cells: past[past.length - 1], future: [...future, cells] })
    }
  }

  function redo() {
    if (future.length) {
      commit({ past: [...past, cells], cells: future[future.length - 1], future: future.slice(0, -1) })
    }
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    const offsets: Record<string, number> = {
      ArrowLeft: i % size === 0 ? 0 : -1,
      ArrowRight: i % size === last ? 0 : 1,
      ArrowUp: -size,
      ArrowDown: size,
    }
    if (!Object.hasOwn(offsets, event.key)) return
    event.preventDefault()
    const target = event.currentTarget.parentElement?.children[i + offsets[event.key]]
    if (target instanceof HTMLButtonElement) target.focus()
  }

  return (
    <main className="studio">
      <header className="masthead">
        <Stamp />
        <div className="identity">
          <h1>Ψηφίδα</h1>
          <p>Εργαστήριο κεραμικής</p>
        </div>
        <p className="intro">Διάλεξε χρώμα και βάψε το πλακίδιο. <a href="#preview-title">Δες τη σύνθεση ↓</a></p>
      </header>
      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="workbench">
        <section className="editor" aria-labelledby="editor-title">
          <div className="section-head">
            <h2 id="editor-title" tabIndex={-1}>Πλακίδιο</h2>
            <span>6 × 6</span>
          </div>
          <div className="palette" role="group" aria-label="Χρώμα πινέλου">
            {inks.map(({ name, color }, i) => (
              <button key={name} data-testid={`ink-${i}`} className="ink"
                aria-pressed={brush === i} onClick={() => setBrush(i)}>
                <span className="swatch" style={{ backgroundColor: color }} aria-hidden="true">
                  {brush === i && (
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path d="m4 10 4 4 8-9" stroke={i === 0 || i === 3 ? "#112C53" : "#FFF"}
                        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                {name}
              </button>
            ))}
          </div>
          <div className="modes" role="group" aria-label="Τρόπος βαφής">
            {modes.map(({ name }, i) => (
              <button key={name} className="mode" data-testid={`mode-${i}`}
                aria-pressed={mode === i} onClick={() => setMode(i)}>
                {name}
              </button>
            ))}
          </div>
          <p className="mode-help" aria-live="polite">{modes[mode].help}</p>
          <div className="tile-grid" role="group" aria-label="Σχέδιο πλακιδίου. Μετακινήσου με τα βέλη και βάψε με το διάστημα.">
            {cells.map((value, i) => (
              <button className="cell" key={i} data-testid={`cell-${i}`} data-value={value}
                aria-label={`Σειρά ${Math.floor(i / size) + 1}, στήλη ${i % size + 1}, ${inks[value].name}`}
                tabIndex={i === cursor ? 0 : -1}
                onPointerEnter={e => { if (e.pointerType === "mouse" && mode) setHovered(i) }}
                onPointerLeave={() => setHovered(null)}
                onFocus={e => {
                  setCursor(i)
                  if (e.currentTarget.matches(":focus-visible")) {
                    setHovered(null)
                    setFocused(i)
                  }
                }}
                onBlur={() => setFocused(null)}
                onKeyDown={event => navigate(event, i)} onClick={() => paint(i)}>
                <Glaze color={inks[value].color} index={i} />
                {linked.includes(i) && <span className="linked" aria-hidden="true" style={{ background: inks[brush].color }} />}
              </button>
            ))}
          </div>
          <div className="actions">
            <button data-testid="undo" disabled={!past.length} onClick={undo}>
              <span aria-hidden="true">↶</span> Αναίρεση
            </button>
            <button data-testid="redo" disabled={!future.length} onClick={redo}>
              <span aria-hidden="true">↷</span> Επανάληψη
            </button>
            <button data-testid="reset" onClick={() => edit(motif)}>Αρχικό σχέδιο</button>
          </div>
        </section>
        <section className="preview" aria-labelledby="preview-title">
          <div className="section-head">
            <h2 id="preview-title" tabIndex={-1}>Σύνθεση</h2>
            <span>3 × 3</span>
          </div>
          <div className="repeat-frame">
            <Repeat cells={cells} inks={inks} />
          </div>
          <Extra cells={cells} inks={inks} />
          <a className="return-editor" href="#editor-title">Επιστροφή στο πλακίδιο ↑</a>
        </section>
      </div>
    </main>
  )
}
