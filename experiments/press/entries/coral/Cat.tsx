import type { ArtProps } from "./design"

const naturals = Array.from({ length: 19 }, (_, i) => i)
const sharps = naturals.filter(i => i % 7 !== 0 && i % 7 !== 3)

function Piano({ p }: Pick<ArtProps, "p">) {
  // The key centres spread from 30 to 36 units as the keyboard comes forward.
  return (
    <g transform="matrix(1 -.27 0 1 0 444)">
      <path d="M0 0H720V165H0Z" />
      <path fill={p.pop} d="M0 9H720V14H0ZM0 153H720V156H0Z" />
      {naturals.map(i => {
        const top = 75 + i * 30
        const front = 18 + i * 36
        return (
          <path key={i} fill={p.paper}
            d={`M${top + 2} 24h26L${front + 33} 144h-31Z`} />
        )
      })}
      {sharps.map(i => {
        const top = 75 + i * 30
        const tip = 39 + i * 34
        return (
          <g key={i}>
            <path d={`M${top - 9} 22h18L${tip + 11} 102h-22Z`} />
            <path fill={p.paper} d={`M${tip - 7} 93h14l-2 3h-12Z`} />
          </g>
        )
      })}
      <path fill={p.accent} d="M12 24h50L12 122ZM658 24h50v98Z" />
      <path d="M21 33h27l-4 7H21ZM672 33h27v7h-23Z" />
    </g>
  )
}

const flare = "M0-51 8-12 30-28 15-5 47 0 12 7 28 29 5 15 0 49-7 11-31 31-14 5-49 0-12-7-27-29-5-15Z"

function Rhythm({ p, intensity }: ArtProps) {
  const beat = intensity - 5
  const size = (100 + 7 * beat) / 100
  return (
    <g>
      <path fill={p.accent} d={flare} transform={`translate(58 60) rotate(${beat * 6 - 13}) scale(${size * .9})`} />
      <path fill={p.pop} d={flare} transform={`translate(552 46) scale(${size * .55})`} />
      <path fill={p.accent} d={flare} transform={`translate(675 209) rotate(12) scale(${size * .6})`} />
      <g transform={`translate(622 109) rotate(${-9 + beat * 3}) scale(${size})`}>
        <path d="M-32-37 47-49 42 21C40 46 2 50-1 35C-4 19 13 12 30 13L33-24-20-17-24 40
                 C-26 67-70 70-69 50C-69 36-55 27-37 30Z" />
        <path fill={p.paper} d="M-23-32 31-40-18-28Z" />
      </g>
      <g fill={p.accent} transform={`translate(600 188) rotate(${beat * -5})`}>
        <path d="M-33 3Q-7-4 18-21Q0 3-28 11Z" />
        {intensity >= 4 && <path d="M-19 17Q7 7 26-11Q13 14-13 25Z" />}
        {intensity >= 7 && <path d="M1 27Q17 18 32 0Q24 24 6 33Z" />}
      </g>
      <path fill={p.pop} transform={`translate(44 385) rotate(-23) scale(${size})`}
        d="M-5-43Q1-25 23-22L20-6Q5-9 4-16L1 22C-1 43-34 40-30 22Q-27 10-10 12Z" />
      <g transform={`translate(604 526) scale(${size})`}>
        <path fill={p.pop} d={flare} transform="rotate(18) scale(1.28)" />
        <path d="M-66-14Q-162 9-313 18Q-166 15-76 1ZM-76 11-242 39-66 20Z" />
        <path fill={p.accent} d="M-55 29-165 56-46 36ZM60-9 86-25 64 1ZM59 12 87 17 58 22Z" />
      </g>
    </g>
  )
}

