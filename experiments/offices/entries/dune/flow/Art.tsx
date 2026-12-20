import { useId } from "react"
import type { Point } from "./Studio"

export function Chart({ points, selected }: { points: Point[]; selected: number }) {
  const hatch = useId()
  const max = Math.max(...points.flatMap(p => [p.now, p.then]))
  const step = [10, 15, 20, 25, 30, 40, 50].find(n => n * 5 >= max) ?? Math.ceil(max / 5)
  const x = (slots: number) => (100 * slots / points.length) + "%"
  const bar = points.length === 2 ? 0.18 : 0.31
  const baseline = 198
  const description = points.map(p =>
    p.label + (p.day === selected ? " (επιλογή)" : "") + ", " + p.now + " έναντι " + p.then
  ).join(". ")

  return (
    <svg data-testid="chart" className="columns" height="236" role="img"
      aria-label={"Επισκέπτες αυτή την εβδομάδα έναντι της προηγούμενης. " + description + "."}>
      <defs>
        <pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="var(--paper)" />
          <path d="M-1 1L1 -1M-1 7L7 -1M5 7L7 5" stroke="var(--ink)" strokeWidth="2.6" />
        </pattern>
      </defs>
      <rect x={x(points.findIndex(p => p.day === selected) + 0.04)}
        width={x(0.92)} y="4" height="230" fill="var(--wash)" />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <g key={i} transform={"translate(0 " + (baseline - i * 34) + ")"}>
          <text x="-7" y="5" textAnchor="end">{i * step}</text>
          <line x2="100%" stroke="var(--ink)" opacity={i ? 0.21 : 0.8} />
        </g>
      ))}
      {points.map(({ day, label, now, then }, index) => {
        const center = index + 0.5
        return (
          <g key={day} textAnchor="middle">
            {[now, then].map((value, series) => {
              const height = 34 * value / step
              const left = center + (series ? 0.04 : -bar - 0.04)
              return (
                <g key={series}>
                  {value === 0
                    ? <line x1={x(left)} x2={x(left + bar)} y1={baseline} y2={baseline}
                        stroke={series ? "var(--ink)" : "var(--accent)"} strokeWidth="3" />
                    : <rect x={x(left)} width={x(bar)} y={baseline - height} height={height}
                        fill={series ? "url(#" + hatch + ")" : "var(--accent)"} />}
                  <text className="count" x={x(left + bar / 2)} y={baseline - height - 7}>
                    {value}
                  </text>
                </g>
              )
            })}
            <text x={x(center)} y="220" fontWeight={day === selected ? 800 : 500}>
              {points.length === 2 ? label : label.slice(0, 3)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
