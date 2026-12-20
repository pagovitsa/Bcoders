"use client"

import { useRef, useState, type KeyboardEvent } from "react"
import { Chip, Repeat } from "./Ceramic"
import { useSaved } from "./saved"

const colors = ["#FFF0CE", "#153875", "#219D94", "#E66331"]
const names = ["Κρέμα", "Κοβάλτιο", "Τυρκουάζ", "Τερακότα"]
const initial = [
  0, 3, 1, 1, 3, 0,
  3, 1, 2, 2, 1, 3,
  1, 2, 0, 0, 2, 1,
  1, 2, 0, 0, 2, 1,
  3, 1, 2, 2, 1, 3,
  0, 3, 1, 1, 3, 0,
]

function valid(raw: unknown) {
  return Array.isArray(raw) && raw.length === 36 &&
    raw.every(ink => Number.isInteger(ink) && ink >= 0 && ink < 4)
}

const modes = [
  ["Απλή", "Μία ψηφίδα"],
  ["Καθρέφτης", "Αριστερά και δεξιά στην ίδια σειρά"],
  ["Περιστροφή", "Τέσσερις θέσεις γύρω από το κέντρο, ανά 90°"],
]

function stroke(index: number, mode: number) {
  const row = Math.floor(index / 6)
  const col = index % 6
  if (mode === 1) return [index, 6 * row + 5 - col]
  if (mode === 2) return [index, 6 * col + 5 - row, 35 - index, 6 * (5 - col) + row]
  return [index]
}

function Stamp({ mode }: { mode: number }) {
  const marks = [1, 2, 4][mode]
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
      {[0, 90, 180, 270].map((angle, i) => (
        <path key={angle} d="M1 1H9V9H1Z" transform={`rotate(${angle} 10 10)`}
          fill="currentColor" opacity={i < marks ? 1 : 0.22} />
      ))}
    </svg>
  )
}

function Swatch({ ink }: { ink: number }) {
  return <span aria-hidden="true" className="swatch" style={{ backgroundColor: colors[ink] }} />
}

function Dimension({ name, size, change }: { name: string, size: number, change: (n: number) => void }) {
  return (
    <div className="dimension" role="group" aria-label={name}>
      <strong>{name}</strong>
      <button aria-label={`${name} μείον μία επανάληψη`} disabled={size === 1} onClick={() => change(size - 1)}>−</button>
      <output>{size}</output>
      <button aria-label={`${name} συν μία επανάληψη`} disabled={size === 99} onClick={() => change(size + 1)}>+</button>
    </div>
  )
}

