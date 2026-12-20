"use client"

import { useId, useState, type KeyboardEvent } from "react"
import Glaze from "./Glaze"
import { useStored } from "./stored"

const palette = [
  { name: "Άμμος", hex: "#f6dfb4" },
  { name: "Κοβάλτιο", hex: "#194c86" },
  { name: "Πηλός", hex: "#bd492d" },
  { name: "Πετρόλ", hex: "#146761" },
]

const initial: number[] = [
  0, 1, 3, 0, 1, 0,
  1, 0, 1, 3, 0, 1,
  0, 3, 2, 2, 1, 3,
  3, 1, 2, 2, 3, 0,
  1, 0, 3, 1, 0, 1,
  0, 1, 0, 3, 1, 0,
]

function valid(raw: unknown): raw is number[] {
  if (!Array.isArray(raw) || raw.length !== 36) return false
  for (const value of raw) {
    if (!Number.isInteger(value) || value < 0 || value > 3) return false
  }
  return true
}

const modes = [
  { name: "Μία ψηφίδα", cells: [0] },
  { name: "Καθρέφτης", cells: [0, 2] },
  { name: "Περιστροφή", cells: [0, 2, 6, 8] },
]

function positions(index: number, mode: number) {
  const row = Math.floor(index / 6)
  const col = index % 6
  if (mode === 1) return [index, 6 * row + 5 - col]
  if (mode === 2) {
    const turn = 6 * col + 5 - row
    return [index, turn, 35 - index, 35 - turn]
  }
  return [index]
}

function moveBrush(event: KeyboardEvent<HTMLButtonElement>, index: number) {
  if (event.altKey || event.metaKey || event.ctrlKey) return
  let next = index
  switch (event.key) {
    case "ArrowUp": if (index >= 6) next -= 6; break
    case "ArrowDown": if (index < 30) next += 6; break
    case "ArrowLeft": if (index % 6) next--; break
    case "ArrowRight": if (index % 6 < 5) next++; break
    default: return
  }
  event.preventDefault()
  event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus()
}

const icons = {
  order: "M5 3h14v18H5z M8 8h1m3 0h4M8 12h1m3 0h4M8 16h1m3 0h4",
  undo: "M9 5l-6 6 6 6M3 11h11a7 7 0 0 1 7 7",
  redo: "M15 5l6 6-6 6m6-6H10a7 7 0 0 0-7 7",
  reset: "M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7",
}

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  )
}

function Wall({ board }: { board: number[] }) {
  const panel = useId()
  return (
    <svg data-testid="repeat" role="img" aria-label="Το μοτίβο σε τοίχο, τρεις φορές οριζόντια και κατακόρυφα"
      viewBox="0 0 1800 1800" width="100%">
      <defs>
        <g id={panel}>
          {board.map((color, i) => (
            <g key={i} transform={`translate(${i % 6 * 100} ${Math.floor(i / 6) * 100})`}>
              <Glaze index={i} color={color} />
            </g>
          ))}
        </g>
      </defs>
      {Array.from({ length: 9 }, (_, i) => (
        <use key={i} href={`#${panel}`} x={i % 3 * 600} y={Math.floor(i / 3) * 600} />
      ))}
    </svg>
  )
}

function Order({ board, visible }: { board: number[], visible: boolean }) {
  const [panels, setPanels] = useState(9)
  if (!visible) return null
  const lines = palette.map(({ name, hex }, i) => {
    const units = panels * board.filter(color => color === i).length
    return { name, hex, units, order: units + Math.ceil(units / 10) }
  })
  return (
    <section className="order" data-testid="benefit" aria-labelledby="order-title">
      <div className="order-settings">
        <h2 id="order-title">Λίστα υλικών</h2>
        <div className="stepper" role="group" aria-label="Πλήθος τμημάτων">
          <button aria-label="Ένα τμήμα λιγότερο" disabled={panels === 1}
            onClick={() => setPanels(panels - 1)}>−</button>
          <output>{panels} {panels === 1 ? "τμήμα" : "τμήματα"}</output>
          <button aria-label="Ένα τμήμα περισσότερο" disabled={panels === 999}
            onClick={() => setPanels(panels + 1)}>+</button>
        </div>
        <p>Κάθε τμήμα έχει 6 × 6 ψηφίδες. Για κοπές και φθορές, υπολόγισε 10% επιπλέον ανά χρώμα με στρογγυλοποίηση προς τα πάνω.</p>
      </div>
      <table aria-label="Πλήθος ψηφίδων ανά χρώμα">
        <thead>
          <tr><th scope="col">Χρώμα</th><th scope="col">Σχέδιο</th><th scope="col">Με απόθεμα 10%</th></tr>
        </thead>
        <tbody>
          {lines.map(({ name, hex, units, order }) => (
            <tr key={name}>
              <th scope="row"><span className="sample" style={{ backgroundColor: hex }} />{name}</th>
              <td>{units}</td>
              <td>{order}</td>
            </tr>
          ))}
        </tbody>
        <tfoot aria-live="polite">
          <tr>
            <th scope="row">Σύνολο</th>
            <td>{panels * 36}</td>
            <td>{lines.reduce((sum, line) => sum + line.order, 0)}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  )
}

