import { useId } from "react"

type Piece = { color: string; index: number }

// Six stencils cover one eighth of the design. Curved borders meet across seams.
function Ornament({ x, y, accent }: { x: number; y: number; accent: string }) {
  if (x === 0) return (
    <>
      <path d="M0 13Q12 29 44 31L31 44Q29 12 13 0L0 0ZM0 28Q29 59 0 98M28 0Q59 29 98 0" />
      <path d="M23 23C70 16 75 54 84 84 54 75 16 70 23 23M80 100A128 128 0 0 0 100 80V90Q96 96 90 100Z" />
      <path fill={accent} d="M0 0H19L15 15 0 19ZM35 35Q63 34 68 68 34 63 35 35" />
    </>
  )
  if (y === 0 && x === 1) return (
    <>
      <path d="M28 0A128 128 0 0 1 0 80V90A135 135 0 0 0 35 0Z" />
      <path d="M20 92C47 66 15 29 87 14 67 34 101 61 20 92M49 89Q83 77 91 47 102 89 49 89" />
      <path fill={accent} d="M68 35Q43 46 43 70Q63 61 68 35" />
    </>
  )
  if (y === 0) return (
    <>
      <path d="M100 0V95L73 46 5 0ZM9 13Q42 22 65 54 20 52 9 13M74 63 85 91 52 76Z" />
      <path fill={accent} d="M100 0V50L86 24 48 0ZM12 78 24 66 36 78 24 90Z" />
    </>
  )
  if (x === 1) return (
    <>
      <path d="M27 100A200 200 0 0 1 100 27V34A194 194 0 0 0 34 100Z" />
      <path d="M46 100A184 184 0 0 1 100 46V49A181 181 0 0 0 49 100Z" />
      <path d="M9 9Q56 10 43 43 10 56 9 9M6 38Q35 55 12 93M38 6Q55 35 93 12M69 69Q99 69 92 92 69 99 69 69" />
      <circle cx="30" cy="30" r="7" fill={accent} />
    </>
  )
  if (y === 1) return (
    <>
      <path d="M0 27A200 200 0 0 1 100 0V6A194 194 0 0 0 0 34Z" />
      <path d="M0 46A184 184 0 0 1 100 16V19A181 181 0 0 0 0 49Z" />
      <path d="M69 97C49 86 13 61 56 36 86 40 84 64 69 97M90 35Q102 57 81 86M40 89Q9 90 12 59Z" />
      <path d="M63 81Q42 61 57 51 71 52 63 81" fill={accent} />
    </>
  )
  return (
    <>
      <path d="M10 10Q66 9 76 76 8 65 10 10M14 100Q39 65 76 100M100 14Q65 39 100 76" />
      <path d="M100 64A36 36 0 0 0 64 100H100Z" />
      <path fill={accent} d="M100 76A24 24 0 0 0 76 100H100ZM26 26Q54 26 58 58 25 54 26 26" />
    </>
  )
}

function Ceramic({ color, index }: Piece) {
  let x = index % 6
  let y = Math.floor(index / 6)
  let rotation = 0
  while (x > 2 || y > 2) {
    const oldX = x
    x = y
    y = 5 - oldX
    rotation += 90
  }
  const pale = color === "#FFF6E3"
  const navy = pale || color === "#E8A129"
  const accent = navy ? "#D43C27" : "#FFB52F"
  return (
    <>
      <rect width="100" height="100" fill="#b9ac92" />
      <rect x="1" y="1" width="98" height="98" rx="3" fill={color} />
      <g transform={`rotate(${rotation} 50 50) ${x < y ? "matrix(0 1 1 0 0 0)" : ""}`}
        fill={navy ? "#163F87" : "#FFF4DD"}>
        <Ornament x={Math.max(x, y)} y={Math.min(x, y)} accent={accent} />
      </g>
      <path fill="#fff" opacity=".1" d="M2 4H98V16Q30 28 2 80Z" />
      <path fill="#fff" opacity=".4" d="M2 93V3Q11 0 95 2L83 5Q25 3 6 6Z" />
      <path fill="#371b0c" opacity=".21" d="M98 4V98H3L10 95Q70 97 94 93Z" />
      <path stroke="#311b0d" strokeLinecap="round" strokeWidth="1.7" opacity=".19"
        transform={`rotate(${index % 4 * 90} 50 50)`} d="M6 26h.7M27 78h.1M71 32h1M78 83h.4M66 31h.1M49 14h.4M18 45h.3" />
    </>
  )
}

export function Glaze(piece: Piece) {
  return <svg viewBox="0 0 100 100" aria-hidden="true"><Ceramic {...piece} /></svg>
}

export function Repeat({ cells, inks }: { cells: number[]; inks: { name: string; color: string }[] }) {
  const id = useId()
  const counts = inks.map((ink, i) => `${ink.name} ${cells.filter(v => v === i).length}`)
  return (
    <svg viewBox="0 0 1800 1800" data-testid="repeat" role="img"
      aria-label={`Εννέα αντίγραφα σε τρεις σειρές. Ψηφίδες σε κάθε πλακίδιο. ${counts.join(", ")}.`}>
      <defs>
        <pattern id={id} width="600" height="600" patternUnits="userSpaceOnUse">
          {cells.map((v, i) => (
            <g key={i} transform={`translate(${i % 6 * 100} ${Math.floor(i / 6) * 100})`}>
              <Ceramic color={inks[v].color} index={i} />
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="1800" height="1800" fill={`url(#${id})`} />
    </svg>
  )
}
