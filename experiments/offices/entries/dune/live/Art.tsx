export function Poster() {
  const ink = "var(--ink)";
  const blue = "var(--accent)";
  const cream = "var(--paper)";
  const sun = "var(--sun)";
  const lime = "var(--lime)";
  return (
    <svg viewBox="0 0 760 300" fill={ink} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="harbour-dots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.3" />
        </pattern>
        <path id="harbour-star" d="M0-23 4-5 18-13 7 0 21 9 4 6 0 23-4 6-20 13-7 0-22-9-4-6Z" />
      </defs>
      <circle cx="404" cy="181" r="169" fill={sun} />
      <circle cx="404" cy="181" r="161" fill="url(#harbour-dots)" opacity=".34" />
      <g fill="none" stroke={ink} transform="translate(404 181) rotate(-35)">
        {[152, 146, 141, 134, 129, 121, 106, 101, 95, 88, 82, 77, 70, 65].map((r, i) => (
          <circle key={r} r={r} strokeWidth={i % 3 === 0 ? 2.8 : 1.4}
            strokeDasharray={r * 2.65 + " " + r * .49} />
        ))}
        <circle r="114" strokeWidth="5" strokeDasharray="290 68" />
      </g>
      <circle cx="404" cy="181" r="54" fill={lime} />
      <circle cx="404" cy="181" r="9" />
      <path d="M383 150a38 38 0 0 1 43 0M390 156a29 29 0 0 1 28 0" fill="none" stroke={ink} strokeWidth="3" />
      <use href="#harbour-star" transform="translate(201 74) scale(1.3)" fill={blue} />
      <use href="#harbour-star" transform="translate(595 38) scale(.8)" fill={sun} />
      <use href="#harbour-star" transform="translate(108 179) scale(.55)" fill={sun} />
      <path d="M48 110Q90 99 118 123Q146 93 183 94Q148 102 119 141Q90 114 48 110Z" />
      <path d="M154 148Q179 144 193 159Q209 144 233 149Q212 151 192 170Q175 151 154 148Z" />
      <path d="M561 224V194H595V204H635V181H688V204H711L736 185L760 198V231Z" />
      <g fill="none" stroke={ink}>
        <path d="M605 219L645 105L686 221M629 156H664M620 182H672" strokeWidth="10" />
        <path d="M477 62L647 35L708 109M624 103L647 35L662 109M641 57L661 87" strokeWidth="4" />
        <path d="M476 60L710 104V119L476 67Z" strokeWidth="4" />
        <path d="M500 68L518 80L535 72L554 86L573 80L592 94L611 87L635 104L654 96L674 111L693 103" strokeWidth="3" />
        <path d="M488 68V143L494 147L488 152L483 147M620 180L666 156M626 156L672 180" strokeWidth="3" />
      </g>
      <path d="M611 92H658V131H617ZM676 100L719 108V131H676Z" />
      <path d="M615 96H630V108H617Z" fill={lime} />
      <path d="M165 218H209V208H220V192H225V208H251V218L305 212L283 237H184Z" />
      <path d="M118 245Q241 209 358 221T546 212T760 218V300H90Z" fill={blue} />
      <path d="M49 264Q137 202 260 245T451 261L431 300H0Z" fill={cream} />
      <path d="M0 300Q122 206 244 249T462 254T760 235V300Z" fill={blue} />
      <path d="M26 300Q130 222 234 260T424 278Q320 299 228 265T26 300Z" fill={cream} />
      <path d="M67 300Q149 239 274 300Q140 255 67 300Z" fill={ink} />
      <path d="M112 300Q154 274 248 300Z" fill="url(#harbour-dots)" />
      <path d="M431 283Q562 195 760 238Q593 209 431 283ZM477 300Q596 224 760 256V300Z" />
      <path d="M497 300Q624 235 760 267Q631 246 497 300ZM598 300Q687 269 760 284V300Z" fill={blue} />
      <path d="M574 251Q669 220 760 246Q671 227 574 251Z" fill={cream} />
      <path d="M287 227L417 223L375 230L510 222L441 236L330 235ZM323 244L457 239L386 248Z" fill={sun} />
      <path d="M341 255L482 245L423 257ZM364 267L416 263L399 268ZM622 274L704 265L669 272Z" fill={lime} />
    </svg>
  );
}
