import type { CSSProperties } from 'react'

type Props = { work: number, depth: number, playing: boolean, construction: boolean }
type Plate = Omit<Props, 'work'>
type Point = [number, number]
const ink = '#080c16'
const tau = 2 * Math.PI
const { sin, cos } = Math
const round = (n: number) => Math.round(n * 10) / 10
const polar = (a: number, r: number): Point => [round(r * cos(a)), round(r * sin(a))]
const series = <T,>(count: number, draw: (i: number) => T) => Array.from({ length: count }, (_, i) => draw(i))

function motion(playing: boolean, name: string, seconds: number): CSSProperties {
  return {
    animationName: `peri-${name}`,
    animationDuration: `${Math.abs(seconds)}s`,
    animationDelay: name === 'flow' ? '-2.5s' : '0s',
    animationDirection: seconds < 0 ? 'reverse' : 'normal',
    animationTimingFunction: name === 'turn' ? 'linear' : 'ease-in-out',
    animationIterationCount: 'infinite',
    animationPlayState: playing ? 'running' : 'paused',
    transformOrigin: '0px 0px',
  }
}

const sky = series(3, layer => (
  <path key={layer} stroke="#dce6fa" strokeWidth={0.9 + layer * 0.7} opacity={0.36 + layer * 0.19}
    d={series(330 >> (2 * layer), i => {
      const a = i * 2.4 + layer
      const r = 355 * Math.sqrt((i * 73 % 337) / 337)
      return `M${round(450 + 1.2 * r * cos(a))} ${round(380 + r * sin(a))}h.1`
    }).join('')} />
))

function Pin({ point }: { point: Point }) {
  return <circle cx={point[0]} cy={point[1]} r="5" stroke={ink} strokeWidth="2" fill="#ecffff" />
}

function Crown({ depth, playing, construction }: Plate) {
  const radius = 105 + depth * 92
  const reach = 318 + depth * 40
  const span = reach - radius
  function strand(i: number, layer: number) {
    const a = (i / 240 + 0.023 * layer) * tau
    const curl = 0.25 * sin(a * 5 + layer) + 0.13 * cos(a * 8) + 0.09
    const lobe = 0.79 + 0.12 * sin(a * 7) + 0.09 * cos(a * 11 + layer)
    const h = span * lobe * (1 - 0.14 * layer) * (0.82 + 0.18 * cos(i * 35.1))
    const foot = polar(a, radius - 4)
    const tip = polar(a + curl, radius + h)
    const root = polar(a - curl * 0.32, radius + h * 0.32)
    const bend = polar(a + curl * 0.68, radius + h * 0.98)
    const back = polar(a + curl * 0.66, radius + h * 0.94)
    const edge = polar(a - curl * 0.32 + 0.035, radius + h * 0.32)
    return { d: `M${foot}C${root} ${bend} ${tip}C${back} ${edge} ${polar(a + 0.022, radius - 4)}Z`, tip }
  }
  return (
    <g transform="translate(450 380)">
      <defs>
        <radialGradient id="peri-fire">
          <stop offset={radius / 380} stopColor="#fff5c3" />
          <stop offset={(radius + 8) / 380} stopColor="#ffae56" />
          <stop offset={(radius + 22) / 380} stopColor="#ff4c1e" />
          <stop offset={(radius + 64) / 380} stopColor="#af1f0a" stopOpacity=".72" />
          <stop offset=".81" stopColor="#e23915" stopOpacity=".1" />
          <stop offset="1" stopColor="#ea3511" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="peri-rim" cx="38%" cy="35%" r="67%">
          <stop offset=".64" stopColor="#04060c" />
          <stop offset=".91" stopColor="#0d0e18" />
          <stop offset="1" stopColor="#30181b" />
        </radialGradient>
        <radialGradient id="peri-fibre" gradientUnits="userSpaceOnUse" cx="0" cy="0" r={reach}>
          <stop offset={radius / reach} stopColor="#fffbce" />
          <stop offset={(radius + 37) / reach} stopColor="#ffad54" />
          <stop offset=".78" stopColor="#ff5c2a" />
          <stop offset="1" stopColor="#fa331c" stopOpacity=".34" />
        </radialGradient>
      </defs>
      <circle r="380" fill="url(#peri-fire)" />
      {[79, -117, 51].map((period, layer) => {
        const strands = series(240, i => strand(i, layer))
        return (
          <g key={period} style={motion(playing, 'turn', period)}>
            <path d={strands.map(s => s.d).join('')} stroke={layer === 0 ? '#fe5029' : 'url(#peri-fibre)'}
              fill="url(#peri-fibre)" fillOpacity={layer === 1 ? 0.32 : 0.16}
              strokeWidth={layer === 2 ? 0.7 : 1.15} strokeOpacity={layer === 1 ? 0.84 : 0.61} />
            <path d={strands.map(({ tip }, i) => `M${tip}l${round(sin(i) * 2)} .2`).join('')}
              stroke="#ffb881" opacity=".8" strokeWidth={layer === 0 ? 1.7 : 1} />
          </g>
        )
      })}
      <g style={motion(playing, 'turn', -65)}>
        {series(7, i => {
          const a = i * tau / 7 + 0.12 * sin(i * 5)
          const h = radius + span * (0.83 + 0.31 * sin(i * 4))
          return <path key={i} fill="none" stroke="url(#peri-fibre)" strokeWidth="1.25" opacity=".85"
            d={series(11, j => `M${polar(a - 0.19, radius - 2)}C${polar(a - 0.02 * j, h - j * 6)}
              ${polar(a + 0.62 - 0.011 * j, h - j * 5)} ${polar(a + 0.25, radius - 3)}`).join('')} />
        })}
      </g>
      <circle r={radius} fill="url(#peri-rim)" stroke="#fff4cb" strokeWidth="3" />
      <g style={motion(playing, 'turn', 63)} fill="#fffadc">
        <circle r={radius + 3} fill="none" stroke="currentColor" color="#ffebb4" strokeDasharray="1 9" />
        {[-0.8, 2.9, 1.2].map((a, i) => (
          <use key={a} href="#peri-glint" transform={`translate(${polar(a, radius + 1)}) scale(${2.6 - i})`} />
        ))}
      </g>
      {construction && (
        <g fill="none" stroke="#90fbff" strokeWidth="1.8">
          <circle r={reach} strokeDasharray="3 7" />
          <circle r={radius - 6} />
          <path d={`M-12 0H${radius}M0 -12V12`} />
          <Pin point={[0, 0]} />
          <Pin point={[radius, 0]} />
          {series(12, i => {
            const a = tau * i / 12
            return <g key={i}>
              <path d={`M${polar(a, radius - 6)}L${polar(a, reach)}`} />
              <Pin point={polar(a, reach)} />
            </g>
          })}
        </g>
      )}
    </g>
  )
}

