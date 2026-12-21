const pine = '#134d3c', green = '#347455', sage = '#71a05d', lime = '#c4d981'

function Foliage({ id }: { id: number }) {
  switch (id) {
    case 0:
      return [[-61,1.02], [36,1.1], [-13,1.17], [-36,.94], [64,.91], [13,.84], [-53,.69]].map(([angle,s],i) =>
        <g key={angle} transform={`translate(120 121) rotate(${angle}) scale(${s})`}>
          <path fill={green} d="M-1 0Q-5-26 0-51L1-39V0Z"/>
          <path fill={i%2 ? green : pine} d="M0-29C-32-37-15-82 3-96C28-68 20-40 0-29"/>
          <path fill={sage} d="M0-29Q-10-60 3-96Q25-52 0-29"/>
          {[-44,-54,-64,-74].map((y,j) =>
            <path key={y} transform={`translate(0 ${y}) scale(${1-j*.1})`} fill={i%2 ? lime : '#9bc677'} d="M0 4Q-13-1-15-16Q-6-12 0 0Q5-11 16-14Q12-2 0 4"/>)}
          <path fill="#f3cb92" d="M0-29Q-4-58 3-94Q0-60 0-29"/>
        </g>)
    case 1:
      return [[-1,.98,-19],[1,1,-18],[-1,1,7],[1,.94,12],[1,.95,37],[-1,.91,39]].map(([side,s,angle],i) =>
        <g key={angle} fill={[green,sage,pine,green,pine,green][i]} transform={`translate(120 119) scale(${side*s} ${s}) rotate(${angle})`}>
          <path d="M-2 0Q13-104 91-75Q17-99 2 0"/>
          <path d="M12-44Q4-62 15-83L16-49Q13-19 4-11ZM20-59Q14-76 25-92L23-58Q19-29 12-25ZM28-66Q23-84 39-99L32-67Q27-44 20-35Z"/>
          <path d="M38-73Q38-92 54-100L42-74Q40-54 30-42ZM48-77Q53-93 68-96L52-78Q52-59 42-49ZM58-79Q68-93 81-91L62-79Q62-61 54-52Z"/>
          <path d="M68-79Q83-90 95-83L73-79Q76-65 68-56ZM78-78Q95-82 104-68L83-76Q90-63 81-54ZM87-76Q102-74 105-54Z"/>
        </g>)
    case 2:
      return <path fill="none" stroke={green} strokeWidth="3" d="M120 121Q114 25 58 54Q26 73 49 146M115 116Q87 44 106 18M120 120Q151 30 180 65Q208 80 192 137M120 119Q158 38 134 22"/>
    case 3:
      return [[-65,.97], [65,.93], [-24,1.05], [10,1.11], [39,1], [-45,.91], [26,.78], [-16,.81], [-71,.73], [78,.72]].map(([angle,s],i) =>
        <g key={angle} transform={`translate(120 121) rotate(${angle}) scale(${s})`}>
          <path fill={i%2 ? green : pine} d="M0 8Q-29-8-4-66L0-95C2-68 34-2 0 8"/>
          <path fill={i%3 ? sage : '#88b58a'} d="M0-95C-1-61-27-13 0 8Q-4-22 0-95"/>
          <path fill={lime} d="M-9-56l-4-1 3 5-2 7-4-2 3 6-1 6-4-2 4 6zm17 1 4-2-2 6 1 4 4-1-3 6zM-6-40l4 2-4 1zm9 7 6-1-3 3zm-12 8 6-2-3 4zm13 7 5-2-2 4z"/>
        </g>)
    case 4:
      return [[90,38,19],[152,37,22],[116,24,17],[180,68,21],[59,67,22],[123,60,24],[86,85,21],[151,87,20],[117,98,15]].map(([x,y,r],i) =>
        <g key={x}>
          <path stroke={green} strokeWidth="2" fill="none" d={`M120 121Q121 ${y+13} ${x} ${y}`}/>
          <g transform={`translate(${x} ${y}) rotate(${i*35})`}>
            <circle r={r} fill={[pine,green,sage][i%3]}/>
            <path fill={lime} opacity=".3" d={`M${-r} 0a${r} ${r} 0 0 1 ${r*2} 0Q0 -12 ${-r} 0`}/>
            <path stroke={lime} opacity=".47" fill="none" d="M-11-6Q1 3 12 3M6-11L0 0L-4 12M-9 9L0 0L-4-10M0 0L11-4"/>
            <circle r="2" fill={lime}/>
          </g>
        </g>)
    default:
      return <>
        {[[90,69,-37,.88],[155,83,41,.93],[137,44,21,.98],[116,90,-9,1.12]].map(([x,y,a,s]) =>
          <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
            <ellipse rx="21" ry="33" fill={green}/>
            <path fill={sage} d="M-3-33C-31-28-25 34 3 32Q17-6-3-33"/>
            {[-19,-10,-1,8,17].map((y,i) =>
              <path key={y} transform={`translate(${i%2 ? -4 : 0} ${y})`} fill="#fff1b7" d="M-1 1l-2-4 3 2 2-4v6zm-10 2-3-5 4 2 2-2-1 5zm21 0-2-5 3 2 3-2-2 5z"/>)}
          </g>)}
        {[[70,46],[148,15],[177,60]].map(([x,y],i) =>
          <g key={x} transform={`translate(${x} ${y}) rotate(${i ? 32 : -35})`}>
            <path fill="#c34339" d="M0 4Q-8 3-10-6L-4-4Q-3-12 1-12L5-4L10-7Q10 1 0 4"/>
            <path fill="#ffb24c" d="M0 4Q-7-3-4-7L1-2L6-8Q8-2 0 4"/>
          </g>)}
      </>
  }
}

