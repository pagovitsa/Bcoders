import type { CSSProperties } from 'react'

type Frame = { depth: number, playing: boolean, guides: boolean }
type Point = [number, number]
const horizon = 652
const meridian = (depth: number) => 12 + depth
const fold = (depth: number): Point => [650 - 3 * depth, 260 + 2 * depth]
const slope = (depth: number) => 15 + depth * 0.6

export function reading(index: number, depth: number): string {
  if (index === 0) return `Από την κορυφή του μαύρου δίσκου, η χρυσή αιχμή έχει διαγράψει ${meridian(depth)}° δεξιόστροφα.`
  if (index === 1) return `Στην ένωση των δύο καμπυλών, η πτυχή απέχει ${horizon - fold(depth)[1]} μονάδες από τον ορίζοντα, σε συνολικό ύψος 920.`
  const degrees = slope(depth).toFixed(1).replace('.', ',')
  return `Η τροχιά του κόκκινου μετεώρου σχηματίζει γωνία ${degrees}° με τον ορίζοντα. Τα μικρά θραύσματα ακολουθούν παράλληλες τροχιές.`
}

const series = <T,>(count: number, fn: (i: number) => T) => Array.from({ length: count }, (_, i) => fn(i))
const fraction = (i: number) => ((i * 73 + 19) * (i * 91 + 47) % 997) / 997
const round = (n: number) => Math.round(n * 10) / 10
const polar = (radius: number, angle: number) =>
  [round(radius * Math.cos(angle * Math.PI / 180)), round(radius * Math.sin(angle * Math.PI / 180))]

function move(playing: boolean, name: string, seconds: number): CSSProperties {
  return {
    animationName: `perigee-${name}`, animationDuration: `${seconds}s`,
    animationIterationCount: 'infinite', animationDirection: 'alternate',
    animationTimingFunction: 'ease-in-out', animationDelay: `-${seconds / 3}s`,
    animationPlayState: playing ? 'running' : 'paused',
  }
}

function Guide({ d, points }: { d: string, points: Point[] }) {
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke="#080b1b" strokeWidth="7" opacity=".8" />
    <path d={d} stroke="#faffb8" strokeWidth="3" strokeDasharray="12 8" />
    {points.map(([cx, cy], i) =>
      <circle key={i} cx={cx} cy={cy} r="8" fill="#121522" stroke="#faffb8" strokeWidth="4" />)}
  </g>
}