function Tide({ depth, playing, construction }: Plate) {
  const amplitude = 72 + 110 * depth
  const spacing = 63 + depth * 46
  function section(layer: number, t: number) {
    const base = 364 + spacing * (layer + t * 1.25)
    const h = amplitude * (1 - 0.55 * t)
    const peak = 224 + 137 * layer + 100 * sin(2.5 * t + layer * 3)
    const y = round(base - h * (0.58 + 0.25 * sin(layer + t * 4)))
    const crest: Point = [round(peak), y]
    const left: Point = [round(peak - 98 + 90 * t), y]
    const right: Point = [round(peak + 155 - 90 * t), y]
    const valley: Point = [round(peak + 216), round(base + h * 0.18)]
    const d = `M-80 ${round(base - h / 3)}C45 ${round(base + h)} ${left} ${crest}
      C${right} ${round(peak + 90)} ${valley[1]} ${valley}
      C${round(peak + 337)} ${valley[1]} 805 ${round(base - h * 1.35)} 980 ${round(base + h / 2)}`
    return { d, crest, left, right, base: round(base) }
  }
  return (
    <>
      <defs>
        <radialGradient id="peri-moonlight">
          <stop stopColor="#85f8ff" stopOpacity=".55" />
          <stop offset=".37" stopColor="#35cefb" stopOpacity=".17" />
          <stop offset="1" stopColor="#006196" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="peri-water">
          <stop stopColor="#008eae" />
          <stop offset=".29" stopColor="#6be7ff" />
          <stop offset=".57" stopColor="#f4ffff" />
          <stop offset=".76" stopColor="#42dede" />
          <stop offset="1" stopColor="#1558ad" />
        </linearGradient>
        <radialGradient id="peri-horizon">
          <stop offset=".68" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="peri-coast">
          <ellipse cx="450" cy="441" rx="448" ry="316" fill="url(#peri-horizon)" />
        </mask>
      </defs>
      <g transform="translate(538 174)">
        <ellipse rx="306" ry="173" fill="url(#peri-moonlight)" />
        <circle r="66" fill="#102238" stroke="#bcf7ff" />
        <path d="M-50 -43A66 66 0 1 0 59 30A72 72 0 0 1 -50 -43" fill="#ddffff" />
        <g style={motion(playing, 'turn', 75)}>
          <circle r="91" fill="none" stroke="#85d4fb" opacity=".6" strokeDasharray="1 5" />
          <use href="#peri-glint" x="91" fill="white" />
        </g>
      </g>
      <g mask="url(#peri-coast)">
        {[13, 9, 7].map((period, layer) => {
          const rows = series(47, i => section(layer, i / 46))
          return (
            <g key={layer} style={motion(playing, 'flow', period)}>
              <path fill={ink} d={`${rows[0].d}V780H-80Z`} />
              {rows.map(({ d }, i) => (
                <path key={i} d={d} fill="none" stroke="url(#peri-water)"
                  opacity={round(1 - 0.74 * i / rows.length)} strokeWidth={i % 12 === 0 ? 2.5 : 1.2} />
              ))}
              {construction && [rows[0], rows[21], rows[40]].map(({ crest, left, right, base }) => (
                <g key={base} fill="none" stroke="#ffb762" strokeWidth="2">
                  <path d={`M30 ${base}H870M${crest}V${base}`} strokeDasharray="6 5" />
                  <path d={`M${left}L${right}`} />
                  <Pin point={left} /><Pin point={crest} /><Pin point={right} />
                </g>
              ))}
            </g>
          )
        })}
      </g>
    </>
  )
}

