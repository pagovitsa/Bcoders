type Layer = { t: number, guides: boolean }
type Props = { work: number, depth: number, playing: boolean, guides: boolean }
const { sin, cos, PI } = Math
const n = (value: number) => Math.round(value * 100) / 100
const point = (x: number, y: number) => `${n(x)},${n(y)}`
const series = <T,>(count: number, fn: (i: number) => T) => Array.from({ length: count }, (_, i) => fn(i))
const ink = '#080b12'

const night = <g stroke="#dce8ff" strokeLinecap="round">
  {series(4, k => <path key={k} strokeWidth={0.85 + 0.6 * k} opacity={0.36 + 0.13 * k}
    d={series(300 >> k, i => {
      const j = i + k * 357
      return `M${point((j * 179) % 997, 400 + 392 * sin(j * 2.42) * cos(j * 0.97))}h.2`
    }).join('')} />)}
</g>

const motion = `
  @keyframes periOrbit { to { transform:rotate(360deg) } }
  @keyframes periRipple { to { transform:translateX(15px) } }
  @keyframes periLight { to { opacity:.48 } }
  @keyframes periTrace { to { stroke-dashoffset:-330 } }
  @keyframes periBreeze { to { transform:translate(-12px,-12px) skewX(4deg) scaleY(.95) } }
  .peri-orbit { animation:periOrbit 125s linear infinite }
  .peri-ripple { animation:periRipple 3.8s ease-in-out infinite alternate }
  .peri-light { animation:periLight 3s ease-in-out infinite alternate }
  .peri-trace { animation:periTrace 6s linear infinite }
  .peri-breeze { animation:periBreeze 8s ease-in-out infinite alternate }
  .peri-sky[data-paused="true"] * { animation-play-state:paused }
`

const corona = <g fill="none">
  <g className="peri-orbit">
    <path stroke="#ffb452" strokeWidth=".75" opacity=".53" d={series(530, i => {
      const angle = 2 * PI * i / 530
      const reach = 235 + 92 * Math.pow((1 + sin(i * 3.47)) / 2, 4) * (0.65 + 0.34 * cos(13 * angle))
      const ray = (r: number, a: number) => point(r * cos(a), r * sin(a))
      return `M${ray(229, angle)}Q${ray(237, angle)} ${ray(reach, angle + 0.036 * sin(7 * angle))}`
    }).join('')} />
    {series(39, i => <circle key={i} cx={n(4 * sin(i))} cy={n(3 * cos(2 * i))}
      r={n(231 + i * 0.8 + i * i * 0.074)} opacity={n(0.8 / (1 + i * 0.12))}
      stroke={i % 3 ? '#ffb153' : '#fff3ba'} strokeWidth={i % 4 ? 0.85 : 1.65}
      strokeDasharray={`3 7 ${26 + i} ${11 + i * 2} ${118 - 2 * i} ${60 + i * 5}`}
      strokeDashoffset={i * 167} />)}
  </g>
  <g className="peri-orbit" style={{ animationDirection: 'reverse', animationDuration: '88s' }}>
    {[19, 62, 132, 155, 219, 267, 302, 328].map((angle, k) =>
      <g key={angle} transform={`rotate(${angle}) scale(1 ${n(0.8 + k % 3 * 0.38)})`}>
        {series(7, i => <path key={i} stroke="#ffc367" strokeWidth=".95" opacity=".67"
          d={`M220 -39 Q${253 + i * 3} ${-33 + i} ${256 - i * 4} 0 T210 ${68 - 4 * i}`} />)}
      </g>)}
  </g>
</g>

