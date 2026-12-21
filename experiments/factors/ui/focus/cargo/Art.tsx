export default function Art({ id }: { id: number }) {
  const ink = '#102f50', sea = '#287baf', sky = '#96d9f0', orange = '#fa702d'
  return (
    <svg aria-hidden="true" width="100%" style={{ display: 'block' }} viewBox="0 0 480 240" data-ship={id} fill={ink} strokeLinejoin="round">
      <path fill={sky} opacity=".45" d="M25 121q5-10 15-6 10-26 30-7l10 13zm161-52q10-9 20-6 11-27 31-4 12-2 17 10zm170 18q3-10 15-8 9-22 27-9 7 11 17 9l8 8z"/>
      {[[31,65,1],[58,49,.62],[360,32,.8],[393,48,1.1]].map(([x,y,s]) =>
        <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M0 0Q10-2 16 6Q23-5 34-4Q22 1 17 11Q10 3 0 0"/>)}
      <g fill="none" stroke={ink} strokeWidth="1.7">
        <path d="M48 154V115M47 125L132 44L224 105L333 53M131 33V104M117 49h28m-34 11h41m-28 9h15M145 48v-9M391 146V90m-9 15h19m-10-7 32 43"/>
        <path d="M43 157v-14h44m93 0h185l52-10v12M334 54v49q6 4 0 6t-3-3"/>
        <path strokeDasharray="1.7 12" strokeWidth="11" d="M44 149H366l53-10"/>
      </g>
      <path fill={orange} d="M130 32Q115 26 98 32L110 37L98 44Q115 39 130 44zm262 60 22 5-22 5z"/>
      <path d="M67 154L65 86H94l9 68zM62 88l-1-8h32l2 8zM210 155v-21h7v-33h14v33h10v21z"/>
      <path fill={orange} d="M65 89h30l3 36H66zM205 140v-12h38v12z"/>
      <path fill="white" d="M66 103h30l1 7H66zM222 106h5v20h-5z"/>
      <g transform="translate(224 135) rotate(-35)" stroke={ink} strokeWidth="2">
        <path fill={orange} d="M0-8H132L140 0L132 6H0z"/>
        <path fill="none" d="M0 4l11-10 11 10 11-10 11 10 11-10 11 10 11-10 11 10 11-10 11 10 11-10 11 10"/>
        <circle cx="134" r="4" fill="white"/>
      </g>
      <path fill="white" stroke={ink} strokeWidth="2.5" d="M83 158v-40h19V88h-6v-8h74l-7 29v9h15v40z"/>
      <path fill={sky} d="M103 88h13v30h-13zm-18 33h16v33H85zm64 10h13v26h-13z"/>
      <path d="M94 78h79v6H94zm6 12h66l-3 13h-63zM79 115h102v6H79zm64 14h3v25h-3zm20 0h3v25h-3z"/>
      <path stroke={sky} strokeWidth="8" strokeDasharray="9 3" d="M105 96h57"/>
      <path stroke={ink} strokeWidth="6" strokeDasharray="6 6" d="M92 131h44"/>
      <circle cx="107" cy="145" r="8" fill={ink} stroke={orange} strokeWidth="5"/>
      <circle cx="107" cy="145" r="8" fill="none" stroke="white" strokeWidth="5" strokeDasharray="4 8.57"/>
      <path fill={sea} d="M253 145h98v12h-98zm-68 0h19v12h-19z"/>
      <path d="M32 150H339L452 130Q433 155 422 184L404 199H74Q41 184 32 150"/>
      <path fill={sea} d="M42 157H338L441 138L435 148L347 167H48z"/>
      <path fill={orange} d="M52 181H335L426 172L422 184L404 199H74z"/>
      <path stroke="white" strokeWidth="3" d="M34 152H339L450 132"/>
      <path stroke={sky} strokeWidth="4" strokeDasharray="5 8" d="M65 173h91"/>
      <path fill="none" stroke="white" strokeWidth="2" d="M389 154v16m-5-10h10m-13 3q8 13 16-2"/>
      <circle cx="389" cy="155" r="2.6" fill={ink} stroke="white" strokeWidth="2"/>
      <path fill={sky} d="M7 198l59-4-31-9q24-2 48 7l224 1q48-1 75-9l-8 7q28 0 62-18l-12 13 34-7-34 16 45 4-194 10-82 14 29-10-155-5 26-6z"/>
      <path fill={sea} d="M22 199l164 4-98 2zm229 4q98-4 173-13l-39 9-80 5 41 3-99 4 32-5zM96 214l47 2-36 2z"/>
      <path fill="white" d="M40 190q31-3 47 5l87 2-99 1zm277 8q51-5 84-17l-13 8 40-9q-29 17-111 18"/>
      <path fill={ink} d="M151 209l87 2-60 2zm189 7 63-4-42 6zm-131 11 67-5-19 5z"/>
    </svg>
  )
}
