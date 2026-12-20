export function Harbor() {
  return (
    <svg viewBox="0 0 680 258" fill="none" focusable="false">
      <defs>
        <pattern id="etch" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M-1 1L1-1M0 6L6 0M5 7L7 5" stroke="var(--sea)" strokeWidth="2" />
        </pattern>
        <path id="glint" d="M0-12L2-2L10 0L2 2L0 12L-2 2L-10 0L-2-2Z" />
        <g id="cone" stroke="var(--sea)" strokeWidth="3">
          <circle r="35" fill="var(--foam)" />
          <circle r="29" fill="var(--coral)" />
          <circle r="26" fill="url(#etch)" />
          <circle r="19" fill="var(--sea)" stroke="var(--coral)" strokeWidth="2" />
          <circle r="11" fill="var(--sun)" />
          <path d="M-21-9Q-14-24 0-22" stroke="var(--foam)" strokeWidth="2" />
        </g>
        <g id="breaker" fill="var(--foam)">
          <path d="M0 38C75 32 79-19 139 8Q113 5 124 22C140 38 187 35 205 28Q149 52 89 27L78 25L97 36Q59 28 0 38" />
          <path d="M56 19Q88-10 114-4Q86-2 56 19M32 22L57 13L46 20M136 17L158 21L142 22" />
          <path d="M9 38C75 41 78 7 117 9Q93 13 117 25Q96 17 89 21Q105 25 121 34Q82 17 9 38" fill="var(--sea)" />
        </g>
      </defs>
      <g fill="var(--foam)">
        <use href="#glint" x="85" y="106" />
        <use href="#glint" x="190" y="39" />
        <use href="#glint" x="555" y="19" />
        <use href="#glint" x="640" y="109" />
        <path d="M31 143L169 138L96 144M122 95L187 92L166 96M509 109L581 106L541 110M41 158H172L112 161" />
      </g>
      <circle cx="359" cy="127" r="118" fill="var(--sun)" />
      <g stroke="var(--sea)" opacity=".7">
        {[114, 110, 108, 104, 89, 84, 80, 78, 71, 66, 63, 61, 43, 40].map(r =>
          <circle key={r} cx="359" cy="127" r={r} />
        )}
      </g>
      <path d="M124 47Q145 46 156 56Q162 39 186 32Q163 45 159 67Q145 52 124 47M97 71Q108 71 116 76Q121 63 136 62Q122 67 117 83Z" fill="var(--foam)" />
      <path d="M394 65Q417 61 434 72Q441 54 463 51Q443 61 436 82Q420 68 394 65" fill="var(--sea)" />
      <path d="M583 68L483 16L462 44L583 73Z" fill="var(--sun)" />
      <path d="M580 70L481 25L462 43Z" fill="url(#etch)" />
      <g transform="translate(590 69)">
        <path d="M-11 0H11L23 103H-23Z" fill="var(--foam)" />
        <path d="M-13 18L12 12L15 34L-16 42ZM-18 65L17 56L20 79L-21 88Z" fill="var(--coral)" />
        <path d="M4 0H11L23 103H4Z" fill="url(#etch)" />
        <path d="M-17 9H17M0-28V-10" stroke="var(--foam)" strokeWidth="4" />
        <path d="M-15-9L0-21L15-9Z" fill="var(--coral)" />
        <path d="M-8-6H8V5H-8Z" fill="var(--sun)" />
      </g>
      <path d="M482 170L532 145L550 151L560 143L596 140L623 157L640 154L680 178H461" fill="var(--foam)" />
      <path d="M485 170L530 149L538 156L558 146L596 140L623 157L640 154L680 178H461" fill="url(#etch)" />
      <g transform="rotate(-7 340 164)">
        <path d="M221 135L312 38L434 139M312 38V131" stroke="var(--sea)" strokeWidth="3" />
        <path d="M310 38Q269 19 231 42L258 43L244 56Q277 41 310 56Z" fill="var(--coral)" />
        <path d="M244 55Q277 38 310 54" stroke="var(--sea)" strokeWidth="2" />
        <path d="M208 93H250V137H208Z" fill="var(--foam)" />
        <path d="M204 89H259V96H204ZM217 101H247V114H217ZM223 101V114" fill="var(--coral)" />
        <path d="M249 146V68H405V147" fill="var(--sea)" stroke="var(--foam)" strokeWidth="3" />
        <use href="#cone" x="289" y="108" />
        <use href="#cone" x="365" y="108" />
        <path d="M189 131H401L503 106L463 181H220Z" fill="var(--coral)" stroke="var(--sea)" strokeWidth="6" />
        <path d="M204 146H404L485 121L458 169H218Z" fill="url(#etch)" />
        <path d="M207 149L403 146L485 121L473 144L408 162H214Z" fill="var(--sea)" />
        <path d="M203 139H401L485 117" stroke="var(--foam)" strokeWidth="3" />
        {[246, 270, 294, 318, 342, 366, 390].map(x =>
          <circle key={x} cx={x} cy="154" r="4" fill="var(--sun)" />
        )}
      </g>
      <path d="M0 180Q76 154 168 183T349 179T498 173T680 181V258H0Z" fill="var(--sea)" />
      <path d="M17 188Q154 167 215 204L142 189M288 195Q429 158 550 193L428 177M280 242L410 234L341 242" fill="var(--coral)" />
      <use href="#breaker" transform="translate(53 152) scale(1.16)" />
      <use href="#breaker" transform="translate(366 137) scale(1.32)" />
      <use href="#breaker" transform="translate(288 181) scale(-1.26 1)" />
      <use href="#breaker" transform="translate(660 169) scale(-.87 .9)" />
      <path d="M171 229Q297 189 387 214T571 205Q493 255 376 223Q311 203 171 229" fill="var(--coral)" />
      <path d="M217 231Q315 207 375 229Q298 219 217 231M408 241Q515 237 541 223Q503 244 408 241" fill="var(--sun)" />
      <path d="M315 197Q387 178 465 208Q388 192 315 197M23 215Q69 199 97 205L43 216M560 214L660 202L614 212" fill="var(--foam)" />
      <use href="#glint" x="314" y="219" fill="var(--sun)" />
      <use href="#glint" x="522" y="186" fill="var(--sun)" />
    </svg>
  )
}
