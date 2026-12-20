"use client"

import { useState, type KeyboardEvent } from "react"
import { useStored } from "./useStored"
import { Piece, Repeat } from "./Ceramic"
import Bonus from "./Bonus"

const colors = ["#173e43", "#de633d", "#f0b541", "#fbefd1"]
const names = ["Πετρόλ", "Τερακότα", "Ώχρα", "Ιβουάρ"]
const modes = ["Ελεύθερα", "Καθρέφτης", "Περιστροφή"]
const initial: number[] = [
  0, 2, 3, 1, 0, 0,
  0, 3, 3, 1, 3, 2,
  1, 1, 2, 2, 3, 3,
  3, 3, 2, 2, 1, 1,
  2, 3, 1, 3, 3, 0,
  0, 0, 1, 3, 2, 0,
]
function valid(a: number[]): boolean {
  return a.length === 36 && a.every(n => n >= 0 && n < 4)
}

function move(event: KeyboardEvent<HTMLButtonElement>, i: number) {
  const column = i % 6
  const destinations: Record<string, number> = {
    ArrowUp: i - 6,
    ArrowDown: i + 6,
    ArrowLeft: column > 0 ? i - 1 : i,
    ArrowRight: column < 5 ? i + 1 : i,
    Home: event.ctrlKey ? 0 : i - column,
    End: event.ctrlKey ? 35 : i + 5 - column,
  }
  const target = destinations[event.key]
  if (target === undefined) return
  event.preventDefault()
  event.currentTarget.parentElement?.querySelectorAll("button")[target]?.focus()
}

function stroke(i: number, mode: number) {
  const row = Math.floor(i / 6), col = i % 6
  if (mode === 1) return [i, row * 6 + 5 - col]
  const quarter = col * 6 + 5 - row
  return mode === 2 ? [i, quarter, 35 - i, 35 - quarter] : [i]
}

function Mill() {
  return <svg className="mill" viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="4" fill="#173e43" />
    {[0, 90, 180, 270].map(angle => <g key={angle} transform={`rotate(${angle} 32 32)`}>
      <path fill="#de633d" d="M34 28V5H58L34 28Z"/>
      <path fill="#fbefd1" d="M36 30 59 7V18Q58 30 36 30Z"/>
      <circle cx="23" cy="12" r="5" fill="#f0b541"/>
    </g>)}
  </svg>
}

function Icon({ d, flip }: { d: string, flip?: boolean }) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" strokeLinecap="round">
    <path d={d} transform={flip ? "translate(24 0) scale(-1 1)" : undefined}/>
  </svg>
}
const symbols = [
  "M5 5H19V19H5Z",
  "M12 2V22M8 6 2 18H8ZM16 6 22 18H16Z",
  "M4 10Q6 1 16 5L19 8M19 3V8H14M20 14Q18 23 8 19L5 16M5 21V16H10",
]
const turn = "M8 4 3 9 8 14M3 9H15C23 9 23 20 15 20H11"

export default function Studio() {
  const [cells, save, warning] = useStored(initial, valid)
  const [brush, setBrush] = useState(1)
  const [mode, setMode] = useState(0)
  const [past, setPast] = useState<number[][]>([])
  const [future, setFuture] = useState<number[][]>([])
  const [pointer, setPointer] = useState<number | null>(null)
  const [cursor, setCursor] = useState(0)
  const targets = pointer === null ? [] : stroke(pointer, mode)

  function apply(next: number[]) {
    if (next.every((n, i) => n === cells[i])) return
    setPast([...past, cells])
    setFuture([])
    save(next)
  }
  function paint(i: number) {
    const next = [...cells]
    for (const index of stroke(i, mode)) next[index] = brush
    apply(next)
  }
  function step(back: boolean) {
    const from = back ? past : future
    if (!from.length) return
    setPast(back ? past.slice(0, -1) : [...past, cells])
    setFuture(back ? [...future, cells] : future.slice(0, -1))
    save(from[from.length - 1])
  }

  return <main className="ceramics">
    <section className="workshop" aria-label="Σχεδιασμός πλακιδίου">
      <header><Mill/><div><small>ΕΡΓΑΣΤΗΡΙ ΚΕΡΑΜΙΚΗΣ</small><h1>Ψηφίδα</h1></div></header>
      <p className="caption">Διάλεξε χρώμα και πάτησε μια ψηφίδα.<span>6 × 6</span></p>
      <div className="bench">
        <div className="tools">
          <div className="inks" role="group" aria-label="Χρώμα">
            <small>ΧΡΩΜΑ</small>
            {names.map((name, i) =>
              <button key={i} data-testid={`ink-${i}`} aria-pressed={brush === i} onClick={() => setBrush(i)}>
                <span style={{backgroundColor: colors[i], color: i === 0 ? "#fff" : "#182421"}}>
                  {brush === i && <Icon d="M5 12 10 17 20 6"/>}
                </span>{name}
              </button>)}
          </div>
          <div className="modes" role="group" aria-label="Συμμετρία">
            <small>ΣΥΜΜΕΤΡΙΑ</small>
            {modes.map((name, i) =>
              <button key={i} data-testid={`mode-${i}`} aria-pressed={mode === i} onClick={() => setMode(i)}>
                <Icon d={symbols[i]}/>{name}
              </button>)}
          </div>
        </div>
        <div className="board" role="group" aria-label="Μοτίβο έξι επί έξι. Μετακινήσου με τα βέλη και βάψε με το πλήκτρο διαστήματος.">
          {cells.map((ink, i) =>
            <button key={i} data-testid={`cell-${i}`} data-value={ink} data-preview={targets.includes(i)}
              aria-label={`Σειρά ${Math.floor(i / 6) + 1}, στήλη ${i % 6 + 1}, ${names[ink]}`}
              tabIndex={i === cursor ? 0 : -1} onKeyDown={event => move(event, i)}
              onMouseEnter={() => setPointer(i)} onMouseLeave={() => setPointer(null)}
              onFocus={() => { setCursor(i); setPointer(i) }} onBlur={() => setPointer(null)} onClick={() => paint(i)}>
              <Piece index={i} color={colors[cells[i]]}/>
            </button>)}
        </div>
        <div className="history">
          <button data-testid="undo" disabled={!past.length} onClick={() => step(true)}><Icon d={turn}/>Αναίρεση</button>
          <button data-testid="redo" disabled={!future.length} onClick={() => step(false)}><Icon d={turn} flip/>Εκ νέου</button>
          <button data-testid="reset" onClick={() => apply(initial)}>Αρχικό σχέδιο</button>
        </div>
      </div>
      {warning && <p role="status">{warning}</p>}
    </section>
    <section className="surface" aria-label="Προεπισκόπηση">
      <header><div><small>ΠΡΟΕΠΙΣΚΟΠΗΣΗ</small><h2>Η σύνθεση</h2></div></header>
      <p className="caption">Το μοτίβο σε εννέα πλακίδια.<span>3 × 3</span></p>
      <div className="wall"><Repeat cells={cells} colors={colors}/></div>
      <Bonus cells={cells} brush={brush} names={names} colors={colors}/>
    </section>
  </main>
}
