import type { Ink, PosterProps } from "./spec"
import { palettes, plates } from "./series"

const date = "18.07.2027"
const serif = "Georgia, 'DejaVu Serif', 'Times New Roman', serif"
const sans = "Arial, 'DejaVu Sans', sans-serif"

// Keep a combining accent with its letter and every space on its original side.
function breakLines(text: string, limit: number) {
  const letters = text.match(/\P{M}\p{M}*|\p{M}+/gu) ?? []
  if (letters.length <= limit) return [letters]
  const middle = Math.ceil(letters.length / 2)
  let split = middle
  for (let distance = 0; distance <= letters.length / 6; distance++) {
    const gap = [middle - distance, middle + distance].find(i => /\s/.test(letters[i - 1]))
    if (gap !== undefined) {
      split = gap
      break
    }
  }
  return [letters.slice(0, split), letters.slice(split)]
}

type TypeBlockProps = {
  lines: string[][]
  x: number
  y: number
  width: number
  size: number
}

// Reserve the same cap height on both lines. Each has its own fixed advance
// so the print also fits machines with different Greek font metrics.
function TypeBlock({ lines, x, y, width, size }: TypeBlockProps) {
  const count = Math.max(...lines.map(line => line.length))
  if (!count) return null
  const em = Math.min(size, width / (0.56 * count))
  return (
    <g fontSize={em} xmlSpace="preserve">
      {lines.map((line, i) => {
        const baseline = y + em * (0.33 + (i - (lines.length - 1) / 2) * 1.22)
        const value = line.join("")
        return (
          <text key={i} x={x} y={baseline} lengthAdjust="spacingAndGlyphs"
            textLength={value.trim() ? Math.min(width, em * 0.85 * line.length) : undefined}>
            {value}
          </text>
        )
      })}
    </g>
  )
}

function Flourish({ art, colors }: { art: number; colors: Ink }) {
  if (art === 1) {
    return (
      <path fill={colors.red} d="M-31 -26 Q-18 -9 14 -5 L32 4
        Q9 5 -19 32 Q-13 12 3 3 Q-19 2 -31 -26Z" />
    )
  }
  if (art === 2) {
    return (
      <path fill={colors.gold} d="M0 -52 Q3 -3 31 0 Q3 3 0 52
        Q-3 3 -31 0 Q-3 -3 0 -52Z M-25 -37 L-19 -31 L-25 -25 L-31 -31Z" />
    )
  }
  return (
    <g fill={colors.gold}>
      <path d="M-29 -48 Q0 -42 20 -14 Q-11 -18 -29 -48
        M-35 -6 Q-9 -16 25 0 Q-8 12 -35 -6
        M-29 44 Q-12 17 20 12 Q0 37 -29 44" />
      <circle cx="32" cy="0" r="5" fill={colors.red} />
    </g>
  )
}

function Billing({ accent, venue }: { accent: string; venue: string[][] }) {
  return (
    <g fontFamily={sans}>
      <path d="M38 813 L96 811 V815Z M682 813 L624 811 V815Z" />
      <text x="217" y="825" fontSize="31" letterSpacing="4"
        textLength="204" lengthAdjust="spacingAndGlyphs">ΣΥΝΑΥΛΙΑ</text>
      <path fill={accent} d="M348 789 L352 807 L369 813 L352 818
        L348 837 L344 818 L327 813 L344 807Z" />
      <text x="490" y="828" fontSize="44" letterSpacing="1"
        textLength="230" lengthAdjust="spacingAndGlyphs">{date}</text>
      <TypeBlock lines={venue} x={360} y={892} width={636} size={venue.length === 1 ? 61 : 36}/>
    </g>
  )
}

function Reminders({ title, venue, colors }: {
  title: string[][]
  venue: string[][]
  colors: Ink
}) {
  return (
    <g fill={colors.ink} aria-hidden="true">
      <path stroke={colors.ink} strokeWidth="1.5" strokeDasharray="6 4" d="M0 768H720" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`translate(${i * 90} 960) rotate(-90)`}>
          {i > 0 && <path stroke={colors.ink} strokeDasharray="5 4" d="M0 0H192"/>}
          <g fontFamily={serif}>
            <TypeBlock lines={title} x={96} y={24} width={164} size={title.length === 1 ? 28 : 14}/>
          </g>
          <TypeBlock lines={venue} x={96} y={55} width={164} size={venue.length === 1 ? 18 : 10}/>
          <text x="96" y="81" letterSpacing="1.5" fontSize="15"
            textLength="102" lengthAdjust="spacingAndGlyphs">{date}</text>
          <path fill={colors.red} d="M21 76 L29 72 L37 76 L29 80Z M155 76 L163 72 L171 76 L163 80Z"/>
        </g>
      ))}
    </g>
  )
}

export function Poster({ draft, svgRef }: PosterProps) {
  const { art, palette, intensity, slips } = draft
  const { Art } = plates[art]
  const colors = palettes[palette].colors
  const { paper, ink, red, gold } = colors
  const birds = art === 1
  const title = breakLines(draft.title, 12)
  const venue = breakLines(draft.venue, 20)
  const short = title.length === 1 && title[0].length <= 3
  return (
    <svg ref={svgRef} data-testid="poster" xmlns="http://www.w3.org/2000/svg"
      width="720" height="960" viewBox="0 0 720 960" role="img"
      aria-label={`Συναυλία ${draft.title} · ${draft.venue} · ${date}`}
      fontFamily={sans} fontWeight="700" textAnchor="middle">
      <rect width="720" height="960" fill={paper}/>
      {slips && <rect x="82" y="16" width="556" height="736" fill="none" stroke={ink} strokeWidth="2"/>}
      <g transform={slips ? "translate(90 24) scale(.75)" : undefined} fill={birds ? ink : paper}>
        <rect width="720" height="960" fill={birds ? paper : ink}/>
        <svg x="0" y={birds ? 240 : 0} width="720" height="540"
          viewBox="0 0 720 540" overflow="hidden">
          <Art colors={colors} intensity={intensity}/>
        </svg>
        <g transform={`translate(0 ${birds ? 121 : 661})`} fontFamily={birds ? sans : serif}
          fontWeight="900">
          {short && (
            <g>
              <g transform="translate(57 0)"><Flourish art={art} colors={colors}/></g>
              <g transform="translate(663 0) scale(-1 1)"><Flourish art={art} colors={colors}/></g>
            </g>
          )}
          <TypeBlock lines={title} x={360} y={0} width={short ? 500 : 636}
            size={title.length === 1 ? 192 : 91}/>
        </g>
        <Billing accent={birds ? red : gold} venue={venue}/>
      </g>
      {slips && <Reminders title={title} venue={venue} colors={colors}/>}
    </svg>
  )
}
