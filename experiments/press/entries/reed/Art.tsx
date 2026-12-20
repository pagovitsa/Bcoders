import { memo } from 'react'
import type { Paint } from './model'

type Scene = { intensity: number; paint: Paint }

function Glint({ x, y, size, fill }: { x: number; y: number; size: number; fill: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size / 100})`}
      fill={fill}
      d="M4 -57 Q7 -11 43 -3 Q7 5 -4 56 Q-5 9 -42 4 Q-5 -5 4 -57Z"
    />
  )
}

function Shoal({ paint: { paper, ink, mid, light, accent }, intensity }: Scene) {
  const swell = (70 + intensity * 6) / 100
  const foam = (60 + intensity * 8) / 100
  return (
    <g>
      <circle cx="358" cy="248" r="231" fill={accent} />
      <Glint x={88} y={109} size={105} fill={ink} />
      <Glint x={134} y={59} size={39} fill={light} />
      <Glint x={439} y={45} size={31} fill={paper} />
      <Glint x={652} y={219} size={89} fill={accent} />
      <path fill={ink} d="M636 58 Q650 15 662 29 Q669 39 636 58 M653 72 Q693 42 696 61 Q696 73 653 72" />
      <g transform={`translate(0 560) scale(1 ${swell}) translate(0 -560)`}>
        <path fill={mid} d="M0 328 Q58 450 203 462 C426 475 509 281 623 299 Q686 310 720 267 V560 H0Z" />
        <path fill={mid} d="M499 362 Q523 259 554 275 Q581 293 499 362 M560 311 Q594 242 609 264 Q619 280 560 311" />
        <path fill={paper} d="M390 463 C514 427 543 295 671 317 Q704 319 720 308 V390 Q580 407 390 463" />
        <path fill={ink} d="M303 482 C527 479 557 314 672 345 Q698 352 720 330 V560 H0 V395 Q130 505 303 482Z" />
        <path fill={light} d="M415 445 Q464 398 488 396 Q510 410 415 445" />
        <circle fill={ink} cx="602" cy="301" r="7" />
      </g>

      <g transform="rotate(-25 375 230)">
        <path fill={ink} stroke={paper} strokeWidth="8" strokeLinejoin="round"
          d="M241 193 Q246 111 168 41 C288 44 322 71 369 105 L367 91 L402 116 L404 106 L445 134Z" />
        <path fill={mid} d="M259 162 Q256 96 205 58 Q276 79 298 155 M309 143 Q291 88 258 72 Q315 95 330 139" />
        <path fill={paper} d="M288 153 Q270 96 235 77 Q280 91 288 153 M343 136 L314 87 L356 134Z" />
        <path fill={ink} stroke={paper} strokeWidth="8" strokeLinejoin="round"
          d="M153 240 C127 206 79 179 69 84 C42 169 66 247 113 265 C88 300 110 359 164 389
             C147 341 170 298 195 278 C275 276 309 344 454 339 Q584 336 665 242 L609 231
             Q648 232 679 217 C493 64 272 91 153 240Z" />
        <path fill={mid}
          d="M123 255 Q67 229 70 132 Q81 211 123 255 M143 272 Q111 307 150 365 Q133 317 164 277
             M168 243 C261 121 462 82 616 190 Q554 158 505 192 Q480 206 464 186
             C366 133 267 212 168 243" />
        <path fill={paper}
          d="M141 253 Q106 229 92 187 Q108 216 141 253 M131 278 Q110 309 131 336 Q100 310 131 278
             M202 217 Q332 98 509 147 Q349 124 202 217 M190 263
             C296 253 347 327 462 321 Q580 314 638 258 Q567 317 473 329 C340 345 272 268 190 263" />
        <path fill={light} d="M481 307 Q571 272 596 243 Q616 254 645 250 Q579 299 481 307" />
        <path fill={paper} d="M490 162 Q429 225 498 303 Q401 244 490 162 M505 171 Q473 215 508 269 Q454 222 505 171" />
        <circle fill={paper} cx="559" cy="208" r="35" />
        <circle fill={light} cx="559" cy="208" r="28" />
        <circle fill={ink} cx="565" cy="205" r="20" />
        <circle fill={paper} cx="572" cy="198" r="6" />
        <path fill={paper} d="M530 167 Q546 150 580 168 Q550 160 530 167 M620 204 q5 -11 14 -3 q-4 9 -14 3" />
        <path fill={accent} d="M514 253 l8 -16 l5 18Z M530 264 l6 -20 l6 14Z M549 263 l4 -13 l8 10Z" />

        <g transform="translate(223 237) rotate(-8)" fill={paper}>
          {[0, 1, 2, 3, 4, 5].map(i => (
            <path key={i} transform={`translate(${i * 34} ${2 * (i - 2) ** 2})`}
              d="M9 -21 Q-17 -9 8 4 Q-3 -8 9 -21 M25 0 Q-3 15 26 27 Q14 14 25 0" />
          ))}
        </g>
        <path fill={light} d="M299 192 Q310 172 333 179 Q317 181 299 192 M361 172 Q385 159 406 172Z" />
        <path fill={ink} stroke={paper} strokeWidth="7" strokeLinejoin="round"
          d="M432 250 C399 246 361 253 313 281 Q318 324 247 361 C347 368 433 319 432 250Z" />
        <path fill={mid} d="M416 261 Q387 333 293 350 Q329 326 331 288 Q363 263 416 261" />
        <path fill={paper} d="M397 269 Q368 311 314 340 Q364 305 397 269 M367 277 L327 318 L343 290Z" />
      </g>

      <g transform={`translate(0 560) scale(1 ${foam}) translate(0 -560)`}>
        <path fill={mid} d="M0 349 C77 482 178 511 290 428 C367 370 440 373 457 427
          C470 481 394 486 399 438 C373 456 405 500 463 488 C547 470 652 363 720 391 V560 H0Z" />
        <path fill={paper} d="M0 371 C60 462 185 523 296 433 Q350 389 403 405
          C333 392 274 499 165 496 Q66 492 0 412Z M414 435 Q436 449 440 426 Q453 463 414 453Z" />
        <path fill={paper} d="M218 510 C286 497 334 423 380 424 Q331 465 402 495 Q355 490 350 462 Q297 509 218 510" />
        <path fill={ink} d="M0 448 C74 554 228 546 340 476 C410 563 551 460 593 423
          C654 368 663 324 720 323 V560 H0Z" />
        <path fill={paper} d="M720 347 C654 359 657 451 504 504 C643 489 670 402 720 392Z" />
        <path fill={mid} d="M720 416 Q664 497 575 516 Q669 512 720 470Z M0 483 Q53 548 183 548 Q62 562 0 520Z" />
        <path fill={light} d="M307 515 Q331 483 369 519 L338 510Z M621 527 Q695 512 713 486 Q691 525 621 527" />
        <circle fill={paper} cx="105" cy="435" r="10" />
        <circle fill={paper} cx="374" cy="457" r="6" />
        <circle fill={mid} cx="320" cy="384" r="9" />
        <path fill={ink} d="M65 394 Q10 340 32 333 Q52 326 65 394 M91 414 Q61 347 83 359 Q98 361 91 414" />
        <Glint x={495} y={456} size={68} fill={light} />
      </g>
    </g>
  )
}

function Laurel({ paint: { ink, paper, accent, mid, light } }: { paint: Paint }) {
  return (
    <g>
      <path fill={ink} d="M-5 0 Q28 -111 -18 -250 Q39 -137 5 0Z" />
      <path fill={mid} d="M-13 -224 Q-61 -254 -36 -320 Q10 -270 -13 -224
        M8 -114 Q-78 -108 -84 -208 Q-5 -188 8 -114 M11 -77 Q34 -156 106 -135 Q91 -73 11 -77
        M9 -40 Q-63 -15 -92 -105 Q-36 -113 9 -40" />
      <path fill={ink} d="M-5 -192 Q4 -274 76 -283 Q76 -219 -5 -192
        M2 -160 Q-74 -179 -95 -265 Q-10 -250 2 -160 M9 -155 Q24 -221 106 -217 Q80 -149 9 -155" />
      <path fill={paper} d="M-18 -241 L-36 -298 L-19 -266Z M-13 -181 L-74 -246 L-31 -211Z
        M9 -213 L63 -265 L40 -236Z M28 -168 L78 -199 L44 -172Z M-11 -131 L-68 -187 L-39 -149Z
        M26 -89 L85 -124 L54 -98Z M-14 -53 L-68 -91 L-33 -72Z" />
      <circle cx="23" cy="-255" r="13" fill={accent} />
      <circle cx="51" cy="-296" r="19" fill={accent} />
      <circle cx="-57" cy="-118" r="17" fill={accent} />
      <path fill={light} d="M38 -295 Q40 -311 56 -308Z M-69 -117 Q-67 -132 -54 -130Z" />
    </g>
  )
}

function Serenade({ paint, intensity }: Scene) {
  const { ink, mid, accent, paper, light } = paint
  const reach = 97 + intensity * 5
  return (
    <g>
      <circle fill={light} cx="366" cy="228" r="203" />
      <g transform={`translate(562 480) scale(1 ${reach / 100}) rotate(6)`}>
        <Laurel paint={paint} />
      </g>
      <g transform={`translate(111 537) scale(-0.88 ${(reach - 21) / 100})`}>
        <Laurel paint={paint} />
      </g>
      <path fill={ink} d="M0 538 C197 409 472 467 720 251 V290 C451 479 185 430 35 560 H0Z" />
      <path fill={mid} d="M0 556 Q103 463 308 451 Q124 472 0 556" />
      <path fill={ink} d="M279 359 L283 435 L243 448 L275 448 L261 464 L294 446 L322 449 L295 431 L310 351Z
        M332 370 L363 425 L341 443 L372 435 L374 456 L386 431 L410 431 L374 414 L361 369Z" />
      <path fill={accent} d="M286 422 L285 373 L301 376Z M366 410 L348 375 L358 375Z" />
      <path fill={ink} stroke={paper} strokeWidth="8" strokeLinejoin="round"
        d="M170 181 C159 98 248 64 310 109 Q342 132 365 184 C420 211 487 306 524 332
          C573 365 663 390 695 462 Q609 470 535 428 Q580 465 610 508 Q489 500 422 372
          C294 452 149 369 169 245 Q180 204 170 181Z" />
      <path fill={mid} d="M483 365 Q581 397 651 442 Q552 423 483 365 M461 385 Q515 453 577 494 Q497 465 461 385" />
      <path fill={paper} d="M293 385 Q183 352 217 220 Q188 271 186 256 C177 317 217 386 293 385
        M219 200 Q293 238 307 161 Q319 246 219 200" />
      <path fill={accent} d="M239 224 C234 266 218 324 295 362 Q340 382 387 354 Q308 258 321 190 Q295 235 239 224" />
      <path fill={paper} d="M244 257 Q252 270 265 258 Q253 284 244 257 M263 284 Q274 294 284 279 Q279 301 263 284
        M249 305 Q270 319 279 302 Q275 327 249 305 M279 325 Q293 341 307 319 Q301 347 279 325" />
      <path fill={ink} d="M234 104 Q255 53 331 49 Q306 67 292 94 Q324 72 360 96 Q318 100 310 122Z" />
      <path fill={paper} d="M252 99 Q268 73 300 65 L269 94Z" />
      <path fill={accent} d="M184 138 L91 81 L170 170Z M176 177 L62 174 L188 205Z" />
      <path fill={ink} d="M181 151 L119 107 L173 166Z M183 182 L107 180 L180 192Z" />
      <circle cx="236" cy="151" r="33" fill={light} />
      <circle cx="232" cy="151" r="21" fill={ink} />
      <circle cx="223" cy="143" r="7" fill={paper} />
      <path fill={mid} d="M288 268 C290 173 398 174 469 241 Q490 259 558 260 Q531 287 505 284
        L555 310 Q524 340 471 312 Q493 335 525 347 Q483 366 425 340 Q448 365 477 374
        C380 390 285 345 288 268Z" />
      <path fill={paper} d="M335 219 C400 191 462 296 520 271 Q475 290 439 261 Q380 215 335 219
        M389 247 Q465 294 521 312 Q460 309 389 247 M365 277 Q437 321 480 341 Q416 326 365 277
        M342 300 Q397 344 443 361 Q369 341 342 300" />
      <path fill={ink} d="M310 269 Q317 211 375 246 Q335 240 310 269 M316 279 Q342 255 364 271 Q339 269 316 279
        M342 289 Q313 282 321 303Z" />
      <path fill={accent} d="M0 474 Q96 441 179 560 H0Z M360 560 Q432 465 514 481 Q514 534 466 560Z" />
      <path fill={ink} d="M0 498 L143 555 L62 531Z M402 554 L489 500 L456 532Z M175 560 Q232 450 344 489 Q307 553 250 560Z
        M532 560 Q627 459 720 495 V560Z" />
      <path fill={paper} d="M215 550 L311 497 L270 528Z M565 558 L699 508 L651 537Z" />
      <Glint x={64} y={123} size={52} fill={ink} />
      <Glint x={161} y={60} size={81} fill={mid} />
      <Glint x={421} y={110} size={96} fill={paper} />
      <Glint x={475} y={154} size={42} fill={ink} />
      <Glint x={685} y={83} size={50} fill={accent} />
      <path fill={light} d="M119 150 Q81 127 80 144 Q77 158 119 150 M93 211 Q138 210 141 236 Q116 241 93 211" />
    </g>
  )
}

function Orbit({ paint: { paper, ink, mid, light, accent }, intensity }: Scene) {
  const outer = `rotate(${6 + intensity * 4})`
  const inner = `rotate(${-35 - intensity * 3})`
  return (
    <g transform="translate(360 280)">
      <path fill={light} d="M-126 -99 L-232 -240 L-83 -160 L-86 -253 L24 -167 L90 -270 L116 -164
        L281 -218 L210 -105 L348 -101 L225 3 L340 58 L182 84 L239 248 L108 176 L35 267
        L21 184 L-112 262 L-109 183 L-311 244 L-238 108 L-348 126 L-236 9 L-338 -75 L-212 -69Z" />
      <ellipse transform={outer} rx="343" ry="127" fill="none" stroke={mid} strokeWidth="12" />
      <ellipse transform={inner} rx="280" ry="156" fill="none" stroke={accent} strokeWidth="8" />
      <g transform="rotate(-23)">
        <ellipse cy="17" rx="271" ry="189" fill={mid} />
        <g transform="scale(1 0.7)">
          <circle r="271" fill={ink} />
          <path fill={mid} d="M-237 -89 Q-207 -182 -131 -215 L-42 -76Z M114 217 Q197 182 240 86 L84 29Z" />
          <path fill={paper} d="M-216 -129 Q-205 -156 -180 -175 L-57 -42Z M160 197 Q192 182 214 142 L67 44Z" />
          <g fill="none" stroke={paper} strokeWidth="3">
            {[119, 130, 153, 170, 179, 209, 219, 242, 255].map(r => (
              <circle key={r} r={r} />
            ))}
          </g>
          <path fill={mid} d="M58 -227 A234 234 0 0 1 232 -23 Q205 -184 58 -227
            M-150 17 A150 150 0 0 0 15 150 Q-122 151 -150 17" />
          <circle r="98" fill={accent} />
          <path fill={light} d="M-78 12 Q-20 61 85 1 Q78 59 20 78 Q-49 90 -78 12" />
          <circle r="26" fill={ink} />
          <circle r="13" fill={paper} />
          <Glint x={-34} y={-47} size={46} fill={paper} />
          <Glint x={-59} y={-29} size={20} fill={paper} />
        </g>
      </g>
      <g transform={inner}>
        <path d="M-280 0 A280 156 0 0 0 280 0" fill="none" stroke={paper} strokeWidth="16" />
        <path d="M-280 0 A280 156 0 0 0 280 0" fill="none" stroke={accent} strokeWidth="8" />
        <circle cx="266" cy="48" r="31" fill={ink} />
        <path fill={light} d="M246 28 Q285 25 284 71 Q313 27 266 17Z" />
        <circle cx="-215" cy="100" r="18" fill={accent} />
      </g>
      <g transform={outer}>
        <path d="M-343 0 A343 127 0 0 0 343 0" fill="none" stroke={paper} strokeWidth="23" />
        <path d="M-343 0 A343 127 0 0 0 343 0" fill="none" stroke={mid} strokeWidth="12" />
        <circle cx="-282" cy="72" r="48" fill={accent} stroke={paper} strokeWidth="5" />
        <path fill={ink} d="M-316 48 Q-301 113 -245 87 Q-260 118 -292 110 Q-332 96 -316 48" />
        <path fill={light} d="M-293 40 Q-266 23 -251 60 Q-272 43 -293 40" />
        <circle cx="263" cy="82" r="17" fill={light} />
      </g>
      <Glint x={-298} y={-184} size={106} fill={ink} />
      <Glint x={308} y={-155} size={63} fill={mid} />
      <Glint x={-210} y={212} size={66} fill={ink} />
      <Glint x={180} y={194} size={82} fill={accent} />
      <Glint x={137} y={229} size={37} fill={ink} />
      <circle cx="298" cy="159" r="8" fill={ink} />
      <circle cx="-254" cy="-212" r="9" fill={accent} />
    </g>
  )
}

export const Art = memo(function Art({ art, intensity, paint }: Scene & { art: number }) {
  const Illustration = [Shoal, Serenade, Orbit][art] ?? Shoal
  return (
    <g>
      <rect width="720" height="560" fill={paint.paper} />
      <Illustration paint={paint} intensity={intensity} />
    </g>
  )
})
