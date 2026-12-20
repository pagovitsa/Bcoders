import { memo, useId } from 'react'

function paints(id: string) {
  const url = (key: string) => `url(#${id}-${key})`
  return {
    body: url('body'), edge: url('edge'), brass: url('brass'), milk: url('milk'),
    light: url('light'), glow: url('glow'), dark: url('dark'), soft: url('soft'),
  }
}

type Paint = ReturnType<typeof paints>

function Globe({ x, y, r, milk, glow }: Paint & { x: number, y: number, r: number }) {
  return <g transform={`translate(${x} ${y}) scale(${r / 100})`}>
    <circle r="158" fill={glow} />
    <circle r="100" fill={milk} />
    <path d="M-94 -24A97 97 0 0 1 -12 -96" stroke="#fff9dc" strokeWidth="2" fill="none" />
    <ellipse cx="-29" cy="-72" rx="29" ry="8" transform="rotate(-24)" fill="white" opacity=".48" />
    <path d="M-79 54Q-12 139 71 65Q-7 130 -79 54" fill="#ffffec" opacity=".6" />
  </g>
}

function Arch(p: Paint) {
  return <>
    <path d="M98 272h238v12a119 14 0 0 1-238 0Z" fill={p.body} />
    <path d="M98 284a119 12 0 0 0 238 0" fill="none" stroke={p.brass} strokeWidth="2.5" />
    <ellipse cx="217" cy="272" rx="119" ry="13" fill={p.edge} />
    <ellipse cx="154" cy="273" rx="44" ry="6" fill={p.dark} />
    <path d="M130 273V154C130 89 169 47 240 47C293 47 325 75 325 105L312 112H270C270 94 258 82 236 82C201 82 178 113 178 160V273Z" fill={p.edge} />
    <path d="M117 273V157C117 84 164 34 240 34C297 34 325 73 325 104H281C278 79 261 70 239 70C199 70 165 104 165 156V273Q140 278 117 273Z" fill={p.body} />
    <path d="M119 270V159C119 87 164 35 240 35C286 35 313 61 320 81" stroke="#fff2ca" strokeOpacity=".6" fill="none" />
    <g fill="none" strokeWidth="1.3">
      {Array.from({ length: 10 }, (_, i) =>
        <path key={i} d={`M${122 + 4*i} 273q${i%3 - 1} -46 0 -115C${122 + 4*i} 90 177 ${38 + i*3} 238 ${38 + i*3}Q${311 - 4*i} ${38 + i*3} ${321 - 4*i} 98`}
          stroke={i%3 ? '#2b150c' : '#ffe9b6'} opacity=".19" />)}
    </g>
    <rect x="273" y="98" width="54" height="27" rx="5" fill={p.brass} />
    <path d="M274 103h52m-52 4h52" stroke="#4a2d18" opacity=".6" />
    <Globe {...p} x={300} y={186} r={71} />
  </>
}

function Cone(p: Paint) {
  return <>
    <rect x="228" y="64" width="24" height="28" rx="4" fill={p.brass} />
    <path d="M212 110V83Q213 74 223 74H257Q267 74 268 83V110Z" fill={p.body} />
    <path d="M212 82H268M212 86H268" stroke="#261411" opacity=".32" />
    <rect x="210" y="97" width="60" height="10" rx="3" fill={p.brass} />
    <path d="M210 104H270L430 224Q434 227 433 231H47Q46 227 50 224Z" fill={p.body} />
    {Array.from({ length: 23 }, (_, i) => {
      const w = 34 + i*7
      return <path key={i} d={`M${240-w} ${108+i*5.25}q${w} ${-w*.24} ${2*w} 0`}
        fill="none" stroke={i%2 ? '#fffcec' : '#2c1710'} opacity=".11" />
    })}
    <path d="M55 223L211 105H269" fill="none" stroke="#fff2cf" strokeWidth="1.4" opacity=".62" />
    <ellipse cx="240" cy="230" rx="193" ry="30" fill={p.edge} />
    <ellipse cx="240" cy="231" rx="189" ry="26" fill={p.brass} />
    <ellipse cx="240" cy="230" rx="184" ry="24" fill={p.light} />
    <ellipse cx="240" cy="224" rx="56" ry="21" fill={p.milk} />
    <path d="M66 242Q214 275 395 245Q231 268 66 242" fill="#fff9cb" />
  </>
}