export default function Art({ id }: { id: number }) {
  return (
    <svg aria-hidden="true" width="100%" style={{ display: 'block' }} viewBox="0 0 240 180">
      <ellipse cx="123" cy="168" rx="54" ry="6" fill="#613618" opacity=".15"/>
      <ellipse cx="120" cy="117" rx="42" ry="7" fill="#ac5033"/>
      <ellipse cx="120" cy="118" rx="38" ry="5" fill="#583930"/>
      <Foliage id={id}/>
      <path fill="#b85635" d="M84 122H156L147 164Q120 174 93 164Z"/>
      <path fill="#e38b58" d="M84 126H136L132 166Q112 170 93 164Z"/>
      <path fill="#993f2e" d="M82 124Q120 130 158 124L154 135Q120 140 86 135Z"/>
      <path fill="#da7246" d="M78 117Q120 124 162 117V129Q120 137 78 129Z"/>
      <path fill="#f6ad75" d="M78 117Q100 120 140 119L135 132Q90 132 78 129ZM94 138L100 163L96 161L91 138Z"/>
      <path fill="none" stroke="#ffe0a6" strokeWidth="2" d="M88 141Q120 147 152 141M91 154Q120 160 149 154"/>
      <path fill="none" stroke="#fff0bf" strokeWidth="4" strokeDasharray={id%2 ? '2 5' : '5 3'} d="M92 148Q120 153 148 148"/>
      {id===2 && [[106,19,-9],[134,25,-40],[79,45,38],[153,49,-29],[92,56,-17],[130,63,30],[54,67,38],[180,65,-30],[69,92,7],[172,93,-22],[49,121,22],[192,116,-8],[102,87,30],[132,92,-14]].map(([x,y,a],i) =>
        <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${i%3 ? 1 : .86})`}>
          <path fill={i%3 ? green : pine} d="M0 0C-17-20-36 12 1 44C36 7 16-17 0 0"/>
          <path fill={sage} d="M0 0Q-8 17 1 44C-36 12-17-20 0 0"/>
          <path fill={lime} d="M0 1L4 13Q7 6 15 3L6 18L13 13L2 33L1 14L-8 6L0 9Z"/>
        </g>)}
    </svg>
  )
}
