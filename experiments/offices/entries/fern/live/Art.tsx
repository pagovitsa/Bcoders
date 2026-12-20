const ripples = [
  [290, 119], [358, 71], [253, 55], [412, 14], [309, 90], [228, 17], [366, 33],
  [190, 43], [436, 26], [266, 24], [216, 92], [370, 73], [300, 41], [398, 19],
]

export default function Art() {
  return (
    <svg viewBox="0 0 640 256" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sunset" x2="0" y2="1">
          <stop stopColor="#ffba72" />
          <stop offset=".54" stopColor="#ff725e" />
          <stop offset="1" stopColor="#ff419b" />
        </linearGradient>
        <linearGradient id="beam" x2="0" y2="1">
          <stop stopColor="#d5ff58" stopOpacity="0" />
          <stop offset="1" stopColor="#e9ff9d" />
        </linearGradient>
        <clipPath id="bands">
          <path d="M170 0H470V69H170ZM170 72H470V90H170ZM170 94H470V108H170Z
            M170 113H470V124H170ZM170 130H470V138H170ZM170 145H470V150H170Z" />
        </clipPath>
        <path id="flash" d="M0-15Q1-1 11 0Q1 1 0 15Q-1 1-11 0Q-1-1 0-15" />
        <g id="tower" stroke="#bca7ff" strokeWidth="2">
          <path d="M-5 0V69M5 0V69M-5 0L5 12L-5 24L5 36L-5 48L5 60L-5 68" />
          <rect x="-7" y="-2" width="14" height="6" fill="#171129" />
        </g>
      </defs>
      <g fill="#dacaff">
        <use href="#flash" x="143" y="46" />
        <use href="#flash" transform="translate(470 81) scale(.6)" />
        <path d="M56 96h3v3h-3zM214 17h3v3h-3zM103 65h2v2h-2zM410 31h3v3h-3zM602 39h3v3h-3z" />
      </g>
      <circle cx="320" cy="135" r="121" fill="url(#sunset)" clipPath="url(#bands)" />
      <path d="M47 164L134 131L152 134L190 117L253 149L290 164M385 164L438 136L462 131L512 108L635 164"
        fill="#6743af" />
      <path d="M7 164L96 143L127 146L186 136L259 164M414 164L506 128L526 134L588 117L640 164"
        fill="#392369" />
      <path d="M67 158V116H83V158M93 158V135H128V158M137 158V144H151V158M170 158V132H181V158"
        fill="#171129" />
      <g stroke="#c1a8ff" strokeWidth="2">
        <path d="M85 148L98 85L112 148M98 85L159 111H64L98 85ZM145 111V131M69 111V125" />
        <path d="M27 155H221M39 163V147M187 163V147M205 163V147" />
      </g>
      <path d="M488 100L370 1H418ZM488 100L508 1H545ZM566 100L452 1H492ZM566 100L600 1H637Z"
        fill="url(#beam)" />
      <path d="M483 164V105H572V164M464 164V138H479V164M576 164V138H591V164" fill="#171129" />
      <use href="#tower" x="488" y="99" />
      <use href="#tower" x="566" y="99" />
      <path d="M493 103H561M497 113H556M504 157V124H550V157" stroke="#bca7ff" strokeWidth="3" />
      <g fill="#ddff4a">
        <use href="#flash" x="488" y="99" />
        <use href="#flash" x="566" y="99" />
        <path d="M512 150v-7h4v7zm8 0v-15h4v15zm8 0v-10h4v10zm8 0v-5h4v5z" />
      </g>
      <path d="M7 164H640M29 174H148M447 177H611M86 218H173M507 227H557M147 239H185M69 188H108"
        stroke="#9678e3" strokeWidth="2" />
      <path d="M210 172H430M240 179H397M454 188H499M150 177H191" stroke="#ff716c" strokeWidth="3" />
      <path d="M43 204H137L144 196L151 212L160 184L171 224L180 195L188 211L196 204H506L514 193L521 215
        L530 183L540 224L550 196L557 210L564 204H613" stroke="#c9afff" strokeWidth="2" />
      {Array.from({ length: 49 }, (_, i) => {
        const x = 128 + i * 8
        const peak = Math.exp(-(((x - 320) / 86) ** 2))
        const h = 2 + Math.round(peak * (21 + 19 * Math.cos(x * .18)))
        return <path key={x} d={`M${x} ${204 - h}v${2 * h}`} stroke="#ff7868" strokeWidth="5" />
      })}
      {ripples.map(([x, width], i) => (
        <path key={x} d={`M${x} ${184 + i * 5}h${width}`} stroke="#ffb57d" strokeWidth="2" />
      ))}
    </svg>
  )
}