function Eclipse({ t, guides }: Layer) {
  const x = n(415 + 170 * t)
  const y = n(331 - 18 * t)
  const scale = (176 + 103 * t) / 230
  const r = n(230 * scale)
  const dx = n((t - 0.5) * 55 + 3)
  const flare = Math.atan2(5, -dx)
  const reflection = n((600 - y) * 0.29)
  return <>
    <defs>
      <radialGradient id="peri-sun">
        <stop offset=".4" stopColor="#fffec6" />
        <stop offset=".422" stopColor="#ffdc79" />
        <stop offset=".444" stopColor="#ff9c34" stopOpacity=".84" />
        <stop offset=".51" stopColor="#f76814" stopOpacity=".44" />
        <stop offset=".69" stopColor="#f95718" stopOpacity=".13" />
        <stop offset="1" stopColor="#da4b1f" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="peri-disc">
        <stop offset=".74" stopColor="#030407" />
        <stop offset=".97" stopColor="#0d0a0a" />
        <stop offset="1" stopColor="#4a210e" />
      </radialGradient>
      <radialGradient id="peri-gold">
        <stop stopColor="#fffdd5" />
        <stop offset=".17" stopColor="#ffbd50" stopOpacity=".83" />
        <stop offset=".53" stopColor="#fe7515" stopOpacity=".29" />
        <stop offset="1" stopColor="#ff5417" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="peri-sea" gradientUnits="userSpaceOnUse" x1="-500" x2="500">
        <stop stopColor="#d05828" stopOpacity="0" />
        <stop offset=".5" stopColor="#ffca77" />
        <stop offset="1" stopColor="#d05828" stopOpacity="0" />
      </linearGradient>
    </defs>
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle r="550" fill="url(#peri-sun)" />
      {corona}
      <circle r="230" fill="#ffb539" stroke="#fff9cd" strokeWidth="3" />
      <circle r="227" fill="url(#peri-disc)" cx={dx} cy="-5" stroke="#ffedb0" strokeWidth="1.7" />
      <g transform={`translate(${point(228 * cos(flare), 228 * sin(flare))})`}>
        <g className="peri-light">
          <circle r="103" fill="url(#peri-gold)" />
          <ellipse rx="186" ry="6" fill="url(#peri-gold)" />
          <path fill="#ffffe1" d="M-83 0 -4 -2 0 -27 4 -2 83 0 4 2 0 27 -4 2Z" />
        </g>
      </g>
    </g>
    <g transform={`translate(${x} 600)`}>
      <rect x="-650" width="1300" height="200" fill={ink} />
      <ellipse cy="9" rx={r * 1.74} ry="70" fill="url(#peri-gold)" opacity=".55" />
      <rect x="-500" y="-1" width="1000" height="2" fill="url(#peri-sea)" />
      {series(3, j => <g key={j} className="peri-ripple" style={{ animationDelay: `-${j * 2.4}s` }}>
        {series(19, i => {
          const row = i * 3 + j
          const h = n(1 + 185 * (row / 56) ** 1.4)
          const edge = Math.sqrt(Math.max(0, r ** 2 - ((h - reflection) / 0.29) ** 2))
          const drift = n((3 + h / 8) * sin(47 * row))
          const w = n(0.17 * r + 62 * (1 + sin(9.3 * row)))
          return <g key={row} transform={`translate(${drift} ${h})`} opacity={n(1 - h / 208)}>
            <path d="M-480 0H480" stroke="url(#peri-sea)" strokeWidth="1.2"
              strokeDasharray={`${3 + row % 27} ${13 + j * 17} 41 22 5 5`} strokeDashoffset={row * 47} opacity=".42" />
            <path d={`M-${w} 0H${w}`} stroke={j ? '#ff9e38' : '#ffeb98'} strokeWidth={n(0.9 + h / 81)}
              strokeDasharray="22 15 8 10 35 33 4 8" strokeDashoffset={row * 19} />
            {edge > 0 && <path d={`M${n(-edge - w / 4)} 0h${w / 2} M${n(edge - w / 4)} 0h${w / 2}`}
              stroke={j ? '#ffbd58' : '#fff6b8'} strokeWidth={j ? 1.5 : 3.5} strokeDasharray="27 6 6 2" />}
          </g>
        })}
      </g>)}
    </g>
    {guides && <g stroke="#9bfaff" strokeWidth="2.6" fill="none">
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <circle r="230" strokeDasharray="14 6" />
        <circle r="227" cx={dx} cy="-5" />
        <path d={`M-271 0H271 M0 -270V270 M0 0L${point(228 * cos(flare), 228 * sin(flare))}`} />
      </g>
      <path d={`M${x} 28V780 M100 600H900`} strokeDasharray="14 9" />
      <ellipse cx={x} cy={n(600 + reflection)} rx={r} ry={n(r * 0.29)} />
    </g>}
  </>
}

