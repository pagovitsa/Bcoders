import type { ArtProps } from "./design"

export function Heron({ p, intensity }: ArtProps) {
  const { paper, ink, pop, accent } = p
  const beams = intensity + 5
  const spread = 76 + 4 * intensity

  return (
    <g fill={ink}>
      {/* Each tapered cut starts just above the bell. */}
      <g transform="translate(560 304)">
        {Array.from({ length: beams }, (_, i) => {
          const angle = 29 + spread * (i / (beams - 1) - 0.5)
          const rightEdge = Math.floor(154 / Math.sin(Math.max(1, angle + 5) * Math.PI / 180))
          const length = Math.min(290, rightEdge, 165 + intensity * 12 + [28, -24, 42, -8][i % 4])
          const w = Math.round(length * spread / beams / 172)
          return (
            <path key={i} transform={`rotate(${angle})`} fill={[ink, pop, accent, ink, pop][i % 5]}
              d={`M-2 ${-59 - i % 3 * 13} L${-w} ${-length + 6} L${w} ${-length} L2 -58Z`} />
          )
        })}
      </g>
      <path d="M383 18l6 29 22 6-22 8-7 32-6-32-24-6 24-8Z" fill={accent} />
      <path d="M56 272l5 23 19 6-19 4-6 27-6-27-19-5 20-5Z" fill={pop} />
      <path d="M650 486l7 34 29 6-30 9-7 35-6-35-27-7 27-8Z" />
      <path d="M605 449l5 17 14 4-15 5-4 17-5-17-15-4 16-5Z" fill={accent} />

      {/* Folded stilts and trailing plumes */}
      <path d="M125 476l-33 64 97 55 38 0-108-63 39-48Z
        M204 472l-7 78 57 45h39l-78-55 12-60Z" fill={pop} />
      <path d="M238 475Q108 551 8 566l45-40-45 15Q90 420 184 413Z" />
      <path fill={accent} d="M260 78C239 28 171 33 132 76
        C104 106 40 127 56 203C68 261 153 276 176 324
        C110 311 44 377 8 464L7 514Q114 547 220 508
        C304 477 327 391 270 311C232 257 185 231 157 207
        C120 174 158 142 184 136L238 119Z" />
      <path d="M51 165C79 77 179 58 206 74
        C127 101 93 161 112 203Q88 177 97 143Q68 163 66 225Z" />
      <path fill={paper} d="M219 110C194 138 106 131 138 196
        Q109 173 132 142L115 155Q125 121 179 100Z
        M154 216Q257 277 275 344Q240 285 190 256L212 283Z" />
      <path d="M244 58Q211 21 135 44L14 95Q93 73 145 79L14 135
        Q91 121 183 84L244 98Z" />
      <path fill={paper} d="M93 70Q174 30 214 55L167 54Z" />
      <path fill={pop} d="M250 70L386 159 231 116 231 98Z" />
      <path d="M231 101L384 157 233 116Z" />
      <path d="M263 93l27 12-30-6Z" />
      <path fill={ink} d="M149 107L194 66Q224 48 252 96L216 117Z" />
      <circle cx="211" cy="88" r="23" fill={paper} />
      <circle cx="218" cy="91" r="13" />
      <circle cx="222" cy="86" r="4" fill={paper} />

      {/* Far wing behind the crook */}
      <path d="M196 247Q267 272 323 249L392 219Q404 218 402 235
        L364 263 417 242 409 267 368 310 255 341Z" />
      <path d="M260 273Q298 279 339 260L298 285Z" fill={paper} />
      <path d="M234 276l50-18-8 43-31-8-20 27-27-33Z" fill={pop} />
      <circle cx="240" cy="285" r="9" />

      {/* Flame enamel, curved bow, and flared bell */}
      <path d="M389 162Q445 180 425 230" stroke={pop} strokeWidth="32" fill="none" />
      <path d="M399 161Q432 177 433 198" stroke={paper} strokeWidth="5" fill="none" />
      <path d="M349 151L359 137 409 150 397 179Z" />
      <path d="M391 148l5 1-10 24-5-2Z" fill={paper} />
      <g transform="translate(425 226) rotate(18)">
        <path fill={pop} d="M-21 -10L-46 232C-54 323 6 363 72 355
          C180 345 205 268 218 192Q234 101 267 66L50 20
          Q110 84 100 173L93 227C88 284 35 283 39 230L21 -10Z" />
        <path d="M-37 241C-33 385 171 377 201 213
          C157 360-10 347-37 241ZM47 289Q100 295 114 213L123 156
          Q127 310 47 289Z" />
        <path fill={paper} d="M178 233Q205 160 204 117L226 113
          Q216 175 178 233ZM-29 253Q-16 314 39 322Q-26 324-29 253Z" />
        <path d="M124 154l8 24 21 6-22 5-6 25-6-24-15-7 15-6Z" fill={paper} />
        <path d="M-27 -12H27V2H-27ZM-46 225H43V239H-46Z" />
        <path d="M-13 12L-20 219M9 10L13 211" stroke={ink} strokeWidth="6" fill="none" />
        {[22, 52, 82, 122, 155, 188, 216].map((y, i) => (
          <g key={y} transform={`translate(${i % 2 ? 11 : -14} ${y})`}>
            <path d="M-29 -3H27V3H-29Z" />
            <circle r={i < 3 ? 14 : 17} />
            <circle r={i < 3 ? 8 : 10} fill={paper} />
            <circle r="3" />
          </g>
        ))}
        <path d="M-25 43Q-53 77-46 175L-32 194" fill="none" stroke={ink} strokeWidth="5" />
      </g>
      <g transform="translate(560 315) rotate(30)">
        <ellipse rx="128" ry="36" fill={pop} />
        <ellipse rx="117" ry="26" />
        <path d="M-93 1Q-44-35 88-6Q-15-20-93 1Z" fill={paper} />
        <path d="M-44 20Q-11-3 72 13Q14 29-44 20Z" fill={accent} />
      </g>

      {/* Finger feathers, three resting on the lower stack */}
      <path d="M4 492Q68 336 156 324Q199 318 268 351L365 321
        Q382 317 377 336L327 360 374 349Q388 350 381 365
        L326 391 365 385Q380 388 364 403L268 437
        Q200 466 125 465L16 529 53 478Z" />
      <path fill={paper} d="M40 453Q132 310 240 370Q143 334 40 453Z
        M67 466Q170 364 235 391Q166 385 67 466Z
        M122 459Q186 404 246 406Z
        M289 362l32-2-42 12ZM270 400l52-10-60 22Z" />
      <path fill={accent} d="M185 428l54-5-88 25ZM125 380l27-23 25 1Z" />
    </g>
  )
}