function Materials({ cells, open }: { cells: number[], open: boolean }) {
  const [width, setWidth] = useState(3)
  const [height, setHeight] = useState(3)
  if (!open) return null
  const amounts = colors.map((_, ink) => {
    const pieces = cells.filter(cell => cell === ink).length * width * height
    return { pieces, order: pieces + Math.ceil(pieces / 10) }
  })
  const total = amounts.reduce((sum, amount) => sum + amount.order, 0)

  return (
    <section className="materials" data-testid="benefit" aria-label="Υπολογισμός υλικών">
      <div className="dimensions">
        <h2>Επαναλήψεις μοτίβου</h2>
        <div className="dimensions-fields">
          <Dimension name="Πλάτος" size={width} change={setWidth} />
          <span aria-hidden="true">×</span>
          <Dimension name="Ύψος" size={height} change={setHeight} />
        </div>
        <p>Τοίχος {6 * width} × {6 * height} ψηφίδων.</p>
        <p>Μετράμε το χρώμα βάσης κάθε ψηφίδας. Το απόθεμα στρογγυλοποιείται προς τα πάνω ανά χρώμα.</p>
        <div className="distribution" aria-hidden="true">
          {amounts.map(({ pieces }, i) => <span key={i} style={{ flex: pieces, background: colors[i] }} />)}
        </div>
      </div>
      <table className="quantities" aria-label="Πλήθος ψηφίδων ανά χρώμα" aria-live="polite">
        <thead>
          <tr><th scope="col">Σμάλτο</th><th scope="col">Τοίχος</th><th scope="col">Με 10% απόθεμα</th></tr>
        </thead>
        <tbody>
          {amounts.map(({ pieces, order }, i) => (
            <tr key={i}>
              <th scope="row"><Swatch ink={i} />{names[i]}</th>
              <td>{pieces}</td>
              <td>{order}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><th scope="row">Σύνολο</th><td>{36 * width * height}</td><td>{total}</td></tr>
        </tfoot>
      </table>
    </section>
  )
}

export default function Studio() {
  const [cells, save, message] = useSaved(initial, valid)
  const [past, setPast] = useState<number[][]>([])
  const [future, setFuture] = useState<number[][]>([])
  const [brush, setBrush] = useState(1)
  const [mode, setMode] = useState(0)
  const [cursor, setCursor] = useState(0)
  const [target, setTarget] = useState<number | null>(null)
  const preview = target === null ? [] : stroke(target, mode)
  const [showMaterials, setShowMaterials] = useState(false)
  const editor = useRef<HTMLElement>(null)
  const wall = useRef<HTMLElement>(null)

  function jump(node: HTMLElement | null) {
    node?.focus({ preventScroll: true })
    node?.scrollIntoView({ block: "start" })
  }

  function commit(next: number[]) {
    if (next.every((ink, i) => ink === cells[i])) return
    setPast([...past.slice(-99), cells])
    setFuture([])
    save(next)
  }

  function paint(index: number) {
    const next = cells.slice()
    for (const cell of stroke(index, mode)) next[cell] = brush
    commit(next)
  }

  function undo() {
    if (!past.length) return
    setFuture([...future, cells])
    setPast(past.slice(0, -1))
    save(past[past.length - 1])
  }

  function redo() {
    if (!future.length) return
    setPast([...past, cells])
    setFuture(future.slice(0, -1))
    save(future[future.length - 1])
  }

  function move(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    const col = i % 6
    const destinations: Record<string, number> = {
      ArrowLeft: col === 0 ? i : i - 1,
      ArrowRight: col === 5 ? i : i + 1,
      ArrowUp: i < 6 ? i : i - 6,
      ArrowDown: i >= 30 ? i : i + 6,
      Home: i - col,
      End: i - col + 5,
    }
    const next = destinations[event.key]
    if (!Number.isInteger(next)) return
    event.preventDefault()
    const target = event.currentTarget.parentElement?.children[next]
    if (target instanceof HTMLButtonElement) target.focus()
  }

  return (
    <main className="workshop" lang="el">
      <header className="masthead">
        <div className="identity">
          <svg className="seal" aria-hidden="true" viewBox="0 0 48 48" width="56" height="56">
            {[0, 90, 180, 270].map((angle, i) => (
              <g key={angle} transform={`rotate(${angle} 24 24)`}>
                <path d="M1 1H23L1 23Z" fill={colors[1]} />
                <path d="M23 1V23H1Z" fill={colors[i % 2 + 2]} />
              </g>
            ))}
            <path d="M24 14L34 24L24 34L14 24Z" fill={colors[0]} />
          </svg>
          <div>
            <p className="eyebrow">Εργαστήριο κεραμικής</p>
            <h1>Ψηφίδα</h1>
          </div>
        </div>
        <button className="estimate" data-testid="bonus" aria-pressed={showMaterials}
          aria-expanded={showMaterials} onClick={() => setShowMaterials(!showMaterials)}>
          Πόσες ψηφίδες χρειάζομαι;
          <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
            <path d={showMaterials ? "M3 10H17" : "M3 10H17M10 3V17"} stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
      </header>
      {message && <p className="storage-message" role="status">{message}</p>}
      <Materials cells={cells} open={showMaterials} />

      <div className="tools">
        <div className="palette" role="group" aria-label="Χρώμα σμάλτου">
          <h2>Χρώμα βάσης</h2>
          <div className="inks">
            {names.map((name, i) => (
              <button className="ink" key={name} data-testid={`ink-${i}`}
                aria-pressed={brush === i} onClick={() => setBrush(i)}>
                <Swatch ink={i} />{name}
              </button>
            ))}
          </div>
        </div>
        <div className="symmetry" role="group" aria-label="Συμμετρία">
          <h2>Συμμετρία</h2>
          <div className="modes">
            {modes.map(([name, description], i) => (
              <button className="mode" key={name} data-testid={`mode-${i}`} title={description}
                aria-label={`${name} · ${description}`} aria-pressed={mode === i} onClick={() => setMode(i)}>
                <Stamp mode={i} />{name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="panels">
        <section className="editor" ref={editor} tabIndex={-1} aria-label="Μοτίβο">
          <div className="panel-heading">
            <h2>Μοτίβο</h2><span>6 × 6</span>
            <button className="jump" onClick={() => jump(wall.current)}>Στον τοίχο ↓</button>
          </div>
          <div className="board" role="group" aria-label="Βάψε με πάτημα ή κινήσου με τα βέλη και πάτησε το πλήκτρο διαστήματος">
            {cells.map((ink, index) => (
              <button className="cell" key={index} data-testid={`cell-${index}`} data-value={ink}
                aria-label={`Σειρά ${Math.floor(index / 6) + 1}, στήλη ${index % 6 + 1} · ${names[ink]}`}
                tabIndex={cursor === index ? 0 : -1}
                data-peer={target !== index && preview.includes(index)}
                onPointerEnter={() => setTarget(index)} onPointerLeave={() => setTarget(null)}
                onFocus={() => { setCursor(index); setTarget(index) }} onBlur={() => setTarget(null)}
                onKeyDown={event => move(event, index)} onClick={() => paint(index)}>
                <Chip index={index} ink={ink} colors={colors} />
              </button>
            ))}
          </div>
          <div className="history">
            <button data-testid="undo" disabled={!past.length} onClick={undo}>Αναίρεση</button>
            <button data-testid="redo" disabled={!future.length} onClick={redo}>Επανάληψη</button>
            <button data-testid="reset" onClick={() => commit(initial)}>Αρχικό σχέδιο</button>
          </div>
        </section>
        <section className="preview" ref={wall} tabIndex={-1} aria-label="Στον τοίχο">
          <div className="panel-heading">
            <h2>Στον τοίχο</h2><span>3 × 3</span>
            <button className="jump" onClick={() => jump(editor.current)}>Στο μοτίβο ↑</button>
          </div>
          <div className="wall"><Repeat cells={cells} colors={colors} /></div>
          <p className="hint">Διάλεξε σμάλτο και πάτησε σε μια ψηφίδα του μοτίβου. Η αλλαγή φαίνεται και στις εννέα επαναλήψεις.</p>
        </section>
      </div>
    </main>
  )
}