const nodes = [
  [-365,146,-70], [-232,75,92], [-114,122,-80], [4,-18,80], [132,-98,-52], [228,-76,100], [359,-212,-46],
  [-293,-82,-70], [-110,-180,80], [50,-120,-130], [180,-264,30], [347,-22,-76], [192,166,-116],
  [20,251,48], [-80,212,-36], [-268,254,-92], [-382,8,-80], [12,75,143],
]
const planes = [
  [0,1,16], [1,7,16], [7,1,8], [1,2,8], [2,3,8], [3,8,9], [9,3,4], [4,9,10], [4,5,10], [5,6,10],
  [6,5,11], [11,5,12], [12,5,4], [4,3,17], [17,4,12], [17,12,13], [17,2,3], [2,17,14], [14,17,13],
  [2,14,15], [2,1,15], [1,0,15],
]

function Atlas({ t, guides }: Layer) {
  const yaw = 1.36 * (t - 0.5)
  const roll = 0.32 * yaw
  const stars = nodes.map(([a, b, c]) => {
    const side = a * cos(yaw) + c * sin(yaw)
    const z = c * cos(yaw) - a * sin(yaw)
    const zoom = 1460 / (1460 - z)
    const x = n(500 + zoom * (side * cos(roll) - b * sin(roll)))
    const y = n(400 + zoom * (side * sin(roll) + b * cos(roll)))
    return { x, y, pos: point(x, y), size: n(zoom ** 2) }
  })
  const spine = 'M' + stars.slice(0, 7).map(s => s.pos).join('L')
  const triangles = planes.map(face => 'M' + face.map(i => stars[i].pos).join('L') + 'Z')
  return <>
    <defs>
      <radialGradient id="peri-ice">
        <stop stopColor="#f1fbff" />
        <stop offset=".07" stopColor="#83dfff" />
        <stop offset=".29" stopColor="#1f83ff" stopOpacity=".72" />
        <stop offset="1" stopColor="#1a43ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="peri-prism" x2=".68" y2="1">
        <stop stopColor="#bbecff" />
        <stop offset=".25" stopColor="#1f94ff" />
        <stop offset=".74" stopColor="#2443fd" stopOpacity=".16" />
        <stop offset="1" stopColor="#3cb8ff" />
      </linearGradient>
    </defs>
    <ellipse cx="500" cy="400" rx="590" ry="293" transform={`rotate(${n(-28 + 16 * yaw)} 500 400)`}
      fill="url(#peri-ice)" opacity=".42" />
    {triangles.map((d, i) => <path key={i} d={d} fill="url(#peri-prism)" fillOpacity={n(0.13 + i % 5 * 0.08)}
      stroke="#aad7ff" strokeOpacity=".73" strokeWidth={i % 3 ? 0.72 : 1.52} />)}
    {planes.map(([a,b,c], i) => <path key={i} stroke="#bceaff" strokeWidth=".66" opacity=".37"
      d={series(11, j => {
        const k = (j + 1) / 12
        const x = stars[b].x * k + stars[c].x * (1 - k)
        const y = stars[b].y * k + stars[c].y * (1 - k)
        return `M${stars[a].pos}L${point(x, y)}`
      }).join('')} />)}
    {series(4, k => <path key={k} stroke={k ? '#bdedff' : '#6ca6ff'} strokeLinecap="round"
      strokeWidth={0.95 + 0.66 * k} opacity={0.51 + 0.13 * k} d={series(590 >> k, i => {
        const j = i + k * 615
        const a = stars[j % 6]
        const b = stars[j % 6 + 1]
        const u = (j * 17 % 107) / 107
        const spread = 8 + 154 * sin(9.27 * j) ** 4
        return `M${point(a.x + u * (b.x - a.x) + spread * sin(1.7 * j),
          a.y + u * (b.y - a.y) + spread * cos(2.4 * j))}h.2`
      }).join('')} />)}
    <path d={spine} stroke="#9abfff" strokeWidth="2" fill="none" />
    <path d={spine} stroke="#fff" strokeWidth="4" fill="none" className="peri-trace" strokeDasharray="36 294" />
    {stars.map(({ pos, size }, i) => <g key={i} transform={`translate(${pos}) scale(${n(size * (i < 7 ? 1.5 : 0.72))})`}>
      <g className="peri-light" style={{ animationDelay: `-${i % 5}s` }}>
        <circle r="49" fill="url(#peri-ice)" />
        <path d="M0 -43 1 -2 31 0 1 2 0 43 -1 2 -31 0 -1 -2Z" fill="#ddfcff" />
      </g>
      <circle r="3.6" fill="white" />
    </g>)}
    {guides && <g fill="none" stroke="#ffdb88" strokeWidth="2.3">
      <path d={triangles.join('')} strokeDasharray="8 5" />
      <path d={spine} strokeWidth="5" strokeLinejoin="round" />
      {stars.slice(0, 7).map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r="18" strokeWidth="4" />)}
    </g>}
  </>
}