export default function Studio() {
  const [board, save, warning] = useStored(initial, valid)
  const [brush, setBrush] = useState(1)
  const [mode, setMode] = useState(0)
  const [past, setPast] = useState<number[][]>([])
  const [future, setFuture] = useState<number[][]>([])
  const [showOrder, setShowOrder] = useState(false)
  const [target, setTarget] = useState<number | null>(null)
  const affected = target === null ? [] : positions(target, mode)

  function commit(next: number[]) {
    if (next.every((color, i) => board[i] === color)) return
    setPast([...past, board])
    setFuture([])
    save(next)
  }

  function paint(index: number) {
    const next = [...board]
    for (const i of positions(index, mode)) next[i] = brush
    commit(next)
  }

  function undo() {
    if (!past.length) return
    setPast(past.slice(0, -1))
    setFuture([...future, board])
    save(past[past.length - 1])
  }

  function redo() {
    if (!future.length) return
    setFuture(future.slice(0, -1))
    setPast([...past, board])
    save(future[future.length - 1])
  }

  return (
    <main className="workshop">
      <header className="masthead">
        <div className="brand">
          <svg className="stamp" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
            <rect width="64" height="64" rx="4" fill="#194c86" />
            {[0, 90, 180, 270].map(angle => (
              <g key={angle} transform={`rotate(${angle} 32 32)`}>
                <path d="M5 5Q30 5 30 30Q5 30 5 5" fill="#f6dfb4" />
                <path d="M11 11L24 24" stroke="#146761" strokeWidth="4" />
              </g>
            ))}
            <path d="M32 22L42 32L32 42L22 32Z" fill="#bd492d" stroke="#f6dfb4" strokeWidth="2" />
          </svg>
          <div>
            <p className="eyebrow">Εργαστήριο κεραμικής</p>
            <h1>Ψηφίδα</h1>
          </div>
        </div>
        <button className="order-toggle" data-testid="bonus" aria-pressed={showOrder}
          onClick={() => setShowOrder(!showOrder)}>
          <Icon name="order" /> Λίστα υλικών
        </button>
      </header>
      {warning && <p className="warning" role="status">{warning}</p>}
      <Order board={board} visible={showOrder} />
      <div className="workspace">
        <section className="editor" aria-labelledby="editor-title">
          <div className="section-heading">
            <h2 id="editor-title">Το μοτίβο</h2>
            <a href="#wall-title" className="jump">Στον τοίχο ↓</a>
            <span>6 × 6</span>
          </div>
          <div className="palette" role="group" aria-label="Χρώμα πινέλου">
            {palette.map(({ name, hex }, i) => (
              <button key={name} data-testid={`ink-${i}`} aria-pressed={brush === i}
                onClick={() => setBrush(i)}>
                <span className="swatch" style={{ backgroundColor: hex }} />
                {name}
              </button>
            ))}
          </div>
          <div className="board" role="group" aria-label="Χρωμάτισε τις ψηφίδες"
            onPointerLeave={() => setTarget(null)} onBlur={() => setTarget(null)}>
            {board.map((color, i) => (
              <button key={i} data-testid={`cell-${i}`} data-value={color}
                data-target={affected.includes(i)}
                onKeyDown={event => moveBrush(event, i)}
                onPointerEnter={event => { if (event.pointerType === "mouse") setTarget(i) }}
                onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setTarget(i) }}
                aria-label={`Σειρά ${Math.floor(i / 6) + 1}, στήλη ${i % 6 + 1}, ${palette[color].name}`}
                onClick={() => paint(i)}>
                <svg viewBox="0 0 100 100" aria-hidden="true" width="100%">
                  <Glaze index={i} color={color} />
                </svg>
              </button>
            ))}
          </div>
          <div className="modes" role="group" aria-label="Τρόπος βαφής">
            {modes.map(({ name, cells }, i) => (
              <button key={name} data-testid={`mode-${i}`} aria-pressed={mode === i}
                onClick={() => setMode(i)}>
                <svg width="21" height="21" viewBox="0 0 21 21" fill="currentColor" aria-hidden="true">
                  {Array.from({ length: 9 }, (_, j) => (
                    <rect key={j} x={j % 3 * 7} y={Math.floor(j / 3) * 7}
                      width="6" height="6" rx="1" opacity={cells.includes(j) ? 1 : 0.22} />
                  ))}
                </svg>
                {name}
              </button>
            ))}
          </div>
          <div className="history">
            <button data-testid="undo" disabled={!past.length} onClick={undo}>
              <Icon name="undo" /> Αναίρεση
            </button>
            <button data-testid="redo" disabled={!future.length} onClick={redo}>
              <Icon name="redo" /> Επανάληψη
            </button>
            <button data-testid="reset" onClick={() => commit(initial)}>
              <Icon name="reset" /> Αρχικό σχέδιο
            </button>
          </div>
          <p className="hint" role="status">{[
            "Διάλεξε χρώμα και πάτησε μια ψηφίδα.",
            "Βάφεις ταυτόχρονα δύο συμμετρικές θέσεις στην ίδια σειρά.",
            "Βάφεις τέσσερις θέσεις με περιστροφή ανά 90° γύρω από το κέντρο.",
          ][mode]}</p>
        </section>
        <section className="wall" aria-labelledby="wall-title">
          <div className="section-heading">
            <h2 id="wall-title">Στον τοίχο</h2>
            <a href="#editor-title" className="jump">Στο μοτίβο ↑</a>
            <span>3 × 3</span>
          </div>
          <div className="wall-preview"><Wall board={board} /></div>
          <p className="caption">Το σχέδιό σου σε εννέα τμήματα · 324 ψηφίδες</p>
        </section>
      </div>
    </main>
  )
}
