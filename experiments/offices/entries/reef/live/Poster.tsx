const paper = "#fff5cd"
const red = "#ff624e"
const blue = "#143bdd"

export default function Poster() {
  return (
    <svg aria-hidden="true" viewBox="0 0 480 240" fill={paper}
      style={{ display: "block", width: "100%", height: "auto" }}>
      {/* Record and glints */}
      <circle cx="308" cy="102" r="90" fill={red} />
      <g transform="translate(308 102)" fill="none" stroke={blue}>
        {[80, 76, 72, 59, 55, 51, 38, 34].map((r, i) => (
          <circle key={r} r={r} strokeWidth={i % 3 === 1 ? 2 : 1}
            strokeDasharray={`${2 * r} ${0.33 * r} ${3.2 * r} 100`}
            transform={`rotate(${-52 + i * 4})`} />
        ))}
        <circle r="23" fill={paper} stroke="none" />
        <circle r="5" fill={blue} />
      </g>
      <path d="M383 22l6 -21 3 2 -7 20zM400 34l22 -24 4 5 -24 21zM410 49l29 -11 1 4 -29 9z" fill={red} />
      <path d="M425 72q2 17 16 18q-15 2 -16 19q-2 -17 -16 -19q14 -2 16 -18
               M76 17q2 13 13 14q-11 2 -13 14q-1 -12 -13 -14q12 -1 13 -14" />
      <path d="M10 73Q25 70 35 81Q49 67 64 68Q47 75 35 91Q26 78 10 73
               M62 59Q69 57 77 63Q86 55 95 56L77 70Z" />
      {/* The negative space in the mainsail forms a waveform. */}
      <path d="M194 9l-7 154h5l5 -153z" />
      <path d="M191 10L119 7l19 11 -23 10 75 -5z" fill={red} />
      <path d="M184 30Q133 89 21 161Q93 145 179 158Z" />
      <path fill={blue} d="M71 141l-1 -5 5 -2 1 7zM82 141l1 -15 5 -1 1 16zM94 141l2 -24 6 -4 -1 28z
        M107 141l2 -38 7 -5 -1 43zM121 141l1 -32 8 -1 -2 33zM135 141l3 -59 7 -6 -2 66z
        M150 142l4 -47 7 -4 -3 51zM165 143l2 -24 5 -1 -1 25z" />
      <path fill={blue} d="M201 13Q284 81 304 162L194 164Z" />
      <path d="M204 24Q268 83 293 153Q242 146 199 157Q220 104 204 24Z" />
      <path fill={red} d="M219 63Q244 92 253 121L220 130Q228 99 219 63Z" />
      {/* Short runs of halftone ink */}
      <g fill={blue} opacity=".7">
        {Array.from({ length: 5 }, (_, row) => (
          <g key={row} transform={`translate(${315 + row * 6} ${134 + row * 6})`}>
            {Array.from({ length: 11 - row * 2 }, (_, col) => (
              <circle key={col} cx={col * 6} r={0.65 + row * 0.26} />
            ))}
          </g>
        ))}
      </g>
      <path fill={blue} d="M0 166H480V196H0Z" />
      <path d="M42 166Q182 176 326 159L291 190H97Q70 186 42 166Z" />
      <path fill={red} d="M76 177Q182 185 306 170L298 177Q186 189 87 182Z" />
      {/* Reflected cuts of light */}
      <path d="M330 166l23 -5 92 4 -61 4zM344 178l125 -3 -12 5 -107 1zM8 182l53 -4 5 5z
        M14 200l48 -4 87 3 -30 4zM151 201l35 -5 110 3 -29 4zM306 198l39 -6 92 4 -34 4z
        M77 213l113 -4 -13 5 -69 2zM236 215l46 -5 83 3 -26 5zM122 229l119 -5 -16 6 -75 1z" />
      <path fill={red} d="M317 186l77 -2 -18 6 -63 -1zM365 206l48 -4 49 2 -35 5z
        M193 209l54 -3 -27 6h-31zM25 218l55 -2 -12 5zM265 224l126 -4 -18 5 -82 2zM205 237l81 -5 -20 6z" />
    </svg>
  )
}
