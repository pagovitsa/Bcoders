import type { Ref } from 'react'
import { Art } from './Art'
import { paints, type Draft, type Paint } from './model'

const date = '18.07.2027'
const grotesk = '"Arial Black", "DejaVu Sans", Arial, sans-serif'
const roman = 'Georgia, "DejaVu Serif", "Times New Roman", serif'

// Estimate the face size only. SVG sets the final advance without measuring the DOM.
function emWidth(value: string) {
  let em = 0
  for (const letter of value.normalize('NFD')) {
    if (/\p{M}/u.test(letter)) continue
    if (/[\s.,!|:;'ιΙilI]/u.test(letter)) em += 0.35
    else if (/[ΜΩωMW@]/u.test(letter)) em += 0.94
    else em += /\p{Lu}/u.test(letter) ? 0.77 : 0.64
  }
  return em
}

type NameProps = {
  value: string
  center: number
  height: number
  width: number
  headline?: boolean
}

function Name({ value, center, height, width, headline }: NameProps) {
  if (!value) return null
  const em = Math.max(0.35, emWidth(value))
  const tall = /[\p{Lu}]\p{M}|\p{M}{2}/u.test(value.normalize('NFD'))
  const size = Math.min(height / (tall ? 1.42 : 1.14), width / (em * 0.55))
  const advance = Math.min(width, em * size * (headline ? 1.48 : 1.16))
  return (
    <text
      x="0" y={center + size * (tall ? 0.36 : 0.28)}
      fontSize={size} letterSpacing={headline ? -size * 0.036 : 0}
      textLength={advance} lengthAdjust="spacingAndGlyphs" xmlSpace="preserve"
      stroke="currentColor" strokeWidth={size * (headline ? 0.025 : 0.012)}
      strokeLinejoin="round"
    >{value}</text>
  )
}

function Flourish({ color }: { color: string }) {
  return (
    <g fill={color}>
      <path d="M140 -19 L145 -6 L164 -12 L151 -1 L167 7 L146 6 L141 20 L136 6 L119 11 L130 0 L117 -8 L135 -6Z" />
      <path d="M179 -5 L322 -1 L179 2Z M179 7 L292 7 L179 11Z" />
    </g>
  )
}

function Band({ y, live, compact, color }: {
  y: number
  live: boolean
  compact: boolean
  color: string
}) {
  const scale = compact ? 0.72 : 1
  return (
    <g transform={`translate(0 ${y}) scale(${scale})`}>
      <Flourish color={color} />
      <g transform="scale(-1 1)"><Flourish color={color} /></g>
      <text
        y={live ? 10 : 14} fontSize={live ? 28 : 40}
        letterSpacing={live ? 4 : -1}
        textLength={live ? 186 : 212} lengthAdjust="spacingAndGlyphs"
      >{live ? 'ΖΩΝΤΑΝΑ' : date}</text>
    </g>
  )
}

function Stamp({ art, paint: { ink, paper, accent } }: { art: number; paint: Paint }) {
  if (art === 1) {
    return (
      <g fill={accent}>
        <path d="M-11 0 Q-3 -18 2 -12 Q9 -10 -3 0 Q13 -10 12 -1 Q10 7 -3 3 Q7 8 4 14 Q-4 17 -11 0Z" />
        <circle cx="-5" r="3" fill={ink} />
      </g>
    )
  }
  if (art === 2) {
    return (
      <g>
        <circle r="12" fill={ink} />
        <circle r="6" fill={accent} />
        <circle r="2" fill={paper} />
        <path d="M-9 -2 Q-9 -8 -2 -9" fill="none" stroke={paper} strokeWidth="2" />
      </g>
    )
  }
  return (
    <g fill={accent}>
      <path d="M-8 0 Q4 -15 16 0 Q4 15 -8 0 L-15 8 L-14 -8Z" />
      <circle cx="8" cy="-1" r="2" fill={ink} />
    </g>
  )
}

function Invitations({ title, venue, art, palette }: Draft) {
  const paint = paints[palette]
  const longest = Math.max(emWidth(title), emWidth(venue))
  const count = longest > 18 ? 2 : longest > 11 ? 3 : 4
  const width = 720 / count
  return (
    <g transform="translate(0 830)" color={paint.ink} fill={paint.ink}>
      <path d="M0 7H720" stroke={paint.ink} strokeWidth="2" strokeDasharray="8 5" />
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${width * i} 0)`}>
          {i > 0 ? (
            <g>
              <path d="M0 7V130" stroke={paint.ink} strokeWidth="2" strokeDasharray="5 5" />
              <circle cy="7" r="5" />
              <path d="M-6 130 L0 120 L6 130Z" />
            </g>
          ) : null}
          <g transform={`translate(${width / 2} 0)`}>
            <Name value={title} center={42} height={48} width={width - 24} headline />
            <Name value={venue} center={80} height={27} width={width - 24} />
            <text y="115" fontSize="20" textLength="98" lengthAdjust="spacingAndGlyphs">{date}</text>
            <g transform="translate(-67 108)"><Stamp art={art} paint={paint} /></g>
            <g transform="translate(67 108) scale(-1 1)"><Stamp art={art} paint={paint} /></g>
          </g>
        </g>
      ))}
    </g>
  )
}

export function Poster({ state, ref }: { state: Draft; ref: Ref<SVGSVGElement> }) {
  const { title, venue, art, intensity, bonus } = state
  const paint = paints[state.palette]
  const { paper, ink, accent } = paint
  const bird = art === 1
  const record = art === 2
  const head = bonus ? 174 : 246
  const bill = bonus ? 96 : 154
  const artY = bird ? bill : head
  const titleY = bird ? bill + 560 : 0
  const venueY = bird ? 0 : head + 560
  const titleInk = bird || record ? paper : ink
  const venueInk = bird || record ? ink : paper

  return (
    <svg
      ref={ref} xmlns="http://www.w3.org/2000/svg" data-testid="poster"
      viewBox="0 0 720 960" width={720} height={960}
      role="img" aria-label="Αφίσα ζωντανής εμφάνισης, 18.07.2027"
      textAnchor="middle" fontFamily={grotesk} fontWeight="900"
    >
      <rect width="720" height="960" fill={paper} />
      <svg x={0} y={artY} width={720} height={560} viewBox="0 0 720 560">
        <Art art={art} intensity={intensity} paint={paint} />
      </svg>
      <g transform={`translate(360 ${titleY})`} color={titleInk} fill={titleInk}>
        <rect x="-360" y="-2" width="720" height={head + 2} fill={venueInk} />
        <Band y={bonus ? 24 : 34} live={!record} compact={bonus} color={titleInk === ink ? accent : paper} />
        <g fontFamily={bird ? roman : grotesk}>
          <Name value={title} center={bonus ? 107 : 150} height={bonus ? 132 : 192} width={638} headline />
        </g>
      </g>
      <g transform={`translate(360 ${venueY})`} color={venueInk} fill={venueInk}>
        <rect x="-360" y="-2" width="720" height={bill + 2} fill={titleInk} />
        <Name value={venue} center={bonus ? 32 : 54} height={bonus ? 56 : 92} width={630} />
        <Band y={bonus ? 75 : 121} live={record} compact={bonus} color={venueInk === ink ? accent : paper} />
      </g>
      {bonus ? <Invitations {...state} /> : null}
    </svg>
  )
}
