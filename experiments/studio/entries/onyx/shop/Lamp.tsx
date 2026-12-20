import { useId } from 'react'

const forms = [
  'Ξύλινο τόξο με φωτεινή σφαίρα', 'Κρεμαστός κώνος με ορειχάλκινο λαιμό',
  'Επιτραπέζιο φωτιστικό με πτυχωτό καπέλο', 'Κρεμαστός θόλος με ανάγλυφες ραβδώσεις',
  'Τρεις φωτεινές κυψέλες σε στοίβα', 'Φωτεινή σφαίρα μέσα σε κεκλιμένο δακτύλιο',
]

export default function Lamp({ model, finish }: { model: number, finish: number }) {
  const id = useId()
  const black = finish === 1
  const deep = black ? '#100f0f' : '#653c22'
  const mid = black ? '#292928' : '#b57641'
  const shine = black ? '#595753' : '#e3b379'
  const grain = `url(#${id}-grain)`
  const metal = `url(#${id}-metal)`
  const opal = `url(#${id}-opal)`
  const shade = `url(#${id}-shade)`
  const hanging = model % 2 === 1

  return (
    <svg viewBox="0 0 320 240" style={{ display: 'block', width: '100%', height: 'auto' }}
      role="img" aria-label={`${forms[model]}, ${black ? 'μαύρο' : 'φυσικό'} φινίρισμα`}>
      <defs>
        <linearGradient id={id + '-grain'}>
          <stop stopColor={deep} />
          <stop offset=".08" stopColor={mid} />
          <stop offset=".28" stopColor={shine} />
          <stop offset=".59" stopColor={mid} />
          <stop offset=".94" stopColor={deep} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
        <linearGradient id={id + '-metal'}>
          <stop stopColor="#785129" />
          <stop offset=".23" stopColor="#edc58b" />
          <stop offset=".34" stopColor="#fff4cc" />
          <stop offset=".7" stopColor="#bd8c53" />
          <stop offset="1" stopColor="#5c3c26" />
        </linearGradient>
        <radialGradient id={id + '-opal'} cx=".37" cy=".35" r=".7">
          <stop stopColor="#fffef9" />
          <stop offset=".58" stopColor="#fff8d7" />
          <stop offset=".85" stopColor="#fcd9a0" />
          <stop offset="1" stopColor="#d79961" />
        </radialGradient>
        <linearGradient id={id + '-shade'} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#fff8df" />
          <stop offset=".74" stopColor="#faddab" />
          <stop offset="1" stopColor="#bd8654" />
        </linearGradient>
        <radialGradient id={id + '-shadow'}>
          <stop stopColor="#583622" stopOpacity=".4" />
          <stop offset="1" stopColor="#633d23" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + '-glow'}>
          <stop stopColor="#fffce1" stopOpacity=".86" />
          <stop offset=".64" stopColor="#ffde93" stopOpacity=".29" />
          <stop offset="1" stopColor="#ffc371" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="160" cy={[124, 171, 119, 162, 119, 132][model]} rx="146" ry="89" fill={`url(#${id}-glow)`} />
      {hanging ? (
        <path d="M160 0V80" stroke="#382d23" strokeWidth="2.4" />
      ) : (
        <g>
          <ellipse cx="169" cy="208" rx="116" ry="15" fill={`url(#${id}-shadow)`} />
          <path d="M178 200Q213 200 230 207T291 210" fill="none" stroke="#4e3929" strokeWidth="2" />
        </g>
      )}
      {model === 0 && (
        <g>
          <path d="M93 198V99A67 67 0 0 1 227 99V198" fill="none" stroke={deep} strokeWidth="24" />
          <path d="M89 196V97A67 67 0 0 1 223 97V196" fill="none" stroke={grain} strokeWidth="19" />
          <path d="M83 194V98A73 73 0 0 1 229 98V194" fill="none" stroke={shine} strokeOpacity=".7" />
          <path d="M159 40V78" stroke={deep} strokeWidth="3" />
          <rect x="149" y="67" width="21" height="22" rx="4" fill={metal} />
          <circle cx="160" cy="124" r="44" fill={opal} />
          <path d="M125 117Q129 97 148 92" fill="none" stroke="#fff" strokeWidth="3" opacity=".8" />
          <rect x="73" y="190" width="173" height="19" rx="6" fill={grain} />
          <path d="M75 193H240" stroke={shine} />
          {[89, 223].map(x => <circle key={x} cx={x} cy="199" r="4" fill={metal} />)}
        </g>
      )}
      {model === 1 && (
        <g>
          <rect x="151" y="40" width="18" height="35" rx="3" fill={metal} />
          <rect x="145" y="58" width="30" height="18" rx="4" fill={grain} />
          <path d="M145 70Q160 67 175 70L272 175H48Z" fill={grain} />
          <path d="M146 71L57 172M149 72L75 170" stroke={shine} fill="none" opacity=".65" />
          <path d="M145 72Q160 69 175 72" stroke="#efcb92" strokeWidth="2" fill="none" />
          <ellipse cx="160" cy="175" rx="112" ry="22" fill={deep} />
          <ellipse cx="160" cy="175" rx="106" ry="18" fill={shade} />
          <path d="M126 166A34 34 0 0 0 194 166Q160 158 126 166" fill={opal} />
          <path d="M48 174C49 204 271 204 272 174" fill="none" stroke={metal} strokeWidth="3" />
        </g>
      )}
      {model === 2 && (
        <g>
          <rect x="108" y="195" width="104" height="14" rx="7" fill={grain} />
          <path d="M124 196Q154 170 142 122H178Q166 170 196 196Z" fill={grain} />
          <rect x="141" y="130" width="38" height="10" rx="3" fill={metal} />
          <ellipse cx="160" cy="123" rx="99" ry="14" fill={opal} />
          <ellipse cx="160" cy="34" rx="47" ry="6" fill={deep} />
          {Array.from({ length: 14 }, (_, i) => {
            const x = 113 + i * 94 / 14
            const edge = 55 + i * 15
            const lift = (i - 7) ** 2 / 6
            return (
              <g key={i} transform={`translate(${edge} ${-lift})`}>
                <path d={`M0 126L${x-edge} ${39+lift/2}l6.9 0L15 126 8 132Z`} fill={shade} />
                <path d={`M8 132L${x-edge+3} ${39+lift/2}h4L15 126Z`} fill={grain} />
              </g>
            )
          })}
        </g>
      )}
      {model === 3 && (
        <g>
          <rect x="149" y="40" width="22" height="24" rx="3" fill={metal} />
          <path d="M54 162A106 106 0 0 1 266 162Z" fill={grain} />
          {Array.from({ length: 25 }, (_, i) => {
            const x = (i - 12) * 8.5
            return (
              <path key={i} d={`M160 56C${160+x*.55} 56 ${160+x} 102 ${160+x} 162`}
                stroke={i % 2 ? deep : shine} strokeWidth="2.5" opacity=".5" fill="none" />
            )
          })}
          <ellipse cx="160" cy="162" rx="106" ry="21" fill={deep} />
          <ellipse cx="160" cy="164" rx="100" ry="18" fill={metal} />
          <ellipse cx="160" cy="166" rx="96" ry="16" fill={opal} />
          <path d="M108 166Q160 215 212 166" fill={opal} />
        </g>
      )}
      {model === 4 && (
        <g>
          <rect x="106" y="186" width="108" height="23" rx="6" fill={grain} />
          {[2, 1, 0].map(i => (
            <g key={i} transform={`translate(${i === 1 ? 93 : 75} ${34+i*50})`}>
              <path d="M18 5H132L149 28 131 58H19L1 28Z" fill={grain} />
              <path d="M13 16H137L146 28 137 44H13L4 28Z" fill={opal} />
              <path d="M16 12H134M16 48H134" stroke={metal} strokeWidth="2" />
              <path d="M18 5L37 0H115L132 5Z" fill={shine} />
              <path d="M29 5L18 28 29 57M120 5L131 28 120 57" fill="none" stroke={deep} strokeWidth="3" />
            </g>
          ))}
        </g>
      )}
      {model === 5 && (
        <g>
          <rect x="156.5" y="48" width="7" height="86" fill={metal} />
          <rect x="151" y="41" width="18" height="26" rx="5" fill={grain} />
          <g transform="rotate(-27 160 127)">
            <ellipse cx="160" cy="127" rx="114" ry="64" fill="none" stroke={deep} strokeWidth="19" />
            <ellipse cx="160" cy="124" rx="114" ry="64" fill="none" stroke={grain} strokeWidth="16" />
            <ellipse cx="160" cy="124" rx="106" ry="56" fill="none" stroke={metal} strokeWidth="2" />
            <circle cx="45" cy="119" r="10" fill={metal} />
          </g>
          <rect x="148" y="78" width="24" height="22" rx="5" fill={metal} />
          <circle cx="160" cy="132" r="43" fill={opal} />
          <path d="M132 106Q140 97 153 96" stroke="#fff" strokeWidth="3" fill="none" />
        </g>
      )}
    </svg>
  )
}
