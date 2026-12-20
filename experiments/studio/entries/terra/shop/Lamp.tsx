const portraits = [
  ["Αψίδα, επιτραπέζιο τόξο με κρεμαστή σφαίρα", "διάχυτο φως δεξιά", "#e0d2bd"],
  ["Κώνος, κρεμαστό με πτυχωτό καπέλο", "στενή δέσμη προς τα κάτω", "#d4cbbd"],
  ["Ίριδα, επιτραπέζιο με ακτινωτά πέταλα", "απαλό μετωπικό φως", "#e6d7c6"],
  ["Θόλος, κρεμαστό ημισφαίριο με φαρδύ χείλος", "πλατιά δέσμη προς τα κάτω", "#d8cec2"],
  ["Κυψέλη, επιτραπέζιος κύλινδρος με δικτυωτό περίβλημα", "φως που περνά από το πλέγμα", "#ded4c5"],
  ["Τροχιά, κρεμαστό με λοξό δακτύλιο και σφαίρα", "διάχυτη λάμψη γύρω από τη σφαίρα", "#decbb9"],
]

export const direction = (index: number) => portraits[index][1]

type Props = { index: number, black: boolean, night: boolean }

function Materials({ index, black, night }: Props) {
  const id = (name: string) => `lamp-${index}-${name}`
  const finish = black
    ? ["#141315", "#504d4b", "#363435", "#191819", "#08080a", "#393737"]
    : ["#8b4e27", "#f7d8a1", "#deb076", "#b8793f", "#643116", "#b77940"]
  const brass = ["#5d311a", "#d19a4f", "#fff1bd", "#b57c37", "#5d331c", "#e8bb78"]
  const opal = night
    ? ["#fffef3", "#fff7cd", "#ffc268", "#ed822f"]
    : ["#fffefa", "#f5f0e5", "#b7a99a", "#e4d7c2"]

  return <defs>
    <radialGradient id={id("stage")} cx="22%" cy="20%" r="104%">
      <stop stopColor={night ? "#423b38" : "#fcf7ed"} />
      <stop offset=".73" stopColor={night ? "#242122" : portraits[index][2]} />
      <stop offset="1" stopColor={night ? "#181619" : "#c2b49f"} />
    </radialGradient>
    <linearGradient id={id("body")}>
      {finish.map((color, i) => <stop key={i} stopColor={color} offset={[0, .23, .42, .62, .92, 1][i]} />)}
    </linearGradient>
    <radialGradient id={id("curve")} cx="30%" cy="18%" r="85%">
      {[1, 2, 3, 4, 5].map((c, i) => <stop key={i} stopColor={finish[c]} offset={[0, .28, .57, .92, 1][i]} />)}
    </radialGradient>
    <linearGradient id={id("gold")}>
      {brass.map((color, i) => <stop key={i} stopColor={color} offset={[0, .14, .29, .45, .8, 1][i]} />)}
    </linearGradient>
    <radialGradient id={id("glass")} cx={night ? ".46" : ".31"} cy={night ? ".43" : ".23"} r=".78">
      {opal.map((color, i) => <stop key={i} stopColor={color} offset={[0, .55, .91, 1][i]} />)}
    </radialGradient>
    <linearGradient id={id("fold")}>
      <stop stopColor="#fff8d7" stopOpacity=".4"/>
      <stop offset=".36" stopColor="#ffdc98" stopOpacity="0"/>
      <stop offset="1" stopColor="#160d0a" stopOpacity=".72"/>
    </linearGradient>
    <pattern id={id("grain")} width="21" height="43" patternUnits="userSpaceOnUse" patternTransform="skewX(-6)">
      <path d="M1 0Q-1 16 1 43M4 13Q7 34 4 41M9 0Q12 17 9 43M16 4L15 25M19 0Q16 32 19 43"
        fill="none" stroke="#1b100b" strokeOpacity=".22" strokeWidth=".65"/>
      <path d="M6 2L8 27M14 9L12 42" stroke="#fff4d8" strokeOpacity=".24" strokeWidth=".6"/>
    </pattern>
    <radialGradient id={id("shade")}>
      <stop stopColor="#160d08" stopOpacity=".87"/>
      <stop offset=".53" stopColor="#281509" stopOpacity=".39"/>
      <stop offset="1" stopColor="#391f0c" stopOpacity="0"/>
    </radialGradient>
    <radialGradient id={id("light")}>
      <stop stopColor="#fff7c0"/>
      <stop offset=".35" stopColor="#ffbc5f" stopOpacity=".68"/>
      <stop offset="1" stopColor="#ff8638" stopOpacity="0"/>
    </radialGradient>
    <linearGradient id={id("beam")} x2="0" y2="1">
      <stop stopColor="#ffe7a4" stopOpacity=".68"/>
      <stop offset="1" stopColor="#ffb355" stopOpacity="0"/>
    </linearGradient>
    <filter id={id("soft")} x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="7"/>
    </filter>
  </defs>
}

