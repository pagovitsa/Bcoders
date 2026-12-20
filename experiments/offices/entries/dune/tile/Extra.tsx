import { useState } from "react"

type Props = { cells: number[]; inks: { name: string; color: string }[] }

export function Extra({ cells, inks }: Props) {
  const [open, setOpen] = useState(false)
  const [columns, setColumns] = useState(18)
  const [rows, setRows] = useState(18)
  const [reserve, setReserve] = useState(false)
  const wall = Array.from({ length: columns * rows }, (_, n) => {
    const x = n % columns
    const y = Math.floor(n / columns)
    return { x, y, color: cells[(y % 6) * 6 + x % 6] }
  })
  const counts = inks.map((_, i) => wall.filter(piece => piece.color === i).length)
  const spare = counts.map(n => reserve ? Math.ceil(n / 10) : 0)
  const total = wall.length + spare.reduce((a, b) => a + b, 0)

  return (
    <div className="materials">
      <button data-testid="bonus" aria-pressed={open} onClick={() => setOpen(!open)}>
        Υλικά για τον τοίχο <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <section data-testid="benefit" aria-label="Υπολογισμός υλικών">
          <p>Δώσε τις διαστάσεις σε ψηφίδες. Το σχέδιο ξεκινά επάνω αριστερά και σταματά στα όρια του τοίχου.</p>
          <div className="measure">
            <label>Πλάτος <b>{columns}</b>
              <input type="range" min="6" max="30" value={columns} onChange={e => setColumns(+e.target.value)} />
            </label>
            <label>Ύψος <b>{rows}</b>
              <input type="range" min="6" max="30" value={rows} onChange={e => setRows(+e.target.value)} />
            </label>
          </div>
          <div className="bill">
            <svg viewBox={`0 0 ${columns} ${rows}`} role="img"
              aria-label={`Χάρτης χρωμάτων τοίχου, ${columns} στήλες επί ${rows} σειρές`}>
              {wall.map(({ x, y, color }, i) => (
                <rect key={i} x={x} y={y} width="1" height="1" fill={inks[color].color}
                  stroke="#81725d" strokeWidth=".04" />
              ))}
            </svg>
            <div aria-live="polite">
              <h3>{total} ψηφίδες</h3>
              {inks.map(({ color, name }, i) => (
                <div className="item" key={name}>
                  <i style={{ backgroundColor: color }} /> {name}
                  <strong>{counts[i]}{reserve && <small> + {spare[i]}</small>}</strong>
                </div>
              ))}
            </div>
          </div>
          <label className="spares">
            <input type="checkbox" checked={reserve} onChange={() => setReserve(!reserve)} />
            10% επιπλέον ανά χρώμα για φθορές, με στρογγυλοποίηση προς τα πάνω
          </label>
        </section>
      )}
    </div>
  )
}