function Eclipse({ depth, playing, guides }: Frame) {
  const angle = meridian(depth)
  const r = 224 + depth * 0.7
  const shift = 11 + depth * 0.56
  const tip = r + shift
  const center = `translate(${451 - depth * 0.65} ${552 - depth * 1.6})`
  return <g transform={center}>
    <defs>
      <radialGradient id="per-corona">
        <stop offset=".18" stopColor="#ffb258" />
        <stop offset=".37" stopColor="#fb561c" stopOpacity=".73" />
        <stop offset=".58" stopColor="#af3421" stopOpacity=".38" />
        <stop offset="1" stopColor="#732141" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="per-dark" cx=".28" cy=".58" r=".75">
        <stop stopColor="#11121b" /><stop offset=".78" stopColor="#05060c" />
        <stop offset=".95" stopColor="#180f15" /><stop offset="1" stopColor="#4a201c" />
      </radialGradient>
      <linearGradient id="per-ore" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#8c291a" /><stop offset=".16" stopColor="#ff7e2c" />
        <stop offset=".4" stopColor="#ffcd5c" /><stop offset=".51" stopColor="#ffffdb" />
        <stop offset=".72" stopColor="#ffaf35" /><stop offset=".97" stopColor="#d74121" />
      </linearGradient>
      <radialGradient id="per-flame">
        <stop stopColor="#fffef0" /><stop offset=".1" stopColor="#fff9b7" />
        <stop offset=".32" stopColor="#ffbc46" stopOpacity=".84" />
        <stop offset="1" stopColor="#ff5c15" stopOpacity="0" />
      </radialGradient>
    </defs>
    <g transform={`rotate(${angle - 90})`}>
      <circle cx={r * 0.48} r={r * 2.45} fill="url(#per-corona)" />
      <circle r={r * 1.75} fill="url(#per-corona)" opacity=".62" />
      <g fill="none" stroke="#ff9d59">
        {[1.04, 1.19, 1.207, 1.45, 1.86].map((scale, i) =>
          <circle key={scale} r={r * scale} strokeDasharray={`${123 + 88 * i} 35 6 8 14 280`}
            strokeWidth={i === 1 ? 1.6 : 0.9} opacity={0.68 - i * 0.1} />)}
      </g>
      {[-142, -79, -47, -24, 0, 17, 58, 103, 158].map((axis, j) =>
        <g key={axis} transform={`rotate(${axis})`}>
          <g style={move(playing, j % 2 ? 'turn' : 'return', 12 + j)}>
            {['#ff6c30', '#ffb555', '#ffe6ad'].map((fill, k) => {
              const reach = 400 / (1 + Math.abs(axis) / 65)
              const d = series(24, i => {
                const seed = i + j * 72 + k * 24
                const a = 38 * fraction(seed) - 19
                const start = r - 6 + (k === 2 ? 110 * fraction(seed + 83) : 0)
                const end = start + 14 + reach * fraction(seed + 381) ** 2
                const w = 0.11 + fraction(seed + 41) ** 3 * (k ? 0.52 : 1.8)
                return `M${polar(start, a)}L${polar(end, a + 2)}L${polar(start, a + w)}Z`
              }).join('')
              return <path key={fill} fill={fill} opacity={k ? 0.58 : 0.44} d={d} />
            })}
          </g>
        </g>)}
      <g fill="#ffd797" style={move(playing, 'turn', 26)}>
        {series(100, i => {
          const [cx, cy] = polar(tip + 10 + 305 * fraction(i + 144), 253 * fraction(i) - 122)
          return <circle key={i} cx={cx} cy={cy} r={0.7 + 2.7 * fraction(i + 730) ** 5} />
        })}
      </g>
      <circle cx={shift} r={r} fill="url(#per-ore)" stroke="#ffca77" strokeWidth="2" />
      <circle cx={shift} r={r + 6} fill="none" stroke="#fff1b1" strokeDasharray="82 14 3 6 27 9" />
      <circle r={r} fill="url(#per-dark)" stroke="url(#per-ore)" strokeWidth="2.5" />
      <g transform={`translate(${tip} 0) rotate(${90 - angle})`}>
        <g style={move(playing, 'shine', 6)}>
          <circle r="126" fill="url(#per-flame)" />
          <path fill="#fff4ba" d="M-272 0L-9 -3L0 -86L4 -3L276 0L5 3L0 73L-4 3Z" />
          <circle r="12" fill="#fffee6" />
        </g>
      </g>
      {guides && <Guide points={[[0, 0], [tip, 0]]}
        d={`M${polar(r + 42, -angle)}L0 0H${tip + 72}M${polar(112, -angle)}A112 112 0 0 1 112 0`} />}
    </g>
  </g>
}

function Curtain({ curve, playing, back }: { curve: Point[], playing: boolean, back: boolean }) {
  const [a, b, c, d] = curve
  const edge = `M${a}C${b} ${c} ${d}`
  return <g>
    <path d={edge + `l92 -540L${a[0]} -120Z`} fill="url(#per-silk)" opacity=".42" />
    <g style={move(playing, back ? 'ebb' : 'flow', back ? 14 : 9)} stroke="url(#per-thread)">
      {series(155, i => {
        const t = i / 155
        const s = 1 - t
        const at = (k: number) => round(a[k] * s ** 3 + 3 * b[k] * s * s * t + 3 * c[k] * s * t * t + d[k] * t ** 3)
        const height = round(155 + 160 * fraction(i) + 115 * Math.sin(11 * t) + 90 * t)
        const bend = round(80 + 54 * Math.sin(7 * t))
        return <path key={i} d={`M${at(0)} ${at(1)}q${bend / 2} ${-height / 3} ${bend} ${-height}`}
          fill="none" strokeWidth={i % 5 ? 2.7 : 12} opacity={0.22 + 0.74 * fraction(i + 201)} />
      })}
    </g>
    <g fill="none">
      <path d={edge} stroke="#00ffcd" strokeWidth="21" opacity=".1" />
      <path d={edge} stroke="#4fffe5" strokeWidth="8" opacity=".35" />
      <path d={edge} stroke="#cbffca" strokeWidth="3" />
    </g>
  </g>
}

