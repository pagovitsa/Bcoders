import { memo, type CSSProperties } from 'react'

type Props = {
  work: number
  depth: number
  playing: boolean
  instance: 'hero' | 'low' | 'high'
}

type Art = {
  id: string
  z: number
  motion: (name: string, seconds: number, timing?: string) => CSSProperties
}

const descriptions = [
  'Στέμμα της σκιάς. Χρυσά νήματα της κορόνας περιβάλλουν έναν σκοτεινό δίσκο.',
  'Παλιρροϊκό πεδίο. Πράσινες πτυχές του σέλαος διασταυρώνονται κάτω από τα άστρα.',
  'Βροχή από γυαλί. Ρόδινοι και λιλά κρύσταλλοι πέφτουν διαγώνια αφήνοντας φωτεινά ίχνη.',
]

const { sin, cos, PI } = Math
const series = <T,>(length: number, fn: (i: number) => T) =>
  Array.from({ length }, (_, i) => fn(i))
const round = (n: number) => Math.round(n * 10) / 10
const point = (x: number, y: number) => `${round(x)} ${round(y)}`
const radial = (r: number, a: number) => point(450 + r * cos(a), 360 + r * sin(a))

const sky = (
  <g fill="#fff5dc">
    {series(5, layer => (
      <path key={layer} opacity={0.22 + 0.13 * layer} d={series(160 - layer * 34, i => {
        const x = (72 * layer + 281 * i + i * i * 19) % 907
        const y = (213 * layer + 431 * i + i * i * 13) % 727
        const s = 0.45 + layer * 0.29
        const h = layer === 4 && i % 3 === 0 ? 6 : s
        return `M${x} ${y - h}l${s} ${h} -${s} ${h} -${s} -${h}Z`
      }).join('')} />
    ))}
  </g>
)