export function Lamp({ index, black, night }: Props) {
  const [shape, illumination] = portraits[index]
  const label = `${shape}, ${black ? "μαύρο" : "φυσικό"} φινίρισμα, ${night ? illumination : "σβηστό στο φως της ημέρας"}`
  const paint = (name: string) => `url(#lamp-${index}-${name})`
  const body = paint("body"), curve = paint("curve"), gold = paint("gold")
  const seam = black ? "#09080a" : "#512a17"
  const edge = black ? "#9e9891" : "#ffe7b5"
  const warm = night ? "#fff2bc" : "#d7b279"
  const hanging = index % 2 === 1
  const wash = (x: number, y: number, rx: number, ry: number, opacity = 1) =>
    night && <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={paint("light")} opacity={opacity}/>
  const globe = (x: number, y: number, r: number) => (
    <g transform={`translate(${x} ${y}) scale(${r / 50})`}>
      {wash(0, 0, 82, 82)}
      <circle r="50" fill={paint("glass")} stroke={night ? "#ffdb86" : "#eee6d5"} strokeWidth=".7"/>
      <path d="M-39 -22Q-27 -46 -3 -44Q-21 -42 -30 -25Z" fill="#fff" opacity=".58"/>
      <path d="M-45 12A47 47 0 0 0 35 31" fill="none" stroke="#fff8da" strokeOpacity=".62"/>
    </g>
  )
  const foot = (x: number, width: number) => (
    <g transform={`translate(${x} 241) scale(${width / 140} 1)`}>
      <ellipse cx="9" cy="12" rx="90" ry="15" fill={paint("shade")}/>
      <ellipse cy="10" rx="68" ry="11" fill={seam}/>
      <path d="M-70 0V10A70 10 0 0 0 70 10V0Z" fill={gold}/>
      <path d="M-70 -3V8A70 10 0 0 0 70 8V-3Z" fill={body}/>
      <ellipse cy="-3" rx="70" ry="10" fill={curve} stroke={edge} strokeWidth=".7"/>
      <ellipse cy="-4" rx="43" ry="7" fill={paint("shade")}/>
    </g>
  )
  const socket = (y: number) => (
    <g transform={`translate(180 ${y})`}>
      <rect x="-7" y="-8" width="14" height="12" rx="2" fill={gold}/>
      <rect x="-15" width="30" height="21" rx="4" fill={body} stroke={seam}/>
      <path d="M-15 5H15M-15 8H15" stroke={seam}/>
      <rect x="-18" y="16" width="36" height="6" rx="2" fill={gold}/>
    </g>
  )

  return <svg viewBox="0 0 360 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"
    role="img" aria-label={label}>
    <Materials index={index} black={black} night={night}/>
    <rect width="360" height="300" fill={paint("stage")}/>
    {!hanging && <ellipse cx="218" cy="248" rx="144" ry="25" fill={paint("shade")} opacity=".5"/>}
    {hanging && <g>
      <path d="M180 -2V53" stroke={night ? "#070607" : "#2d251e"} strokeWidth="4"/>
      <path d="M179 -2V53" stroke="#c1ac89" strokeWidth=".7"/>
    </g>}

    {index === 0 && <g>
      {wash(226, 161, 161, 162, .84)}
      {wash(235, 246, 116, 22)}
      {foot(147, 155)}
      <path d="M113 235V116C113 30 225 30 225 116" fill="none" stroke={seam} strokeWidth="45"/>
      <path d="M105 235V114C105 26 217 26 217 114" fill="none" stroke={curve} strokeWidth="38"/>
      {Array.from({ length: 10 }, (_, i) => {
        const x = 89 + i * 3.5
        const top = 26 + (x - 105) * 1.33
        return <path key={i} d={`M${x} 231V114C${x} ${top} ${322-x} ${top} ${322-x} 114`}
          fill="none" stroke={i % 3 === 0 ? edge : seam} strokeOpacity={i === 0 ? 1 : .24} strokeWidth=".85"/>
      })}
      <path d="M124 234V114C124 52 198 52 198 114" fill="none" stroke={night ? warm : edge} strokeWidth="1.5"/>
      <path d="M85 222Q111 228 136 222V235Q112 242 85 235Z" fill={gold}/>
      <rect x="197" y="111" width="51" height="7" rx="2" fill={gold}/>
      <rect x="210" y="118" width="25" height="15" fill={gold}/>
      {globe(223, 174, 46)}
      <circle cx="185" cy="238" r="4" fill={gold} stroke={seam}/>
    </g>}

    {index === 1 && <g>
      {night && <path d="M112 198L74 286H286L248 198Z" fill={paint("beam")} filter={paint("soft")}/>}
      {wash(180, 267, 109, 20)}
      {wash(180, 201, 140, 80)}
      {socket(39)}
      <ellipse cx="180" cy="207" rx="101" ry="19" fill={gold} stroke={seam}/>
      <ellipse cx="180" cy="207" rx="97" ry="16" fill={night ? "#ffd889" : "#764123"}/>
      <ellipse cx="180" cy="209" rx="50" ry="13" fill={paint("glass")}/>
      <path d="M79 207L163 60H197L281 207Q180 232 79 207Z" fill={body}/>
      {Array.from({ length: 21 }, (_, i) => {
        const x = i * 9.6 - 101
        const y = 219.5 - x * x / 816
        return <path key={i} transform="translate(180 0)"
          d={`M${x/6} 60L${x} ${y}l5 3 5 -3L${(x+10)/6} 60Z`} fill={paint("fold")}/>
      })}
      <path d="M80 208Q180 237 280 208" stroke={warm} fill="none" strokeWidth="1.6"/>
      <rect x="160" y="58" width="40" height="5" rx="2" fill={gold}/>
    </g>}

    {index === 2 && <g>
      {wash(180, 132, 186, 168)}
      {wash(178, 251, 137, 21, .5)}
      {foot(180, 120)}
      <path d="M168 178H192L198 236Q180 243 162 236Z" fill={gold}/>
      <g transform="translate(180 131) scale(1 .92)">
        <circle r="99" fill={seam}/>
        {Array.from({ length: 30 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 12})`}>
            <path d="M-5 -32L-11 -95Q-12 -111 1 -110Q13 -110 11 -95L5 -32Z" fill={body} stroke={seam} strokeWidth=".8"/>
            <path d="M-3 -38L-8 -98Q-8 -106 -1 -108" fill="none" stroke={edge} strokeOpacity=".68"/>
          </g>
        ))}
        <circle r="100" fill={curve} opacity=".35"/>
        {wash(0, 0, 113, 113, .94)}
        <circle r="56" fill={seam}/>
        <circle r="53" fill={gold}/>
        <circle r="48" fill={seam} stroke={warm}/>
      </g>
      {globe(178, 129, 44)}
    </g>}

    {index === 3 && <g>
      {night && <path d="M65 177L-14 283H374L295 177Z" fill={paint("beam")} filter={paint("soft")}/>}
      {wash(180, 258, 192, 27)}
      {wash(180, 183, 166, 66)}
      {socket(53)}
      <ellipse cx="180" cy="179" rx="132" ry="24" fill={gold} stroke={seam}/>
      <ellipse cx="180" cy="179" rx="127" ry="21" fill={night ? "#ffca72" : "#65341b"}/>
      <ellipse cx="180" cy="185" rx="76" ry="21" fill={paint("glass")}/>
      <path d="M48 179C70 170 53 73 180 73S290 170 312 179Q180 212 48 179Z" fill={curve}/>
      {Array.from({ length: 19 }, (_, i) => {
        const y = i * 4 + 97
        const dx = 78 + 1.03 * (y - 97) - .008 * (y - 97) ** 2
        return <path key={i} d={`M${180-dx} ${y}Q180 ${y+28} ${180+dx} ${y}`}
          fill="none" stroke={i % 2 ? edge : seam} strokeWidth=".7" opacity=".22"/>
      })}
      <path d="M60 163Q180 195 300 163" fill="none" stroke={seam} strokeWidth="3"/>
      <path d="M59 166Q180 198 301 166" fill="none" stroke={gold} strokeWidth="3"/>
      <path d="M48 179Q180 212 312 179" fill="none" stroke={warm} strokeWidth="2"/>
      <path d="M78 129Q95 91 146 84Q103 96 88 130Z" fill={edge} opacity=".25"/>
    </g>}

    {index === 4 && <g>
      {wash(180, 145, 178, 162)}
      {wash(180, 247, 158, 26)}
      {foot(180, 144)}
      <rect x="116" y="53" width="128" height="174" rx="19" fill={paint("glass")}/>
      {[58, 112, 166].map(y => (
        <g key={y} transform={`translate(180 ${y})`}>
          {[-1, 1].map(side => (
            <g key={side} transform={`scale(${side} 1)`}>
              {[0, 32, 58].map((x, i) => (
                <g key={x} transform={`translate(${x} ${-i*i*1.6}) scale(${1-i*.19} 1)`}>
                  <path d="M0 0Q7 17 32 28Q5 43 0 56H15Q21 44 43 32V22Q20 11 15 0Z" fill={body} stroke={seam}/>
                  <path d="M0 0Q7 17 32 28Q5 43 0 56H15Q21 44 43 32V22Q20 11 15 0Z" fill={paint("grain")}/>
                  <path d="M2 0Q10 19 34 28Q10 41 2 56" fill="none" stroke={edge} strokeWidth="1.2"/>
                </g>
              ))}
            </g>
          ))}
          <path d="M-79 -12Q0 3 79 -12V-2Q0 14 -79 -2Z" fill={body} stroke={seam}/>
          <path d="M-79 -3Q0 13 79 -3" fill="none" stroke={gold} strokeWidth="2"/>
        </g>
      ))}
      <ellipse cx="180" cy="46" rx="79" ry="10" fill={curve} stroke={edge}/>
      <ellipse cx="180" cy="46" rx="57" ry="6" fill={seam}/>
      <ellipse cx="180" cy="48" rx="52" ry="4" fill={paint("glass")}/>
      <path d="M102 209Q180 225 258 209V230Q180 248 102 230Z" fill={body} stroke={seam}/>
      <path d="M102 215Q180 231 258 215" fill="none" stroke={gold} strokeWidth="3"/>
    </g>}

    {index === 5 && <g>
      {wash(147, 160, 176, 175)}
      {wash(149, 266, 151, 23, .45)}
      {socket(39)}
      <g transform="translate(180 143) rotate(-30)">
        <ellipse rx="129" ry="68" stroke={seam} strokeWidth="22" fill="none"/>
        <ellipse cy="-5" rx="129" ry="68" stroke={body} strokeWidth="17" fill="none"/>
        <ellipse cy="-6" rx="136" ry="75" stroke={edge} fill="none"/>
        <ellipse cy="-5" rx="121" ry="60" stroke={gold} strokeWidth="3" fill="none"/>
        <path d="M-123 0H120" stroke={seam} strokeWidth="7"/>
        <path d="M-123 -2H120" stroke={gold} strokeWidth="4"/>
        <rect x="70" y="-14" width="38" height="28" rx="5" fill={body} stroke={seam}/>
        <rect x="75" y="-14" width="5" height="28" fill={gold}/>
        <rect x="91" y="-14" width="12" height="28" fill={gold}/>
      </g>
      {globe(146, 162, 59)}
      <path d="M66 207A129 68 -30 0 0 293 76" fill="none" stroke={body} strokeWidth="14"/>
      <path d="M68 203A126 65 -30 0 0 290 75" fill="none" stroke={gold} strokeWidth="2"/>
    </g>}
  </svg>
}