function Head({ p, intensity }: ArtProps) {
  return (
    <g transform={`rotate(${5 - intensity} 365 250)`}>
      <path d="M199 37Q250 54 308 97Q346 76 400 78L484 15Q504 67 499 118Q532 147 530 181
               L546 171 534 196 553 191Q534 238 463 262Q394 290 317 289Q238 286 188 231
               L207 232 188 209 205 214Q203 178 224 145Q207 106 199 37Z" />
      <path fill={p.pop} d="M218 63Q258 81 283 102L254 101 262 111 240 109 237 128Z
                           M423 82 474 40Q484 68 482 105L467 89 465 99 448 83 447 90Z" />
      <path fill={p.paper} d="M213 54 228 115 214 73ZM486 52Q495 83 489 105Z
                              M301 107 342 133 312 103ZM328 96 355 126 340 93ZM355 91 366 109 365 89Z
                              M224 157Q246 132 279 131Q249 141 234 159ZM418 114Q450 99 480 117Q446 108 418 114Z" />

      <path fill={p.paper} d="M231 170C277 150 328 152 355 205Q279 248 231 170Z
                              M388 197Q398 120 497 129C479 184 436 202 388 197Z" />
      <path d="M301 159Q330 173 314 224Q285 200 301 159ZM437 133Q462 155 445 193Q417 166 437 133Z" />
      <path fill={p.paper} d="M307 177l6 8-4 10-6-10ZM440 150l6 8-4 10-6-10Z" />
      <path fill={p.pop} d="M355 222Q374 212 397 215L380 237Z" />
      <path fill={p.paper} d="M380 231Q396 252 419 221Q410 253 382 242Q361 269 338 243Q362 258 380 231Z" />

      <path d="M239 233 158 203 161 214ZM236 245 130 242 136 252ZM256 256 151 283 162 290Z
               M470 211 547 166 546 176ZM481 218 563 200 557 209ZM457 231 607 241 595 249Z" />
      <path fill={p.paper} d="M218 226 316 239 223 219ZM233 246 312 248 226 240ZM253 262 309 255 242 258Z
                              M434 221 515 188 517 194ZM445 226 521 212 520 218ZM438 234 501 235 491 242Z" />
      <path fill={p.paper} d="M286 268 303 280 279 271ZM303 269 317 280 296 272ZM319 270 332 280 311 271Z" />
    </g>
  )
}

export function Cat({ p, intensity }: ArtProps) {
  return (
    <g fill={p.ink}>
      <circle cx="361" cy="290" r="282" fill={p.pop} />
      <Rhythm p={p} intensity={intensity} />

      {/* Tail curls behind the flying ends of the scarf. */}
      <path d="M240 428C60 451 12 267 97 186C119 165 161 139 142 118Q127 101 101 142
               C82 106 114 66 156 82C210 102 201 169 152 208C80 265 117 365 205 354Z" />
      <path fill={p.paper} d="M101 142Q91 123 101 103Q121 94 132 112Q115 113 101 142Z
                              M157 91Q189 103 179 143Q177 108 157 91ZM147 155 179 169 152 151Z
                              M138 166 163 182 143 161ZM124 179 144 194 132 174Z
                              M77 235Q49 307 110 372Q33 311 77 235Z" />
      <path d="M147 422Q160 276 301 222L414 218Q501 249 514 358L411 426Z" />
      <path fill={p.paper} d="M175 383Q177 350 199 331L189 367ZM201 340 195 370 204 356Z
                              M324 324 341 362 340 331 355 352 364 328 348 337Z" />
      <Piano p={p} />

      {/* The paws reach across the keys. */}
      <path d="M211 343Q178 387 185 441Q182 486 229 487Q284 498 297 458Q306 430 280 412
               L281 375 296 340ZM389 309Q403 347 456 366Q477 411 534 392Q566 384 555 345
               Q547 324 514 313Q488 273 448 260Z" />
      <path fill={p.paper} d="M281 411Q268 361 300 328Q276 377 301 410ZM390 316Q419 345 458 357L448 360Q401 343 390 316Z
                              M204 386 237 406 201 397ZM198 404 222 417 196 412Z
                              M474 294 468 327 482 302ZM488 307 481 327 495 314Z" />
      <path fill={p.paper} d="M197 440Q207 408 233 425Q244 406 262 414Q301 431 280 464Q271 476 254 474
                              Q239 484 223 475Q192 474 197 440Z
                              M456 349Q457 328 487 336Q496 312 528 330Q551 342 544 366Q540 382 523 382
                              Q503 393 491 381Q463 389 456 349Z" />
      <path d="M220 481Q213 455 231 438Q221 466 231 481ZM250 480Q243 457 262 436Q250 459 261 476Z
               M488 387Q474 367 487 349Q481 365 499 386ZM518 388Q506 365 518 347Q513 367 528 383Z" />

      <path fill={p.accent} d="M258 276C168 332 110 275 18 269L51 300 23 330Q138 303 229 306
                               Q169 311 113 346L159 348 156 368Q217 333 263 309Z" />
      <path fill={p.paper} d="M65 276 81 318 91 316 77 278ZM89 281 102 315 107 314 96 282Z
                              M162 322 177 356 185 352 171 319Z" />
      <path fill={p.accent} d="M236 255Q317 294 453 230L469 277Q392 346 247 309Z" />
      <path fill={p.paper} d="M267 292Q353 326 464 258L466 264Q369 334 267 292Z" />
      <path d="M239 295Q289 310 309 314L251 311 266 324 231 309 181 304Z" />
      <path fill={p.accent} d="M219 288 245 266 272 286 253 326 221 315Z" />
      <Head p={p} intensity={intensity} />
    </g>
  )
}
