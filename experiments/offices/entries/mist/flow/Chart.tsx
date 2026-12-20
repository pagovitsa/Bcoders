import { useId } from "react"

type Props = { days: number[], now: number[], then: number[], selected: number }
const names = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"]
const baseline = 226
const levels = [0, 1, 2, 3, 4, 5]

export function Chart({ days, now, then, selected }: Props) {
  const hatch = useId()
  const frame = useId()
  const high = Math.max(...days.flatMap(day => [now[day], then[day]]))
  const step = [5, 10, 15, 20, 25, 30, 40, 50].find(unit => unit * 5 >= high) ?? 50
  const y = (count: number) => baseline - 40 * count / step
  const position = (i: number) => `${100 * i / days.length}%`
  const description = days.map(day =>
    `${names[day]}${day === selected ? " (επιλογή)" : ""}, ${now[day]} έναντι ${then[day]}`
  ).join(". ")

  return (
    <>
      <div className="key">
        <span>Αυτή την εβδομάδα</span>
        <span>Την προηγούμενη</span>
      </div>
      <svg className="bars" data-testid="chart" data-count={days.length} height={baseline}
        role="img" aria-label={`Επισκέπτες αυτή την εβδομάδα έναντι της προηγούμενης. ${description}.`}>
        <title>Σύγκριση επισκεπτών ανά ημέρα</title>
        <desc>{description}</desc>
        <defs>
          <pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#fae6d9" />
            <path d="M-1 1L1 -1M-1 7L7 -1M5 7L7 5" stroke="var(--clay)" strokeWidth="2" />
          </pattern>
          <clipPath id={frame}><rect width="100%" height={baseline} /></clipPath>
        </defs>
        <rect x={position(days.indexOf(selected))} width={position(1)} height={baseline} fill="#e1efeb" />
        {levels.map(level => (
          <g key={level} transform={`translate(0 ${y(level * step)})`}>
            <line x2="100%" stroke={level ? "#bfd0cb" : "var(--ink)"} strokeDasharray={level ? "3 3" : "none"} />
            <text x="-7" y="4" textAnchor="end" fill="#456361">{level * step}</text>
          </g>
        ))}
        {days.map((day, i) => {
          const center = position(i + 0.5)
          return (
            <g key={day} textAnchor="middle">
              {[now[day], then[day]].map((count, side) => (
                <g key={side} className={side ? "right" : "left"}>
                  <g clipPath={`url(#${frame})`}>
                    <rect x={center} y={y(count)} height={baseline - y(count) + 40}
                      fill={side ? `url(#${hatch})` : "var(--teal)"} />
                  </g>
                  <text x={center} y={y(count) - 6}>{count}</text>
                </g>
              ))}
            </g>
          )
        })}
      </svg>
    </>
  )
}
