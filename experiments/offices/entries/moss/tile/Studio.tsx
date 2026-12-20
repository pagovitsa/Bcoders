"use client"

import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { initial, palette, Repeat, Stamp } from "./Ceramic"

const storageKey = "r04-moss-tile"
const modes = [
  { name: "Απλή", label: "Απλή βαφή μίας ψηφίδας" },
  { name: "Καθρέφτης", label: "Καθρέφτης αριστερά και δεξιά" },
  { name: "Στροφή ×4", label: "Στροφή ×4 γύρω από το κέντρο ανά 90 μοίρες" },
]

function isPattern(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 36 &&
    value.every(ink => Number.isInteger(ink) && ink >= 0 && ink < 4)
}

function stroke(index: number, mode: number) {
  const row = Math.floor(index / 6)
  const column = index % 6
  if (mode === 1) return [index, 6 * row + 5 - column]
  if (mode === 2) {
    const turn = 6 * column + 5 - row
    return [index, turn, 35 - index, 35 - turn]
  }
  return [index]
}

function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
  const steps: Record<string, number> = {
    ArrowUp: -6,
    ArrowDown: 6,
    ArrowLeft: index % 6 === 0 ? 0 : -1,
    ArrowRight: index % 6 === 5 ? 0 : 1,
  }
  const step = steps[event.key]
  if (step === undefined || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  event.currentTarget.parentElement?.querySelectorAll("button")[index + step]?.focus()
}