// Each wedge has a lit fold and a recessed fold, compressed at the sides.
function Iris(p: Paint) {
  const ribs = Array.from({ length: 27 }, (_, i) => {
    const t = (i-13)/13
    const u = (3*t - t*t*t)/2
    return { top: `${240 + 69*u} ${52 + 9*(1-u*u)}`, x: 240 + 171*u, y: 145 + 33*(1-u*u) }
  })
  return <>
    <ellipse cx="240" cy="146" rx="170" ry="33" fill={p.light} />
    <path d="M213 151H267C253 204 245 247 302 270C323 279 325 298 240 298S157 279 178 270C235 247 227 204 213 151Z" fill={p.body} />
    <path d="M222 182C241 261 184 264 177 277Q243 260 222 182" fill="white" opacity=".35" />
    <path d="M165 282C180 296 300 296 315 282" stroke={p.brass} strokeWidth="4" fill="none" />
    <rect x="218" y="173" width="44" height="20" rx="5" fill={p.brass} />
    <path d="M219 188H261" stroke="#704420" />
    <ellipse cx="240" cy="52" rx="69" ry="10" fill={p.edge} />
    <ellipse cx="240" cy="52" rx="63" ry="8" fill={p.light} />
    <path d="M171 52H309L411 145Q240 211 69 145Z" fill={p.body} />
    {ribs.slice(1).map((b, i) => {
      const a = ribs[i]
      const mid = `${(a.x + b.x)/2} ${(a.y + b.y)/2 + 6}`
      return <g key={i}>
        <path d={`M${a.top}L${b.top}L${b.x} ${b.y}L${mid}L${a.x} ${a.y}Z`} fill={p.body} />
        <path d={`M${b.top}L${b.x} ${b.y}L${mid}Z`} fill="#301b1b" opacity=".29" />
        <path d={`M${a.top}L${mid}`} stroke="#fff4cc" strokeWidth="1.3" opacity=".53" />
      </g>
    })}
    <path d="M76 146Q240 209 404 146" stroke="#ffdfa1" opacity=".58" fill="none" strokeWidth="2" />
  </>
}

function Dome(p: Paint) {
  return <>
    <rect x="224" y="42" width="32" height="36" rx="6" fill={p.brass} />
    <rect x="213" y="54" width="54" height="19" rx="6" fill={p.edge} />
    <path d="M74 222C78 122 149 63 240 63S402 122 406 222Z" fill={p.body} />
    <path d="M81 206Q104 71 243 65Q128 75 81 206" fill="#ffe5c7" opacity=".69" />
    <path d="M119 156Q154 84 212 80Q172 98 151 159Z" fill="#ffefdf" opacity=".23" />
    <path d="M164 151L182 116L184 116L169 149Z" fill="#fff4ce" opacity=".37" />
    <path d="M301 76Q380 111 394 207L357 201Q356 115 301 76" fill="#34170e" opacity=".14" />
    <ellipse cx="240" cy="222" rx="166" ry="32" fill={p.edge} />
    <ellipse cx="240" cy="222" rx="164" ry="29" fill={p.brass} />
    <ellipse cx="240" cy="222" rx="160" ry="26" fill={p.light} />
    <path d="M174 214C174 190 306 190 306 214A66 68 0 0 1 174 214" fill={p.milk} />
    <ellipse cx="240" cy="233" rx="135" ry="77" fill={p.glow} />
  </>
}

function Hive(p: Paint) {
  return <>
    <path d="M154 257H326V285a86 13 0 0 1-172 0Z" fill={p.body} />
    <path d="M154 283a86 12 0 0 0 172 0" stroke={p.brass} fill="none" strokeWidth="3" />
    <rect x="166" y="69" width="148" height="207" rx="23" fill={p.light} />
    {Array.from({ length: 29 }, (_, i) =>
      <path key={i} d={`M${170+5*i} 72v200`} stroke="#fff4bf" opacity=".47" strokeWidth="1.5" />)}
    {[91,111,126,133,133,126,111,91].map((r, i) =>
      <g key={i} transform={`translate(240 ${267 - i*28})`}>
        <ellipse rx={r-3} ry="17" cy="4" fill={p.light} />
        <path d={`M-${r} 0a${r} 13 0 0 1 ${r*2} 0v7a${r} 13 0 0 1 -${r*2} 0Z`} fill={p.body} />
        <ellipse rx={r} ry="13" fill={p.edge} />
        <path d={`M-${r} 0a${r} 13 0 0 0 ${2*r} 0`} stroke="#fff6d0" strokeWidth="1.2" fill="none" opacity=".58" />
        {i < 7 && <ellipse rx={r-11} ry="10" cy="-3" fill={p.light} />}
      </g>)}
    <ellipse cx="240" cy="71" rx="72" ry="9" fill={p.brass} />
    <ellipse cx="240" cy="70" rx="68" ry="7" fill={p.dark} />
  </>
}

