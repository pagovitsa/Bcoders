import { useId } from "react"

type ChartProps = {
  now: number[]
  then: number[]
  days: number[]
  day: number
}

const names = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"]
const plum = "#5d326c"
const slate = "#62798c"
const ink = "#394e5e"
const percent = (n: number) => `${n}%`

export default function Chart({ now, then, days, day }: ChartProps) {
  const hatch = useId()
  const maximum = Math.max(...days.flatMap(d => [now[d], then[d]]))
  const interval = [5, 10, 15, 20, 25, 30, 40, 50].find(n => n * 5 >= maximum) ?? Math.ceil(maximum / 5)
  const ticks = Array.from({ length: 6 }, (_, i) => interval * i)
  const height = (value: number) => 76 * value / (interval * 5)
  const baseline = 84
  const group = 88 / days.length
  const middle = (i: number) => 11 + group * (i + 0.5)
  const bar = Math.min(9, group * 0.3)
  const selected = middle(days.indexOf(day))

  // Percent coordinates keep the type at reading size even on a narrow page.
  return (
    <svg data-testid="chart" role="img" aria-label="Επισκέπτες ανά ημέρα την προηγούμενη και την τρέχουσα εβδομάδα"
      style={{ display: "block", width: "100%", height: "auto", aspectRatio: "2.2",
        minHeight: 208, maxHeight: 316, fontVariantNumeric: "tabular-nums" }}
      fontFamily="system-ui, sans-serif" fontSize="12" fill={ink}>
      <desc>
        {days.map(d => `${names[d]}, ${then[d]} την προηγούμενη εβδομάδα και ${now[d]} αυτή την εβδομάδα.`).join(" ")}
      </desc>
      <defs>
        <pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill={slate} />
          <path d="M0 6L6 0" stroke="white" opacity=".35" />
        </pattern>
      </defs>
      <rect x={percent(selected - group * 0.48)} y="2%" width={percent(group * 0.96)}
        height="97%" rx="5" fill={plum} opacity=".08" />
      {ticks.map(tick => {
        const y = percent(baseline - height(tick))
        return (
          <g key={tick}>
            <text x="9.5%" y={y} dy=".35em" textAnchor="end">{tick}</text>
            <line x1="11%" x2="99%" y1={y} y2={y} stroke={slate}
              opacity={tick ? 0.38 : 1} strokeDasharray={tick ? "2 4" : undefined} />
          </g>
        )
      })}
      {days.map((d, i) => {
        const center = middle(i)
        const active = day === d
        return (
          <g key={d} textAnchor="middle">
            {[then[d], now[d]].map((count, series) => {
              const x = center + (series ? 0.6 : -0.6) * bar
              return count === 0 ? (
                <text key={series} x={percent(x)} y="81%" fill={series ? plum : ink}>0</text>
              ) : (
                <rect key={series} x={percent(x - bar / 2)} width={percent(bar)}
                  y={percent(baseline - height(count))} height={percent(height(count))}
                  fill={series ? plum : `url(#${hatch})`} />
              )
            })}
            <text x={percent(center)} y="92%" dy=".35em"
              fontWeight={active ? 750 : 500} fill={active ? plum : ink}>
              {names[d].slice(0, 3)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