function Materials({ cells, size, setSize }: {
  cells: number[]
  size: number
  setSize: (size: number) => void
}) {
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    panel.current?.scrollIntoView({ block: "nearest" })
  }, [])
  const counts = palette.map((_, ink) => cells.filter(cell => cell === ink).length * size * size)
  const amounts = counts.map(count => count + Math.ceil(count / 10))
  const total = amounts.reduce((sum, n) => sum + n, 0)

  return (
    <section ref={panel} data-testid="benefit" aria-label="Οδηγός υλικών" aria-live="polite">
      <h3>Βάσεις ανά χρώμα</h3>
      <p>
        Για {36 * size * size} θέσεις υπολόγισε <strong>{total} μονόχρωμες βάσεις</strong> πριν από τη διακόσμηση.
        Περιλαμβάνουν 10% εφεδρεία ανά χρώμα, με στρογγυλοποίηση προς τα πάνω.
      </p>
      <div className="size">
        <button
          type="button"
          aria-label="Λιγότερα μοτίβα ανά πλευρά"
          disabled={size === 1}
          onClick={() => setSize(size - 1)}
        >−</button>
        <span>{size} × {size} {size === 1 ? "μοτίβο" : "μοτίβα"}</span>
        <button
          type="button"
          aria-label="Περισσότερα μοτίβα ανά πλευρά"
          disabled={size === 10}
          onClick={() => setSize(size + 1)}
        >+</button>
      </div>
      <ul>
        {palette.map(({ name, color }, ink) => (
          <li key={ink}>
            <i aria-hidden="true" style={{ backgroundColor: color }} />
            <span>{name}</span>
            <span className="share" aria-hidden="true">
              <span style={{ width: `${100 * counts[ink] / (36 * size * size)}%`, backgroundColor: color }} />
            </span>
            <span className="reserve">{counts[ink]} + {amounts[ink] - counts[ink]} επιπλέον</span>
            <strong>{amounts[ink]}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Studio() {
  const [brush, setBrush] = useState(1)
  const [mode, setMode] = useState(0)
  const [focus, setFocus] = useState(0)
  const [target, setTarget] = useState<number | null>(null)
  const affected = target === null ? [] : stroke(target, mode)
  const [open, setOpen] = useState(false)
  const [size, setSize] = useState(3)
  const [notice, setNotice] = useState("")
  const [history, setHistory] = useState({ frames: [initial], cursor: 0 })
  const editorTitle = useRef<HTMLHeadingElement>(null)
  const previewTitle = useRef<HTMLHeadingElement>(null)
  const { frames, cursor } = history
  const cells = frames[cursor]
  const storage = useRef<"new" | "ready" | "blocked">("new")

  useEffect(() => {
    if (storage.current !== "new") return
    let raw: string | null
    try {
      raw = window.localStorage.getItem(storageKey)
      storage.current = "ready"
    } catch {
      storage.current = "blocked"
      setNotice("Δεν ήταν δυνατή η ανάγνωση. Οι αλλαγές μένουν μόνο σε αυτή τη σελίδα.")
      return
    }
    if (raw === null) return
    try {
      const saved: unknown = JSON.parse(raw)
      if (isPattern(saved)) {
        setHistory({ frames: [saved], cursor: 0 })
        return
      }
    } catch {
      // Η ανάγνωση πέτυχε, αλλά το αποθηκευμένο κείμενο είναι κατεστραμμένο.
    }
    setNotice("Το αποθηκευμένο μοτίβο είναι άκυρο. Η πρώτη αλλαγή θα το αντικαταστήσει.")
  }, [])

  function show(position: number, snapshots = frames) {
    setHistory({ frames: snapshots, cursor: position })
    if (storage.current !== "ready") return
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(snapshots[position]))
      setNotice("")
    } catch {
      setNotice("Η αποθήκευση απέτυχε. Οι τελευταίες αλλαγές μένουν μόνο σε αυτή τη σελίδα.")
    }
  }

  function commit(next: number[]) {
    if (cells.every((ink, i) => ink === next[i])) return
    const snapshots = frames.slice(Math.max(0, cursor - 99), cursor + 1)
    snapshots.push(next)
    show(snapshots.length - 1, snapshots)
  }

  function paint(index: number) {
    const targets = stroke(index, mode)
    commit(cells.map((ink, i) => targets.includes(i) ? brush : ink))
  }

  return (
    <main className="tile">
      <header className="mast">
        <h1>Ψηφίδα</h1>
        <p>Διάλεξε χρώμα και πάτησε μια ψηφίδα. Με τα βέλη αλλάζεις θέση.</p>
      </header>
      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="bench">
        <section className="editor">
          <div className="editorTitle">
            <h2 tabIndex={-1} ref={editorTitle} onFocus={e => e.currentTarget.scrollIntoView()}>Μοτίβο 6 × 6</h2>
            <button type="button" className="jump" onClick={() => previewTitle.current?.focus()}>Στη σύνθεση ↓</button>
          </div>
          <div className="inks" role="group" aria-label="Χρώμα">
            {palette.map(({ name, color }, i) => (
              <button
                type="button"
                key={i}
                data-testid={`ink-${i}`}
                aria-pressed={brush === i}
                onClick={() => setBrush(i)}
              >
                <i aria-hidden="true" style={{ backgroundColor: color }} />
                <span>{name}</span>
              </button>
            ))}
          </div>
          <div className="modes" role="group" aria-label="Συμμετρία">
            {modes.map(({ name, label }, i) => (
              <button
                key={i}
                type="button"
                data-testid={`mode-${i}`}
                aria-pressed={mode === i}
                aria-label={label}
                title={label}
                onClick={() => setMode(i)}
              >{name}</button>
            ))}
          </div>
          <div className="board" role="group" aria-label="Μοτίβο, μετακίνηση με τα βέλη"
            onPointerLeave={() => setTarget(null)}>
            {cells.map((ink, i) => (
              <button
                type="button"
                key={i}
                data-testid={`cell-${i}`}
                data-value={ink}
                className={affected.includes(i) ? "affected" : undefined}
                aria-label={`Σειρά ${Math.floor(i / 6) + 1}, στήλη ${i % 6 + 1}, ${palette[ink].name}`}
                tabIndex={focus === i ? 0 : -1}
                onPointerEnter={() => setTarget(i)}
                onFocus={() => { setFocus(i); setTarget(i) }}
                onBlur={() => setTarget(null)}
                onKeyDown={event => moveFocus(event, i)}
                onClick={() => paint(i)}
              >
                <Stamp index={i} ink={ink} />
              </button>
            ))}
          </div>
          <div className="history">
            <button
              type="button"
              data-testid="undo"
              disabled={cursor === 0}
              onClick={() => show(cursor - 1)}
            >Αναίρεση</button>
            <button
              type="button"
              data-testid="redo"
              disabled={cursor === frames.length - 1}
              onClick={() => show(cursor + 1)}
            >Επανάληψη</button>
            <button
              type="button"
              data-testid="reset"
              onClick={() => commit(initial)}
            >Αρχικό σχέδιο</button>
          </div>
        </section>
        <section className="preview">
          <div className="previewTitle">
            <h2 tabIndex={-1} ref={previewTitle} onFocus={e => e.currentTarget.scrollIntoView()}>Σύνθεση 3 × 3</h2>
            <button type="button" className="jump" onClick={() => editorTitle.current?.focus()}>Στο μοτίβο ↑</button>
          </div>
          <Repeat cells={cells} />
          <button
            type="button"
            data-testid="bonus"
            aria-pressed={open}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >{open ? "Κλείσιμο οδηγού υλικών" : "Υπολόγισε τα υλικά"}</button>
          {open && <Materials cells={cells} size={size} setSize={setSize} />}
        </section>
      </div>
    </main>
  )
}
