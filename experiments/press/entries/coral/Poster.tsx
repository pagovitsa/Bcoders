import { memo, type Ref } from "react"
import { palettes, performers, type Draft, type Palette } from "./design"

const date = "18.07.2027"
const Illustration = memo(function Illustration({ art, palette, intensity }: Pick<Draft, "art" | "palette" | "intensity">) {
  const { Art } = performers[art]
  return <Art p={palettes[palette]} intensity={intensity} />
})

// Estimate the desired width in ems. The SVG length is explicit so a different
// system font on the recipient's device cannot push the type into the artwork.
function measure(text: string) {
  let em = 0
  for (const glyph of text) {
    if (/\p{M}/u.test(glyph)) continue
    if (/[\s.,:;!|ιίΙilI]/u.test(glyph)) em += 0.34
    else if (/[ΩΨΜΘωώWMm@]/u.test(glyph)) em += 0.93
    else if (/\p{Lu}/u.test(glyph)) em += 0.78
    else em += 0.66
  }
  return Math.max(0.35, em)
}

function splitLabel(value: string) {
  const glyphs = value.match(/\P{M}\p{M}*|\p{M}+/gu) ?? []
  const middle = Math.ceil(glyphs.length / 2)
  let cut = middle
  let cost = Infinity
  for (let i = 1; i < glyphs.length; i++) {
    const distance = Math.abs(i - middle) + (/\s/.test(glyphs[i - 1]) ? 0 : glyphs.length / 5)
    if (distance < cost) {
      cut = i
      cost = distance
    }
  }
  return [glyphs.slice(0, cut).join(""), glyphs.slice(cut).join("")]
}

type LabelProps = {
  value: string
  x: number
  center: number
  width: number
  max: number
  secondLine?: number
  italic?: boolean
}

function Lettering({ value, x, center, width, max, secondLine, italic }: LabelProps) {
  if (!value.trim()) return null
  const wrap = secondLine !== undefined && measure(value) * secondLine > width * 1.18
  const lines = wrap ? splitLabel(value) : [value]
  const widths = lines.map(measure)
  const size = Math.min(wrap ? secondLine : max, width * 1.25 / Math.max(...widths))
  const first = center + size * (wrap ? -0.25 : 0.3)
  return (
    <text x={x} y={first} fontSize={size} fontStyle={italic ? "italic" : "normal"}
      xmlSpace="preserve" letterSpacing={-size * 0.035}>
      {lines.map((line, i) => (
        <tspan key={i} x={x} y={first + i * size * 1.1}
          textLength={Math.min(width, widths[i] * size)} lengthAdjust="spacingAndGlyphs">{line}</tspan>
      ))}
    </text>
  )
}

function Gig({ p }: { p: Palette }) {
  const wave = "M459 45q18-20 36 0t36 0t36 0t36 0t36 0t36 0"
  return (
    <g>
      <path d={wave} stroke={p.pop} strokeWidth="10" fill="none" />
      <path d={wave} stroke={p.pop} strokeWidth="10" fill="none" transform="translate(0 19)" />
      <text x="455" y="130" fontSize="44" textLength="227" lengthAdjust="spacingAndGlyphs">{date}</text>
      <text x="457" y="164" fontSize="20" letterSpacing="0.8"
        textLength="224" lengthAdjust="spacingAndGlyphs">ΖΩΝΤΑΝΗ ΜΟΥΣΙΚΗ</text>
    </g>
  )
}

function VenueMark({ p, center }: { p: Palette; center: number }) {
  return (
    <g transform={`translate(548 ${center - 34})`}>
      <rect width="136" height="68" fill={p.pop} />
      <path d="M0 0h34v34H0zM68 0h34v34H68zM34 34h34v34H34zM102 34h34v34h-34z" />
    </g>
  )
}

function Invitations({ title, venue, p }: { title: string; venue: string; p: Palette }) {
  return (
    <g>
      <rect x="0" y="820" width="720" height="140" fill={p.ink} />
      <path d="M0 820H720M360 820V960" fill="none" stroke={p.paper} strokeWidth="5" strokeDasharray="9 7" />
      {[0, 360].map(x => (
        <g key={x} fill={p.paper}>
          <Lettering value={title} x={x + 20} center={855} width={275} max={45} italic />
          <Lettering value={venue} x={x + 20} center={897} width={312} max={26} />
          <text x={x + 20} y="940" fontSize="17" textLength="142" lengthAdjust="spacingAndGlyphs">ΠΡΟΣΚΛΗΣΗ</text>
          <text x={x + 215} y="940" fontSize="20" textLength="122" lengthAdjust="spacingAndGlyphs">{date}</text>
          <path fill={p.pop} transform={`translate(${x + 320} 854)`}
            d="M0-22 5-7 16-15 9-4 23 0 7 5 15 16 4 9 0 23-5 7-16 15-9 4-23 0-7-5-15-16-4-9Z" />
        </g>
      ))}
    </g>
  )
}

// Replace control codes outside the XML character set in the printable copy.
function printable(value: string) {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/gu, "\ufffd")
}

export const Poster = memo(function Poster({ draft, ref }: { draft: Draft; ref: Ref<SVGSVGElement> }) {
  const { art, palette, intensity, bonus } = draft
  const p = palettes[palette]
  const title = printable(draft.title)
  const venue = printable(draft.venue)
  const footer = bonus ? 755 : 892
  return (
    <svg ref={ref} data-testid="poster" xmlns="http://www.w3.org/2000/svg"
      width="720" height="960" viewBox="0 0 720 960" fill={p.ink}
      fontFamily="Arial, DejaVu Sans, sans-serif" fontWeight="900"
      role="img" aria-label={`Αφίσα συναυλίας · ${title} · ${date} · ${venue}`}>
      <rect width="720" height="960" fill={p.paper} />
      <Lettering value={title} x={26} center={115} width={394} max={170} secondLine={82} italic />
      <Gig p={p} />
      {bonus && [0, 1].map(side => (
        <g key={side} transform={side ? "translate(720 0) scale(-1 1)" : undefined}>
          <path d="M0 230L54 425 0 310ZM0 675L54 480 0 595Z" fill={p.accent} />
          <path d="M0 395L60 454 0 514Z" fill={p.pop} />
        </g>
      ))}
      <g transform={bonus ? "translate(72 210) scale(.8)" : "translate(0 220)"}>
        <Illustration art={art} palette={palette} intensity={intensity} />
      </g>
      <Lettering value={venue} x={31} center={footer} width={484} max={79} secondLine={44} />
      <VenueMark p={p} center={footer} />
      {bonus && <Invitations title={title} venue={venue} p={p} />}
    </svg>
  )
})