function Orbit(p: Paint) {
  return <>
    <rect x="226" y="38" width="28" height="38" rx="4" fill={p.brass} />
    <rect x="234" y="63" width="12" height="154" fill={p.body} />
    <rect x="220" y="67" width="40" height="31" rx="5" fill={p.body} />
    <g fill="none" stroke={p.body} strokeWidth="17">
      <path d="M48 237C18 157 370 13 428 109S83 325 48 237Z" />
      <path d="M422 239C454 149 119 11 68 105S378 329 422 239Z" />
    </g>
    <g fill="none" stroke="#fff4c2" opacity=".63" strokeWidth="1.8">
      <path d="M44 237C13 155 370 6 432 107M47 229C83 317 428 192 430 114" />
      <path d="M426 239C459 147 119 4 64 103M64 108C46 183 378 320 420 233" />
    </g>
    <rect x="217" y="185" width="46" height="44" fill={p.brass} rx="6" />
    <Globe {...p} x={119} y={139} r={58} />
    <Globe {...p} x={365} y={175} r={47} />
    <Globe {...p} x={240} y={249} r={41} />
  </>
}

const designs = [
  { name: 'Αψίδα', form: 'ξύλινη αψίδα με γυάλινη σφαίρα', Body: Arch, top: 34, bottom: 298, cm: 44, wall: '#cc9f89', base: 217, width: 119 },
  { name: 'Κώνος', form: 'φαρδύ κωνικό καπέλο', Body: Cone, top: 64, bottom: 260, cm: 28, wall: '#aeb8af' },
  { name: 'Ίριδα', form: 'πτυχωτό μεταξωτό καπέλο', Body: Iris, top: 42, bottom: 298, cm: 32, wall: '#c4afa1', base: 240, width: 73 },
  { name: 'Θόλος', form: 'θολωτό κέλυφος με οπαλίνα', Body: Dome, top: 42, bottom: 282, cm: 40, wall: '#c5beb4' },
  { name: 'Κυψέλη', form: 'οκτώ δίσκοι γύρω από φωτεινό πυρήνα', Body: Hive, top: 58, bottom: 298, cm: 24, wall: '#b7ac98', base: 240, width: 86 },
  { name: 'Τροχιά', form: 'τρεις σφαίρες σε δύο δακτυλίους', Body: Orbit, top: 38, bottom: 290, cm: 42, wall: '#d4a998' },
]

const brass = ['#553216','#cf8640','#f5cd80','#fff4ba','#c08a4d','#945323','#d4a762','#663919']
const finishes = [
  ['#814528','#c38350','#e7b577','#c57c42','#91502d','#65301d','#a15e36'],
  brass,
  ['#ae794a','#edc28a','#fff2c6','#ffe8a6','#efd49c','#c4925d'],
  ['#923e27','#ce6241','#ea9974','#d26948','#a5452c','#75321e','#903e28'],
  ['#653219','#bb7034','#dead67','#cb894d','#774123','#5e2a18','#a96031'],
  brass,
]
const ebony = ['#151214','#464445','#595553','#2b2729','#171417','#09080b','#3b3638']

function Stops({ colors }: { colors: string[] }) {
  return colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />)
}

type Props = { index: number, finish: number }