function Swarm({ depth, playing, construction }: Plate) {
  function spiral(t: number, arm: number, angle: number, offset = 0) {
    return polar(t * (10.4 - 6.3 * depth) + arm * tau / 3 + angle, 24 + 339 * t + offset)
  }
  return (
    <g transform="translate(450 380) rotate(-31)">
      <defs>
        <radialGradient id="peri-dust">
          <stop stopColor="#fff0b4" />
          <stop offset=".11" stopColor="#ffae4f" stopOpacity=".64" />
          <stop offset=".36" stopColor="#b455ff" stopOpacity=".26" />
          <stop offset="1" stopColor="#8745cf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse rx="437" ry={148 + depth * 159} fill="url(#peri-dust)" />
      {[107, 81, 57].map((period, arm) => {
        const lift = (arm - 1) * (11 + depth * 42)
        const project = (390 + 290 * depth + arm * 38) / 1000
        const trace = (a: number) => 'M' + series(101, i => spiral(i / 100, arm, a)).join('L')
        return (
          <g key={arm} transform={`translate(0 ${lift}) scale(1 ${project})`}>
            <g style={motion(playing, 'turn', period)}>
              <path fill="none" stroke="#bc8cff" strokeOpacity=".47" strokeWidth="1.25"
                d={series(12, i => trace((i - 6) * 0.037)).join('')} />
              {[460, 243, 89].map((count, i) => (
                <path key={count} stroke={['#cb9ffa', '#ffbc62', '#ffe6a1'][i]}
                  strokeWidth={[2, 4, 6][i]} opacity={[0.68, 0.91, 1][i]}
                  d={series(count, j => {
                    const t = j / count
                    const a = sin(j * 4.54 + arm) * cos(j * 2.57) * (0.76 - i * 0.18)
                    return `M${spiral(t, arm, a, 39 * sin(j * 14.72 + i))}h.2`
                  }).join('')} />
              ))}
              {series(12, i => (
                <use href="#peri-glint" key={i} fill="#fff5c3"
                  transform={`translate(${spiral(i / 12, arm, 0.16 * sin(i * 4))}) scale(${round(1.1 + 0.52 * cos(i * 7))})`} />
              ))}
              {construction && (
                <g fill="none" stroke="#86fffa" strokeWidth="2.3">
                  <path d={trace(0)} />
                  <path d={`M0 0L${spiral(1, arm, 0)}`} strokeDasharray="6 6" />
                  {series(9, i => <Pin key={i} point={spiral(i / 8, arm, 0)} />)}
                </g>
              )}
            </g>
          </g>
        )
      })}
      <use href="#peri-glint" transform="scale(2.7)" fill="#fff5cb" />
    </g>
  )
}

const labels = [
  'Στέμμα · Μια σκοτεινή σφαίρα κρύβει τον ήλιο. Πύρινα νήματα τυλίγονται γύρω της.',
  'Παλίρροια · Τρεις σειρές από ασημογάλαζα κύματα κάτω από μια λεπτή σελήνη.',
  'Σμήνος · Χρυσά άστρα σε τρεις λοξές σπείρες με ιώδη ίχνη.',
]

export function Artwork({ work, depth, playing, construction }: Props) {
  const Print = [Crown, Tide, Swarm][work]
  return (
    <svg data-testid="canvas" viewBox="0 0 900 760" width="100%" role="img"
      aria-label={labels[work]} strokeLinecap="round" xmlns="http://www.w3.org/2000/svg">
      <style>{`
        @keyframes peri-turn { to { transform: rotate(360deg) } }
        @keyframes peri-flow {
          0%, 100% { transform: translate(-31px, -4px) }
          50% { transform: translate(31px, 6px) }
        }
      `}</style>
      <defs>
        <path id="peri-glint" d="M0 -15Q1 -1 11 0Q1 1 0 15Q-1 1 -11 0Q-1 -1 0 -15" />
      </defs>
      <rect width="900" height="760" fill={ink} />
      {sky}
      <Print depth={depth / 100} playing={playing} construction={construction} />
    </svg>
  )
}