function Eclipse({ id, z, motion }: Art) {
  const radius = 92 + z * 102
  const outer = 342 + z * 48
  const offset = (delta: number) => (radius + delta) / outer
  const flare = -0.96 + 0.42 * z

  function plume(band: number, i: number) {
    const count = [13, 9, 23][band]
    const a = i * 2 * PI / count + 0.1 * sin(i * 5) + band * 1.8
    const length = [176, 236, 70][band] * (0.72 + 0.28 * cos(4 * a + z * 6 + i))
    const spread = (0.26 + z * 0.44 + 0.1 * sin(i * 4)) * (band === 1 ? -1 : 1)
    return series(14, j => {
      const t = j / 13
      const start = a + t * 0.26
      const reach = radius + length * (0.36 + t * 0.76) * (1.11 - z * 0.35)
      const curl = spread * (0.64 + t * 0.65)
      const p1 = radial(reach, start + curl * 0.18)
      const p2 = radial(reach + length * 0.44, start + curl * 1.32)
      const end = radial(radius - 6, a + curl * 0.91)
      return `M${radial(radius - 6, start)}C${p1} ${p2} ${end}`
    }).join('')
  }

  return (
    <>
      <defs>
        <radialGradient id={`${id}-heat`}>
          <stop offset={offset(-2)} stopColor="#fffce1" />
          <stop offset={offset(5)} stopColor="#ffdc82" />
          <stop offset={offset(18)} stopColor="#ff952e" stopOpacity=".91" />
          <stop offset={offset(62)} stopColor="#f5550b" stopOpacity=".42" />
          <stop offset={offset(126)} stopColor="#c74427" stopOpacity=".16" />
          <stop offset="1" stopColor="#ca4051" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-moon`} fx="38%" fy="65%">
          <stop stopColor="#020410" />
          <stop offset=".84" stopColor="#090917" />
          <stop offset=".98" stopColor="#190e1c" />
          <stop offset="1" stopColor="#73331e" />
        </radialGradient>
        <radialGradient id={`${id}-flash`}>
          <stop stopColor="#fffef0" />
          <stop offset=".17" stopColor="#ffe7a0" stopOpacity=".94" />
          <stop offset=".44" stopColor="#ffae37" stopOpacity=".44" />
          <stop offset="1" stopColor="#ff7220" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="450" cy="360" r={outer} fill={`url(#${id}-heat)`} />
      {[13, 9, 23].map((count, band) => (
        <g key={count} fill="none" stroke={['#ff983e', '#ffd77c', '#fff6b8'][band]}
          strokeWidth={[1.3, 0.85, 1][band]}
          style={motion('spin', [68, 96, 42][band], band === 1 ? 'linear reverse' : 'linear')}>
          {series(count, i => (
            <path key={i} d={plume(band, i)} opacity={round(0.42 + 0.21 * cos(i * 4))} />
          ))}
          <path strokeLinecap="round" strokeWidth="2" opacity=".8" d={series(119, i => {
            const r = radius + 24 + (i * 43) % (180 - 35 * band)
            const a = 2.4 * i + band
            return `M${radial(r, a)}L${radial(r + 1, a + 0.005)}`
          }).join('')} />
        </g>
      ))}
      <circle cx="450" cy="360" r={radius + 2.6} fill="none" stroke="#fffce4" strokeWidth="5" />
      <circle cx="450" cy="360" r={radius} fill={`url(#${id}-moon)`} />
      <g transform={`translate(${radial(radius + 4, flare)}) rotate(${round(flare * 180 / PI)})`}>
        <circle r="83" fill={`url(#${id}-flash)`} />
        <ellipse rx="17" ry="104" fill={`url(#${id}-flash)`} />
        <path d="M-58 0L-3 -3 0 -81 3 -3 77 0 3 3 0 81 -3 3Z" fill="#ffffec" />
      </g>
    </>
  )
}

function Aurora({ id, z, motion }: Art) {
  function curtain(row: number, ink: string) {
    const samples = series(209, i => {
      const t = (i - 104) / 140
      const a = t * (8.5 + row * 1.7) + row * 1.86 + z * (row === 1 ? -3.2 : 3.2)
      const x = 450 + 900 * t + (52 + 63 * z) * sin(a + 0.64)
      const y = 284 + row * 111 + (67 + z * 83) * cos(a) + 32 * sin(1.7 * a + row)
      const lift = 164 + 65 * sin(a * 2 + row) + z * 69
      const lean = 44 * cos(a) + 73 * (1 - row)
      return { x, y, lift, lean }
    })
    const rim = samples.map(p => point(p.x, p.y)).join(' ')
    const reverse = samples.slice().reverse()
    return (
      <g key={row} style={motion('tide', 7 + 2 * row,
        row === 1 ? 'ease-in-out alternate-reverse' : 'ease-in-out alternate')}>
        {[1, 0.68, 0.39, 0.18, 0.076, 0.026].map((height, i) => {
          const top = reverse.map(p => point(p.x + p.lean * height, p.y - p.lift * height))
          return <path key={i} fill={ink} opacity={0.05 + i * 0.041} d={`M${rim}L${top.join(' ')}Z`} />
        })}
        <path stroke={ink} strokeWidth="1.4" opacity=".28" d={samples.map((p, i) => {
          const h = 0.56 + 0.25 * sin(i * 3.9) + 0.18 * cos(i * 0.47)
          return `M${point(p.x, p.y)}l${point(h * p.lean, -h * p.lift)}`
        }).join('')} />
        <path d={`M${rim}`} fill="none" stroke="#cafff1" strokeWidth="2.3" opacity=".95" />
        {series(10, i => {
          const curve = samples.map(p => point(p.x + i * 4, p.y + (i + 1) * (3 + p.lean / 50)))
          return <path key={i} d={`M${curve.join(' ')}`} fill="none" stroke={ink} opacity={0.48 - i * 0.045} />
        })}
      </g>
    )
  }

  return (
    <>
      <defs>
        <radialGradient id={`${id}-sea`}>
          <stop stopColor="#017e82" stopOpacity=".73" />
          <stop offset=".6" stopColor="#104683" stopOpacity=".37" />
          <stop offset="1" stopColor="#163177" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="450" cy="396" rx="612" ry="323" fill={`url(#${id}-sea)`} />
      {curtain(0, '#399add')}
      {curtain(1, '#17ebc8')}
      {curtain(2, '#8cfdcc')}
    </>
  )
}

function Rain({ id, z, motion }: Art) {
  const hues = ['#ff89a6', '#a28af4', '#ffccaa']
  const foreground = [
    [-296, 235, 0.71], [-168, -208, 0.82], [6, 8, 1.43], [203, 289, 0.64],
    [228, -125, 0.95], [-50, 479, 0.87], [98, -481, 0.68], [423, 116, 0.6],
  ]

  function shower(row: number) {
    const group = `${id}-rain-${row}`
    const tilt = 27 + row * 6 + (z - 0.5) * (row * 18 - 12)
    const crystals = row === 2 ? foreground : series(55 - 32 * row, i => [
      (i * 431 + row * 73) % 1120 - 560,
      (i * 107 + 31 * i * i) % 1180 - 590,
      (0.04 + row * 0.21) * (1 + 0.78 * sin(i * 1.38)),
    ])
    return (
      <g key={row} transform={`translate(450 360) rotate(${round(tilt)})`} opacity={0.44 + row * 0.28}>
        <defs>
          <g id={group}>
            {crystals.map(([x, y, size], i) => {
              const spread = 1 + (z - 0.5) * (row - 0.7) * 0.48
              const shift = (z - 0.5) * 214 * cos(i * 4.1 + row)
              const scale = size * (1 + (z - 0.5) * (row - 0.72) * 0.72)
              const twist = (5 + z * 11) * sin(i * 17)
              return <use key={i} href={`#${id}-shard`} color={hues[(i + row) % 3]}
                transform={`translate(${point(x * spread, y + shift)}) rotate(${round(twist)}) scale(${scale.toFixed(3)})`} />
            })}
          </g>
        </defs>
        <g style={motion('fall', [82, 45, 28][row])}>
          {[-2560, -1280, 0, 1280].map(y => <use key={y} href={`#${group}`} y={y} />)}
        </g>
      </g>
    )
  }

  return (
    <>
      <defs>
        <linearGradient id={`${id}-tail`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#9b75ff" stopOpacity="0" />
          <stop offset=".71" stopColor="#c67bff" stopOpacity=".28" />
          <stop offset="1" stopColor="#ffcebd" stopOpacity=".8" />
        </linearGradient>
        <radialGradient id={`${id}-haze`}>
          <stop stopColor="#d64e86" stopOpacity=".31" />
          <stop offset=".59" stopColor="#8055cb" stopOpacity=".18" />
          <stop offset="1" stopColor="#683cd0" stopOpacity="0" />
        </radialGradient>
        <g id={`${id}-shard`}>
          <path fill={`url(#${id}-tail)`} d="M-39 4L-32 -294 -17 -83 -4 -421 8 -108 22 -306 32 18Z" />
          <path stroke="currentColor" opacity=".52" d="M-44 12V-139M-3 -60V-434M37 -32V-218" />
          <path fill="currentColor" d="M-39 4L-11 -95 21 -49 32 18 2 89Z" />
          <path fill="#fffbe8" d="M-39 4L-11 -95 -17 -5 2 89Z" />
          <path fill="#ffe0d9" d="M-11 -95L21 -49 -4 -28Z" />
          <path fill="#61327b" d="M-17 -5L-4 -28 32 18 2 89Z" />
          <path fill="currentColor" d="M-17 -5L9 16 2 89Z" />
          <path fill="#fff5ea" opacity=".76" d="M-4 -28L21 -49 9 16 2 89Z" />
          <path fill="#fcb7e1" opacity=".6" d="M9 16L32 18 2 89Z" />
          <path stroke="#fff3de" fill="none" strokeWidth="1.2" d="M-39 4L-11 -95 21 -49 32 18 2 89Z M-39 4L9 16 21 -49" />
          <path fill="#fff5e0" d="M-52 -33L-47 -50 -45 -40Z M44 7L48 -9 52 -3Z M-25 43L-14 66 -23 59Z" />
        </g>
      </defs>
      <ellipse cx="450" cy="360" rx="308" ry="592" transform="rotate(39 450 360)" fill={`url(#${id}-haze)`} />
      {[0, 1, 2].map(shower)}
    </>
  )
}

function Scene({ work, depth, playing, instance }: Props) {
  const id = `perigeio-${instance}`
  const Painting = [Eclipse, Aurora, Rain][work]
  const motion: Art['motion'] = (name, seconds, timing = 'linear') => ({
    transformOrigin: '450px 360px',
    animation: `${id}-${name} ${seconds}s ${timing} infinite`,
    animationPlayState: playing ? 'running' : 'paused',
  })

  return (
    <svg viewBox="0 0 900 720" preserveAspectRatio="xMidYMid meet" width="100%"
      style={{ display: 'block', height: 'auto', background: '#080b19', overflow: 'hidden' }}
      xmlns="http://www.w3.org/2000/svg" role="img" aria-label={descriptions[work]}
      data-testid={instance === 'hero' ? 'canvas' : undefined}>
      <style>{`
        @keyframes ${id}-spin { to { transform: rotate(360deg) } }
        @keyframes ${id}-tide {
          from { transform: translate(-48px, 16px) skewY(-2deg) }
          to { transform: translate(48px, -16px) skewY(2deg) }
        }
        @keyframes ${id}-fall { to { transform: translateY(1280px) } }
      `}</style>
      <rect width="900" height="720" fill="#080b19" />
      {sky}
      <Painting id={id} z={depth / 100} motion={motion} />
    </svg>
  )
}

export default memo(Scene)