function Aurora({ depth, playing, guides }: Frame) {
  const joint = fold(depth)
  const [x, y] = joint
  const rear: Point[] = [[-100, 358 - 2 * depth], [340, 70 + depth * 1.8], [x + 300, y - 85], joint]
  const front: Point[] = [joint, [x - 300, y + 85], [414 - depth * 2, 636 - depth * 0.5], [1070, 525 - 2 * depth]]
  return <>
    <defs>
      <linearGradient id="per-silk" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#14153c" stopOpacity="0" /><stop offset=".55" stopColor="#3d38c2" stopOpacity=".4" />
        <stop offset=".87" stopColor="#17dedb" /><stop offset="1" stopColor="#a1ffd8" />
      </linearGradient>
      <linearGradient id="per-thread" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#c17fff" stopOpacity="0" /><stop offset=".45" stopColor="#57b2ff" stopOpacity=".32" />
        <stop offset=".85" stopColor="#15ffd8" /><stop offset="1" stopColor="#e9ffae" />
      </linearGradient>
      <linearGradient id="per-water" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#010424" stopOpacity=".16" /><stop offset="1" stopColor="#0b0c11" />
      </linearGradient>
    </defs>
    <g id="per-air">
      <path fill="url(#per-silk)" opacity=".51" d={`M0 0H960V${horizon}H0Z`} />
      {series(45, i => <circle key={i} cx={960 * fraction(i)} cy={510 * fraction(i + 62)}
        fill="#e0e9ff" r={i % 7 ? 1 : 2.5} />)}
      <g opacity=".76"><Curtain curve={rear} playing={playing} back /></g>
      <Curtain curve={front} playing={playing} back={false} />
      <path fill="#16224d" d="M0 511L77 525L146 571L223 556L280 595L304 588L429 634L603 601L639 614L785 545L818 550L960 507V652H0Z" />
      <path fill="#060c21" d="M0 563L175 609L227 602L380 642L591 646L728 628L817 587L846 595L960 526V652H0Z" />
    </g>
    <use href="#per-air" transform={`translate(0 ${2 * horizon}) scale(1 -1)`} opacity=".72" />
    <path fill="url(#per-water)" d={`M0 ${horizon}H960V920H0Z`} />
    <path stroke="#b5f7f5" strokeWidth="2" d={`M0 ${horizon}H960`} />
    <g style={move(playing, 'ebb', 7)}>
      {series(66, i => <path key={i} stroke={i % 6 ? '#080e2d' : '#92fdff'} opacity=".69"
        strokeWidth={1 + i / 18} d={`M${1100 * fraction(i) - 190} ${656 + 247 * fraction(i + 94)}h${48 + i * 4}`} />)}
    </g>
    {guides && <Guide points={[rear[1], rear[2], joint, front[1], front[2], [x, horizon]]}
      d={`M${rear.join('L')}L${front.slice(1).join('L')}M${joint}V${horizon}M0 ${horizon}H960`} />}
  </>
}

