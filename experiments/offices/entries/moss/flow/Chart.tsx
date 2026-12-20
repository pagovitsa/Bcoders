import { useId } from "react"

export const weekdays = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"]
const labels = ["Δευ", "Τρί", "Τετ", "Πέμ", "Παρ", "Σάβ", "Κυρ"]
const green = "#07554b"
const rust = "#b14823"

type Props = {
  series: { day: number, now: number, then: number }[]
  focus: number
  select: (day: number) => void
}

export default function Chart({ series, focus, select }: Props) {
  const stripe = useId()
  const max = Math.max(...series.flatMap(row => [row.now, row.then]))
  const step = [10, 15, 20, 25, 30, 40, 50].find(n => 5 * n >= max) ?? 50
  const band = 100 / series.length
  const width = Math.min(5, band * 0.32)
  const baseline = 85
  const height = (value: number) => value * 16 / step
  const description = series.map(({ day, now, then }) =>
    `${weekdays[day]} ${now} έναντι ${then}`
  ).join(", ")

  return (
    <section className="comparison" aria-label="Σύγκριση εβδομάδων">
      <div className="chartHeading">
        <h2>Επισκέπτες ανά ημέρα</h2>
        <div className="legend">
          <span className="currentKey"><i aria-hidden="true" />Αυτή την εβδομάδα</span>
          <span className="priorKey"><i aria-hidden="true" />Προηγούμενη</span>
        </div>
      </div>
      <div className="plot">
        <svg data-testid="chart" className="bars" width="100%" height="250" overflow="visible"
          role="img" aria-label={`Επισκέπτες αυτή την εβδομάδα έναντι της προηγούμενης. ${description}.`}>
          <defs>
            <pattern id={stripe} width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M-1 1L1 -1M0 6L6 0M5 7L7 5" stroke={rust} strokeWidth="2.5" />
            </pattern>
          </defs>
          <rect x={`${series.findIndex(row => row.day === focus) * band}%`} width={`${band}%`}
            height="100%" fill={green} opacity=".08" />
          {[0, 1, 2, 3, 4, 5].map(tick => {
            const y = `${baseline - 16 * tick}%`
            return (
              <g key={tick}>
                <line x2="100%" y1={y} y2={y} stroke="currentColor"
                  opacity={tick ? .22 : .8} strokeDasharray={tick ? "3 4" : undefined} />
                <text x="-7" y={y} dy=".35em" textAnchor="end" fill="currentColor" fontSize="12">
                  {tick * step}
                </text>
              </g>
            )
          })}
          {series.map(({ day, now, then }, index) => {
            const middle = (index + .5) * band
            return (
              <g key={day}>
                {[now, then].map((value, i) => {
                  const center = middle + (i ? 1 : -1) * width * .62
                  const color = i ? rust : green
                  return value === 0
                    ? <circle key={i} cx={`${center}%`} cy="85%" r="3" fill="white" stroke={color} strokeWidth="2" />
                    : <rect key={i} x={`${center - width / 2}%`} width={`${width}%`}
                        y={`${baseline - height(value)}%`} height={`${height(value)}%`}
                        fill={i ? `url(#${stripe})` : color} stroke={i ? color : "none"} />
                })}
                <text x={`${middle}%`} y="95%" dy=".22em" textAnchor="middle" fill="currentColor"
                  fontSize="13" fontWeight={day === focus ? 800 : 500}>{labels[day]}</text>
              </g>
            )
          })}
        </svg>
        <div className="days" role="group" aria-label="Επιλογή ημέρας"
          style={{ gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))` }}>
          {series.map(({ day, now, then }) => (
            <button type="button" className="day" key={day} onClick={() => select(day)}
              data-testid={`day-${day}`} data-value={now} aria-pressed={day === focus}>
              <span className="dayContext">{weekdays[day]}, επισκέπτες αυτή την εβδομάδα και την προηγούμενη αντίστοιχα </span>
              <strong>{now}</strong>{" "}<span>{then}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="chartHint">
        Επίλεξε ένα ζεύγος τιμών για ανάλυση ανά μουσείο.
        {series.some(row => !row.now || !row.then) && " Οι κύκλοι δηλώνουν μηδενική προσέλευση."}
      </p>
    </section>
  )
}