function Curtain({ t, guides, far }: Layer & { far: boolean }) {
  const phase = (far ? 3.8 : 0.6) + (far ? -1 : 1) * (t - 0.5) * 2.85
  const color = far ? '#c094ff' : '#55ffd1'
  const paint = far ? 'peri-lilac' : 'peri-mint'
  const sections = series(241, i => {
    const u = i / 240
    const a = u * 2 * PI
    const fold = 6 * a + phase
    const x = 1320 * u - 160 + 46 * sin(fold) + 32 * sin(3 * a + phase)
    const y = (far ? 323 : 417) + (68 + t * 88) * sin(1.75 * a + phase)
      + 46 * cos(3 * a - phase) + 18 * sin(fold + 1.3)
    const length = 235 + 73 * cos(3 * a + 1.8) + 26 * sin(fold + 1) + 27 * cos(1.8 * i)
    const tilt = 0.16 * (500 - x) + 28 * cos(2 * a + phase)
    return { top: point(x + tilt, y - length), base: point(x, y) }
  })
  const edge = 'M' + sections.map(s => s.base).join('L')
  const marks = guides ? sections.filter((_, i) => i % 20 === (far ? 10 : 0)) : []
  return <g className="peri-breeze" style={{ animationDelay: far ? '-7s' : '0s' }}>
    <defs>
      <linearGradient id={paint} x2="0" y2="1">
        <stop stopColor={far ? '#665aff' : '#98baff'} stopOpacity="0" />
        <stop offset=".42" stopColor={far ? '#9052ff' : '#1ed6db'} stopOpacity=".17" />
        <stop offset=".82" stopColor={color} stopOpacity=".77" />
        <stop offset="1" stopColor={far ? '#fbdcff' : '#caffe0'} />
      </linearGradient>
    </defs>
    {sections.slice(1).map(({ base, top }, i) => <path key={i}
      d={`M${sections[i].base}L${sections[i].top} ${top} ${base}Z`} fill={`url(#${paint})`}
      opacity={n(0.47 + 0.2 * sin(0.32 * i + phase) + 0.11 * sin(i * 3.61))} />)}
    <path d={sections.map(s => `M${s.top}L${s.base}`).join('')} stroke={color} strokeWidth=".78" opacity=".22" />
    <g fill="none" stroke={color}>
      {[44, 21, 8].map(w => <path key={w} d={edge} opacity={n(1.45 / w)} strokeWidth={w} />)}
      <path d={edge} strokeWidth="2.2" stroke={far ? '#f5ceff' : '#b4ffe5'} />
      <path d={edge} stroke="white" strokeWidth="3" strokeDasharray="61 269" className="peri-trace" />
    </g>
    {guides && <g fill="none" stroke="#ffe0a2" strokeWidth="3">
      <path d={edge} strokeDasharray={far ? '12 5' : 'none'} />
      {marks.map(({ base, top }, i) => <g key={i}>
        <path strokeDasharray="11 6" d={`M${base}L${top}`} />
        <circle transform={`translate(${base})`} r="9" fill={ink} />
      </g>)}
    </g>}
  </g>
}