function Swarm({ depth, playing, guides }: Frame) {
  const angle = slope(depth)
  const scale = 0.72 + depth * 0.006
  return <>
    <defs>
      <radialGradient id="per-night" r=".71">
        <stop stopColor="#2448fc" /><stop offset=".62" stopColor="#1426ac" />
        <stop offset=".93" stopColor="#0d143b" /><stop offset="1" stopColor="#0b0c11" />
      </radialGradient>
    </defs>
    <rect width="960" height="920" fill="url(#per-night)" />
    <g transform={`translate(480 460) rotate(${-angle})`}>
      <g style={move(playing, 'rain', 10)}>
        {series(95, i => {
          const w = 1 + fraction(i) ** 4 * 13
          const x = 1190 * fraction(i + 33) - 550
          const y = 1100 * fraction(i + 119) - 550
          return <path key={i} fill={['#080e43', '#ff5d43', '#ffecd0', '#5471ff'][i % 4]}
            d={`M${x} ${y}l${w * 2} ${-w}l${w * 11 + 42} ${w}l${-w * 11 - 42} ${w / 2}Z`} />
        })}
      </g>
      <path fill="#ff4125" d="M-810 -352L-378 -326L-641 -307L-82 -291L-810 -253ZM-816 301L-373 347L432 355L-693 405Z" />
      <path fill="#020935" d="M-490 194L-237 119L604 140L-205 176ZM-332 -143L-49 -221L977 -192L-57 -175Z" />
      <g style={move(playing, 'rain', 7)}>
        <path fill="#ffedcd" d="M-338 118L-275 95L325 95L-261 111ZM-215 -259L-160 -279L496 -276L-114 -265Z" />
        <path fill="#ff482e" d="M-84 -169L38 -206L885 -217L6 -183ZM73 227L190 170L922 186L212 201Z" />
      </g>
      <g transform={`scale(${scale})`}>
        <path fill="#080d36" d="M-301 13L-161 -76L44 -61L73 -70L780 -24L-62 89L-214 66Z" />
        <path fill="#ff4027" d="M-303 0L-210 -50L-135 -38L-69 -86L239 -58L88 -40L1070 -60L-85 77L-237 47Z" />
        <path fill="#ff8d48" d="M-286 12L-137 -29L197 -23L-24 -5L-179 45Z" />
        <path fill="#ffefd0" d="M-305 0L-214 -32L-190 -16L39 -11L-40 1L358 -7L-183 30L-214 22Z" />
        <path fill="#0b1c9a" d="M-190 50L-62 45L-137 56L265 20L-65 74Z" />
        <path fill="#fffbec" d="M-265 27L-432 4L-294 1L-305 -49L-277 -6L-130 -9L-263 12L-238 85Z" />
        <g style={move(playing, 'scatter', 6)}>
          {series(56, i => {
            const x = 660 * fraction(i) - 321
            const y = (i % 2 ? 1 : -1) * (38 + fraction(i + 97) * 92)
            return <path key={i} fill={i % 3 ? '#ff5437' : '#ffe6bf'}
              d={`M${x} ${y}l${15 * fraction(i + 52)} -8l${i + 2} 4Z`} />
          })}
        </g>
      </g>
      {guides && <Guide points={[[0, 0], [-305 * scale, 0]]}
        d={`M-480 0H440M0 0L${polar(410, angle)}M140 0A140 140 0 0 1 ${polar(140, angle)}M-425 95H425M-330 -276H360`} />}
    </g>
  </>
}

const titles = ['Χείλος φωτιάς', 'Η πτυχή του νερού', 'Κόκκινη βροχή']
const works = [Eclipse, Aurora, Swarm]

export function Sky({ index, ...frame }: Frame & { index: number }) {
  const Work = works[index]
  return <svg data-testid="canvas" viewBox="0 0 960 920" width="100%" role="img"
    aria-labelledby="per-title" style={{ display: 'block', height: 'auto', overflow: 'hidden' }}>
    <title id="per-title">{titles[index]}</title>
    <style>{`
      @keyframes perigee-turn { to { transform: rotate(12deg) } }
      @keyframes perigee-return { to { transform: rotate(-15deg) } }
      @keyframes perigee-shine { to { transform: scale(.71); opacity: .73 } }
      @keyframes perigee-flow { to { transform: translateX(24px); opacity: .66 } }
      @keyframes perigee-ebb { to { transform: translateX(-35px) } }
      @keyframes perigee-rain { to { transform: translateX(-82px) } }
      @keyframes perigee-scatter { to { transform: translateX(53px); opacity: .53 } }
    `}</style>
    <rect width="960" height="920" fill="#0b0c11" />
    <Work {...frame} />
  </svg>
}
