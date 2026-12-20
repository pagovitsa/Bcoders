import { useId } from "react"

type Glaze = { index: number, ink: number, colors: string[] }

function Ornament({ index, ink, colors }: Glaze) {
  const column = index % 6
  const row = Math.floor(index / 6)
  const x = Math.min(column, 5 - column)
  const y = Math.min(row, 5 - row)
  const layer = x + y
  const inner = layer > 2
  const ground = colors[ink]
  const edge = colors[ink === 1 ? 0 : 1]
  const light = colors[ink === 0 ? 1 : 0]
  const accent = colors[inner ? 2 : 3]
  const mirrorX = column < 3 ? 1 : -1
  const mirrorY = row < 3 ? 1 : -1
  const direction = [
    "translate(50 50)",
    `scale(${mirrorX} ${mirrorY})`,
    x > y ? "matrix(0 1 1 0 0 0)" : "",
    inner ? "matrix(0 -1 -1 0 0 0)" : "",
    "translate(-50 -50)",
  ].join(" ")

  // Two rosettes meet along a diagonal band of leaves.
  return (
    <g transform={direction}>
      <rect width="100" height="100" fill={ground} />
      {(layer === 0 || layer === 4) && <>
        <path d="M0 100A100 100 0 0 0 100 0V100Z" fill={accent} />
        <path d="M0 89A89 89 0 0 0 89 0" fill="none" stroke={edge} strokeWidth="3" />
        <path fill={edge} d={inner
          ? "M0 0H76L37 19L57 57L19 37L0 76Z"
          : "M0 0C45 3 55 18 55 55C18 55 3 45 0 0Z"} />
        <path d="M6 6Q29 14 42 42Q14 29 6 6Z" fill={ground} />
        <path d="M0 14A14 14 0 0 0 14 0H0Z" fill={accent} />
        <path d="M0 6A6 6 0 0 0 6 0H0Z" fill={ground} />
        {!inner && <path d="M63 0A7 7 0 0 0 77 0Z M0 63A7 7 0 0 1 0 77Z" fill={accent} />}
      </>}
      {(layer === 1 || layer === 3) && <>
        <path d="M0 100A100 100 0 0 0 100 0V100Z" fill={edge} />
        <path d="M0 92A92 92 0 0 0 92 0" fill="none" stroke={light} strokeWidth="4" />
        <path d="M0 9Q32 37 0 78Z M9 0Q37 32 78 0Z" fill={light} />
        <path d="M22 22Q46 27 57 57Q27 46 22 22Z" fill={light} />
        <circle cx="38" cy="38" r="5" fill={ground} />
      </>}
      {layer === 2 && x !== y && <>
        <path d="M0 100Q0 8 92 8Q92 100 0 100Z" fill={light} />
        <path d="M0 100Q20 36 79 21Q36 80 0 100Z" fill={ground} />
        <path d="M0 100L48 52Q40 96 0 100Z" fill={colors[ink === 2 ? 3 : 2]} />
        <path d="M0 85A15 15 0 0 1 15 100H0Z" fill={light} />
        <path d="M0 91A9 9 0 0 1 9 100H0Z" fill={colors[3]} />
      </>}
      {layer === 2 && x === y && <>
        {[0, 90, 180, 270].map(angle => (
          <path key={angle} transform={`rotate(${angle} 50 50)`}
            d="M50 2Q80 49 50 44Q20 49 50 2Z" fill={light} />
        ))}
        <path d="M50 31L69 50L50 69L31 50Z" fill={ground} />
        <path d="M50 37L63 50L50 63L37 50Z" fill={colors[3]} />
      </>}
    </g>
  )
}

function Tile(props: Glaze) {
  return (
    <g>
      <Ornament {...props} />
      <path d="M0 0H100V18Q51 23 0 84Z" fill="white" opacity=".055" />
      <path d="M2 98V2H98" fill="none" stroke="white" strokeWidth="3" opacity=".29" />
      <path d="M2 98H98V2" fill="none" stroke="#351c08" strokeWidth="4" opacity=".2" />
      <rect x=".6" y=".6" width="98.8" height="98.8" rx="3" fill="none" stroke="#eee1c5" strokeWidth="1.2" />
    </g>
  )
}

export function Chip(props: Glaze) {
  return <svg viewBox="0 0 100 100" aria-hidden="true"><Tile {...props} /></svg>
}

export function Repeat({ cells, colors }: { cells: number[], colors: string[] }) {
  const motif = useId()
  return (
    <svg data-testid="repeat" role="img" aria-label="Το μοτίβο σε τρεις σειρές των τριών"
      viewBox="0 0 1800 1800">
      <defs>
        <g id={motif}>
          {cells.map((ink, i) => (
            <g key={i} transform={`translate(${i % 6 * 100} ${Math.floor(i / 6) * 100})`}>
              <Tile index={i} ink={ink} colors={colors} />
            </g>
          ))}
        </g>
      </defs>
      {Array.from({ length: 9 }, (_, i) => (
        <use key={i} href={`#${motif}`} x={i % 3 * 600} y={Math.floor(i / 3) * 600} />
      ))}
    </svg>
  )
}