function Magnetism(props: Layer) {
  return <>
    <defs>
      <radialGradient id="peri-dawn">
        <stop stopColor="#85eddc" stopOpacity=".69" />
        <stop offset=".43" stopColor="#237f99" stopOpacity=".46" />
        <stop offset="1" stopColor="#20466f" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="517" cy="626" rx="624" ry="443" fill="url(#peri-dawn)" />
    <Curtain {...props} far />
    <Curtain {...props} far={false} />
    {['#19334a', '#111828', '#060810'].map((color, k) => {
      const ridge = 'M' + series(401, i => {
        const x = i * 2.5
        const y = 588 + 52 * k + 83 * sin(x / 305) + 32 * sin(x / 69 + k * 2)
        const teeth = 17 * sin(i / 7 + k) + 7 * sin(i / 2.7) + 5 * cos(i * 2.3 + k)
        return point(x, y + teeth)
      }).join('L')
      return <path key={color} d={ridge + 'V800H0Z'} fill={color} stroke="#9dcaff"
        fillOpacity={k ? 1 : 0.79} strokeOpacity={k ? 0.15 : 0.5} />
    })}
  </>
}

const works = [Eclipse, Atlas, Magnetism]
const labels = [
  'Στεφάνη. Χρυσή έκλειψη με σπασμένο είδωλο στο σκοτεινό νερό.',
  'Άτλας σκόνης. Γαλάζιοι αστέρες συνδέονται με νήματα και κρυστάλλινα επίπεδα.',
  'Μαγνητική νύχτα. Πτυχές πράσινου και λιλά φωτός πάνω από τις κορυφές των βουνών.',
]

export function Canvas({ work, depth, playing, guides }: Props) {
  const Piece = works[work]
  return <svg width="100%" height="100%" viewBox="0 0 1000 800" preserveAspectRatio="xMidYMid meet"
    data-testid="canvas" className="peri-sky" data-paused={!playing} role="img" aria-label={labels[work]}>
    <style>{motion}</style>
    <defs>
      <clipPath id="peri-frame">
        <rect width="1000" height="800" />
      </clipPath>
      <linearGradient id="peri-veil">
        <stop stopColor={ink} />
        <stop offset=".1" stopColor={ink} stopOpacity="0" />
        <stop offset=".9" stopColor={ink} stopOpacity="0" />
        <stop offset="1" stopColor={ink} />
      </linearGradient>
      <linearGradient id="peri-fade" href="#peri-veil" x2="0" y2="1" />
    </defs>
    <rect width="1000" height="800" fill={ink} />
    {night}
    <g clipPath="url(#peri-frame)">
      <Piece t={depth / 100} guides={guides} />
    </g>
    <rect width="1000" height="800" fill="url(#peri-veil)" />
    <rect width="1000" height="800" fill="url(#peri-fade)" />
  </svg>
}