export function Octopus({ p, intensity }: ArtProps) {
  const { paper, ink, pop, accent } = p
  const grooves = 4 + intensity
  return (
    <g fill={pop}>
      {/* Back arms appear and disappear behind the platter. */}
      <path d="M197 158C259 159 323 5 417 13C509 21 476 131 419 112
        Q390 102 411 70Q412 101 433 87C460 68 420 23 388 71
        C335 151 343 192 219 235Z" />
      <path d="M294 143Q352 49 390 40" fill="none" stroke={paper} strokeWidth="10"
        strokeDasharray="1 19" strokeLinecap="round" />
      <path d="M348 202C509 184 480 7 631 29C739 46 710 191 656 198
        C612 203 597 158 637 143Q621 166 644 171C671 174 692 76 626 80
        C536 85 637 252 514 289Z" />
      <path d="M506 140Q529 26 631 52" stroke={paper} strokeWidth="12" strokeLinecap="round"
        strokeDasharray="1 22" fill="none" />
      <path d="M533 207C635 157 659 307 700 222
        Q720 337 646 335Q597 333 551 288Z" />
      <path d="M515 283C646 288 759 451 676 553C614 629 515 536 575 487
        C611 457 650 510 614 527Q627 500 599 503C570 506 611 572 647 529
        C705 458 584 394 499 446Z" />
      <path d="M614 353Q708 423 669 519" fill="none" stroke={paper} strokeWidth="13"
        strokeDasharray="1 23" strokeLinecap="round" />
      <path d="M163 203C49 179-10 265 16 363C37 443 148 425 105 347
        C108 388 61 378 62 337Q63 277 173 293Z" />
      <path d="M24 448l9 28 24 6-24 6-8 35-5-34-19-6 18-7Z
        M509 8l6 17 16 5-16 5-6 20-5-19-17-5 17-6Z" fill={accent} />

      <g transform="translate(370 358) rotate(-16) scale(1 .89)">
        <circle cy="10" r="268" fill={ink} />
        <circle r="266" stroke={paper} strokeWidth="6" fill={ink} />
        <circle r="253" stroke={paper} strokeWidth="2" fill="none" />
        {/* Changing the spacing and offset keeps the reflections moving together. */}
        <g fill="none" transform={`rotate(${intensity * 7 - 28})`}>
          {Array.from({ length: grooves }, (_, i) => {
            const r = 109 + 132 * i / (grooves - 1)
            return (
              <circle key={i} r={r} pathLength="360" stroke={i % 3 === 0 ? accent : paper}
                strokeWidth={i % 3 === 0 ? 11 : 3}
                strokeDasharray="54 6 9 44 14 53 54 6 9 44 14 53"
                strokeDashoffset={i * 2} />
            )
          })}
          <path d="M-65 66L-181 165 -115 216 -43 80Z
            M65-66L181-165 115-216 43-80Z" fill={accent} />
          <path d="M-158 188L-53 73 -143 198Z M158-188L53-73 143-198Z" fill={paper} />
        </g>
        <circle r="92" fill={pop} stroke={paper} strokeWidth="5" />
        <path d="M-86 0A86 86 0 0 0 86 0Z" fill={accent} />
        <path d="M-75-13l18-3 5-21 7 21 12-2 8-32 8 22 14-50 13 49
          7-15 10 29 10-5 7-18 7 20 20 5Z" fill={ink} />
        <circle r="22" fill={paper} />
        <circle r="9" fill={ink} />
        <path d="M-56 38Q0 91 56 38" stroke={paper} strokeWidth="6" fill="none" />
      </g>

      {/* Counterweight, stepped arm and cartridge */}
      <g stroke={ink} strokeWidth="7" strokeLinejoin="round">
        <circle cx="595" cy="116" r="49" fill={paper} />
        <circle cx="595" cy="116" r="33" fill={accent} />
        <path d="M581 69L604 66 616 210 493 311 479 292 592 198Z" fill={paper} />
        <path d="M565 49L609 42 615 86 571 92Z" fill={ink} />
        <path d="M518 284L477 336 441 310 488 257Z" fill={pop} />
        <path d="M450 312l-13 18 24-10Z" fill={paper} />
      </g>
      <path d="M575 63l29-5M577 76l29-5M486 277l13 11M478 288l13 11"
        stroke={paper} strokeWidth="5" fill="none" />
      <circle cx="595" cy="116" r="9" fill={ink} />

      {/* One sweeps under the disc, another cues the next beat. */}
      <path d="M115 183C36 307 67 535 212 583C326 620 374 493 297 466
        C258 452 221 498 252 520Q251 489 278 495C314 504 279 568 222 532
        C121 470 173 324 213 233Z" />
      <path d="M113 284Q64 467 215 560Q291 597 314 532" fill="none"
        strokeWidth="15" stroke={paper} strokeLinecap="round" strokeDasharray="1 26" />
      <path d="M221 171C296 281 344 138 422 165C489 188 432 283 395 230
        Q425 243 427 218C429 195 392 212 376 239
        C336 307 267 300 202 250Z" />
      <path d="M240 245C344 345 160 458 176 360L182 258Z" fill={ink} />
      <path d="M149 224C194 253 96 365 189 413C256 448 320 377 276 332
        Q254 310 230 331C267 329 254 378 227 366C194 351 299 283 250 220Z" />
      <g stroke={paper} fill="none" strokeLinecap="round">
        <path d="M309 254Q338 254 374 205" strokeDasharray="1 19" strokeWidth="10" />
        <path d="M180 295Q135 421 252 396" strokeDasharray="1 23" strokeWidth="14" />
      </g>

      {/* A listening pose, head tipped toward the needle */}
      <g transform="translate(188 168) rotate(16)">
        <path d="M-107 43C-154-135 76-182 111-28
          Q132 44 84 89Q17 141-85 104Z" />
        <path d="M-128 8C-160-179 109-211 127-15" fill="none"
          stroke={ink} strokeWidth="29" />
        <path d="M-118-65C-92-154 44-156 95-84" fill="none"
          stroke={paper} strokeWidth="5" />
        <path d="M-73-48Q-50-94 4-91Q-28-81-49-46Z" fill={paper} />
        <circle cx="-71" cy="-24" r="8" fill={paper} />
        {[-1, 1].map(side => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M96-36Q135-47 146-24V43Q133 64 96 55Z" fill={ink} />
            <path d="M113-34H131V52H113Z" fill={accent} />
            <path d="M100-27V44" stroke={paper} strokeWidth="5" />
          </g>
        ))}
        <g fill={paper} stroke={ink} strokeWidth="6">
          <ellipse cx="-21" cy="29" rx="38" ry="44" />
          <ellipse cx="54" cy="29" rx="35" ry="44" />
        </g>
        <g fill={ink}>
          <ellipse cx="-9" cy="42" rx="21" ry="27" />
          <ellipse cx="64" cy="41" rx="18" ry="26" />
          <path d="M-62-4Q-49-37-15-26ZM41-27Q74-40 85-9Z" />
          <path d="M-3 85Q16 94 32 80Q17 112-3 85Z" />
        </g>
        <circle cx="-3" cy="32" r="6" fill={paper} />
        <circle cx="69" cy="31" r="6" fill={paper} />
      </g>
    </g>
  )
}
