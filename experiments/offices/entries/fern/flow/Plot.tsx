import { useId } from "react"

type Day = { id: number, name: string, current: number, prior: number }
type Props = { series: Day[], selected: number, onSelect: (id: number) => void }

export default function Plot({ series, selected, onSelect }: Props) {
  const uid = useId()
  const highest = Math.max(...series.map(d => Math.max(d.current, d.prior)))
  const step = [5, 10, 15, 20, 25, 30, 40, 50].find(n => n * 5 >= highest) ?? Math.ceil(highest / 5)
  const height = (n: number) => 82 * n / (step * 5)
  const slot = 100 / series.length
  const width = Math.min(9, slot * 0.29)
  const gap = Math.min(1, slot * 0.04)
  const blue = "var(--blue, #173fcf)"
  const orange = "var(--orange, #cc510e)"
  return (
    <figure className="plot">
      <figcaption className="plot-heading">
        <h2>Επισκέπτες ανά ημέρα</h2>
        <div className="legend">
          <span className="prior-key">Προηγούμενη εβδομάδα</span>
          <span className="current-key">Αυτή η εβδομάδα</span>
        </div>
      </figcaption>
      <div className="plot-area">
        <svg data-testid="chart" role="img" width="100%" height="264" overflow="visible"
          aria-labelledby={uid + "-title"} aria-describedby={uid + "-description"}>
          <title id={uid + "-title"}>Επισκέπτες την προηγούμενη και αυτή την εβδομάδα</title>
          <desc id={uid + "-description"}>
            {series.map(d => `${d.name}, από ${d.prior} σε ${d.current}.`).join(" ")}
          </desc>
          <defs>
            <pattern id={uid + "-hatch"} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" fill={orange} opacity=".12" />
              <path d="M-1 1L1 -1M-1 7L7 -1M5 7L7 5" stroke={orange} strokeWidth="2.3" />
            </pattern>
          </defs>
          <rect x={slot * series.findIndex(d => d.id === selected) + "%"} y="2%"
            width={slot + "%"} height="98%" fill={blue} opacity=".08" />
          {[0, 1, 2, 3, 4, 5].map(tick => {
            const y = 88 - height(tick * step) + "%"
            return (
              <g key={tick}>
                <line x2="100%" y1={y} y2={y} stroke="currentColor"
                  strokeOpacity={tick ? 0.21 : 0.85} />
                <text x="-7" y={y} dy=".35em" fontSize="12" textAnchor="end" fill="currentColor">
                  {tick * step}
                </text>
              </g>
            )
          })}
          {series.map((d, i) => {
            const x = slot * (i + 0.5)
            return (
              <g key={d.id}>
                <title>{d.name} · Πριν {d.prior} · Τώρα {d.current}</title>
                <rect x={x - width - gap + "%"} width={width + "%"} y={88 - height(d.prior) + "%"}
                  height={height(d.prior) + "%"} fill={`url(#${uid}-hatch)`} stroke={orange} />
                <rect x={x + gap + "%"} width={width + "%"} y={88 - height(d.current) + "%"}
                  height={height(d.current) + "%"} fill={blue} />
                <text x={x + "%"} y="96%" fontSize="12" fontWeight="600"
                  textAnchor="middle" fill={selected === d.id ? blue : "currentColor"}>
                  {d.name.slice(0, 3)}
                </text>
              </g>
            )
          })}
        </svg>
        <div className="day-picks" role="group" aria-label="Ανάλυση ανά ημέρα">
          {series.map(d => (
            <button type="button" key={d.id} data-testid={`day-${d.id}`} data-value={d.current}
              aria-pressed={selected === d.id} onClick={() => onSelect(d.id)}
              aria-label={`${d.name}, ${d.current} επισκέπτες αυτή την εβδομάδα και ${d.prior} την προηγούμενη`}>
              {d.current}
            </button>
          ))}
        </div>
      </div>
      <p className="plot-hint">Επίλεξε αριθμό για να δεις την κίνηση ανά μουσείο.</p>
    </figure>
  )
}