const Picture = memo(function Picture({ index, finish, scale }: Props & { scale: boolean }) {
  const id = useId()
  const p = paints(id)
  const { name, form, top, bottom, cm, Body, wall, base, width } = designs[index]
  const color = finish ? 'μαύρο' : 'φυσικό'
  const ratio = cm / (bottom - top)
  return <svg viewBox={scale ? '-36 -50 72 52' : '0 0 480 336'} style={{ display: 'block', width: '100%', height: 'auto' }}
    role="img" aria-label={`${name}, ${form}, ${color} φινίρισμα`}>
    <defs>
      <linearGradient id={id+'-body'}><Stops colors={finish ? ebony : finishes[index]} /></linearGradient>
      <linearGradient id={id+'-brass'}><Stops colors={brass} /></linearGradient>
      <linearGradient id={id+'-edge'} x2=".8" y2="1">
        <Stops colors={finish ? ['#857970','#373233','#111013'] : ['#f3d09e','#a16439','#4e2416']} />
      </linearGradient>
      <radialGradient id={id+'-milk'} cx=".39" cy=".35" r=".69">
        <stop stopColor="#fffff9" /><stop offset=".56" stopColor="#fff8d7" />
        <stop offset=".81" stopColor="#ffd79b" /><stop offset="1" stopColor="#be7245" />
      </radialGradient>
      <radialGradient id={id+'-light'}>
        <Stops colors={['#fffef1','#fff1b1','#ffcb73','#dc8234','#87401a']} />
      </radialGradient>
      <radialGradient id={id+'-glow'}>
        <stop stopColor="#fff3ac" stopOpacity=".73" /><stop offset="1" stopColor="#ffde86" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id+'-dark'}>
        <stop stopColor="#32150c" /><stop offset="1" stopColor="#3a1f16" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={id+'-studio'} x2=".9" y2=".6">
        <stop stopColor="#fffcf0" stopOpacity=".53" /><stop offset=".57" stopColor="#ffeccf" stopOpacity=".18" />
        <stop offset="1" stopColor="#392027" stopOpacity=".13" />
      </linearGradient>
      <filter id={id+'-soft'} x="-50%" y="-100%" width="200%" height="300%">
        <feGaussianBlur stdDeviation="9" />
      </filter>
    </defs>
    {scale ? <g stroke="#875740" strokeWidth=".55" opacity=".27">
      <path d="M-36 -40H36M-36 -30H36M-36 -20H36M-36 -10H36" />
      <path d="M-36 0H36" strokeWidth="1.4" />
    </g> : <>
      <rect width="480" height="336" fill={wall} />
      <rect width="480" height="336" fill={`url(#${id}-studio)`} />
      <path d="M-20 312L215 -30H50L-20 70ZM-20 360L265 -30H241L-20 339Z" fill="#fff8de" opacity=".23" filter={p.soft} />
      {base && width ? <>
        <path d="M-20 240L500 236V350H-20Z" fill="#ffedd9" opacity=".21" filter={p.soft} />
        <ellipse cx="221" cy="278" rx="247" ry="62" fill={p.glow} />
        <ellipse cx="386" cy="277" rx="164" ry="19" transform="rotate(-6 386 277)" fill="#48201b" opacity=".34" filter={p.soft} />
        <ellipse cx={base} cy="293" rx={width*1.35} ry="17" fill={p.dark} />
      </> : <>
        <ellipse cx="255" cy="281" rx="290" ry="100" fill={p.glow} />
        <rect x="237.5" width="5" height={top+2} fill="#332629" />
        <path d={`M239 0V${top}`} stroke="#a1907f" />
      </>}
    </>}
    <g transform={scale ? `scale(${ratio}) translate(-240 ${-bottom})` : undefined}>
      <Body {...p} />
    </g>
  </svg>
})

export function Lamp({ index, finish }: Props) {
  return <Picture index={index} finish={finish} scale={false} />
}

export function Scale({ finishes }: { finishes: number[] }) {
  return <figure style={{ margin: 0, color: '#381e2b' }}>
    <div style={{ display: 'flex', flexWrap: 'wrap', rowGap: 16 }}>
      {[0, 3].map(start =>
        <div key={start} style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', flex: '1 1 330px', minWidth: 0 }}>
          {designs.slice(start, start+3).map(({ name, cm }, i) =>
            <div key={name} style={{ textAlign: 'center', fontSize: 13, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
              <Picture index={start+i} finish={finishes[start+i]} scale />
              <strong>{name}</strong><br />{cm} εκ.<br />
              {finishes[start+i] ? 'Μαύρο' : 'Φυσικό'}
            </div>)}
        </div>)}
    </div>
    <figcaption style={{ fontSize: 13, marginTop: 12 }}>Οι οριζόντιες γραμμές απέχουν 10 εκατοστά.</figcaption>
  </figure>
}
