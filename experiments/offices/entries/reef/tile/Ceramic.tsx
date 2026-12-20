import { useId } from "react"

const square = { display: "block", width: "100%", height: "auto" }
type Tile = { index: number; color: string }

function Rosette() {
  return (
    <>
      <path d="M47 0A47 47 0 0 1 0 47M37 0A37 37 0 0 1 0 37"
        fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M42 0A42 42 0 0 1 0 42" stroke="currentColor"
        fill="none" strokeWidth="4" opacity=".38" />
      <path d="M0 0L28 0Q15 7 6 6Q7 15 0 28Z
               M8 8Q22 9 23 23Q9 22 8 8Z" opacity=".85" />
      <circle cx="30" cy="12" r="2" />
      <circle cx="12" cy="30" r="2" />
    </>
  )
}

function Glaze({ index, color }: Tile) {
  // Reflect alternate squares, so each arc meets the same radius across the joint.
  const flip = (Math.floor(index / 6) + index) % 2 === 1
  const ink = color === "#173e43" ? "#fbefd1" : "#173e43"
  return (
    <>
      <rect width="100" height="100" fill={color} shapeRendering="crispEdges" />
      <path d="M0 0H100L0 100Z" fill="#fff" opacity=".06" />
      <path d="M0 0H100L96 4H4V96L0 100Z" fill="#fff" opacity=".2" />
      <path d="M100 0V100H0L4 96H96V4Z" fill="#112d33" opacity=".15" />
      <g transform={flip ? "translate(100 0) scale(-1 1)" : undefined}
        color={ink} fill={ink} opacity=".68">
        <Rosette />
        <g transform="rotate(180 50 50)"><Rosette /></g>
        <path d="M0 100Q7 59 42 58Q41 93 0 100ZM100 0Q59 7 58 42Q93 41 100 0Z"
          fill="none" stroke={ink} strokeWidth="2" />
        <path d="M8 92Q14 74 35 65Q26 86 8 92ZM92 8Q86 26 65 35Q74 14 92 8Z"
          opacity=".54" />
        <path d="M50 37Q51 49 63 50Q51 51 50 63Q49 51 37 50Q49 49 50 37Z" />
      </g>
      <path d="M8 34L8 10L32 8L10 12Z" fill="#fff" opacity=".47" />
      <path d="M14 53h1M39 18h2M78 42h1M59 85h1M57 7h1M71 75h2"
        stroke="#fff" strokeWidth="1.7" strokeLinecap="round" opacity=".38" />
    </>
  )
}

export function Piece({ index, color }: Tile) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" style={square}>
      <Glaze index={index} color={color} />
    </svg>
  )
}

export function Repeat({ cells, colors }: { cells: number[]; colors: string[] }) {
  const motif = useId()
  return (
    <svg role="img" aria-label="Το σχέδιό σου σε τρεις σειρές των τριών επαναλήψεων"
      data-testid="repeat" viewBox="0 0 1800 1800" style={square}>
      <defs>
        <g id={motif}>
          {cells.map((paint, index) => (
            <g key={index} transform={`translate(${(index % 6) * 100} ${Math.floor(index / 6) * 100})`}>
              <Glaze index={index} color={colors[paint]} />
            </g>
          ))}
        </g>
      </defs>
      {Array.from({ length: 9 }, (_, i) => (
        <use key={i} href={`#${motif}`} x={(i % 3) * 600} y={Math.floor(i / 3) * 600} />
      ))}
    </svg>
  )
}
