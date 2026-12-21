export default function Art({ id }: { id: number }) {
  return (
    <svg aria-hidden="true" width="100%" style={{ display: 'block' }} viewBox="0 0 600 300" data-ship={id}>
      <circle cx="471" cy="93" r="58" fill="#ffae56" />
      <path fill="#fff5da" d="M398 67h91l-52 4h-55zm78 38h93l-31 4h-77zM40 95h61l19 4H24z" />
      <path fill="#9ad6eb" d="M20 200l40-28 33-7 47-31 42 17 74 40 127-19 64-35 22 2 31-15 80 75z" />
      <path fill="#55aed9" d="M10 204l48-13 22-12 68-14 116 38 134-15 98-30 20 2 19-9 49 53z" />
      <g fill="#102f52">
        <path d="M35 64q14-5 24 2 6-14 23-16-16 7-20 23-12-10-27-9M86 81q8-5 16-2 3-9 13-11-8 6-10 16-10-5-19-3M346 38q9-3 15 1 4-9 16-10-12 6-14 15z" />
        <path stroke="#102f52" strokeWidth="2" fill="none" d="M91 173L188 23l70 144M188 100V22m-19 34h38m-32-14h26m-68 48V69m96 23V62" />
        <path d="M187 25q-23-8-45-1l11 6-10 10q22-8 44 0zM80 119V74h25l9 45z" fill="#fd6030" />
        <path d="M78 80V69h29l3 11zM80 94h29l1 7H80z" />
        <path fill="#fffdf3" d="M72 184v-53h42v-23l-9-24h155l-13 25v75z" />
        <path fill="#b9e6f4" d="M72 184v-53h42v-23l-9-24h34v100zM222 108h25v76h-25z" />
        <path d="M101 80h162v6H101zM111 90h144l-7 15H117zM93 116h165v4H93zM67 142h193v4H67z" />
        <path stroke="#fffcf0" strokeWidth="3" d="M138 89v17m22-17v17m22-17v17m22-17v17m22-17v17" />
        {[98, 120, 142, 164, 186, 208, 230].map(x => <rect key={x} x={x} y="153" width="12" height="11" rx="2" />)}
        <circle cx="141" cy="131" r="12" fill="none" stroke="#fc602d" strokeWidth="6" />
        <path fill="#fffcf0" d="M138 114h6v34h-6zM124 128h34v6h-34z" />
        <path stroke="#102f52" strokeWidth="2.5" fill="none" d="M279 162l29-106 125 29m-112 80L308 56m117 31v44h-6c0 11 15 11 14 2" />
        <path fill="#f35d2c" d="M283 173v-26h9l11-93h10l10 93h10v26zM292 118l137-39 4 12-135 47z" />
        <path d="M281 171v-26h43v26zM423 123h6v8h-6z" />
        <path fill="#ffb450" d="M287 149h21v12h-21zM321 113l99-28-99 33z" />
        <path fill="none" stroke="#102f52" strokeWidth="2.5" d="M62 179v-13h407l78-22v18m-94 15v-11m30-4v12m30-20v17m-124-5v12m-64-12v12M523 154v-28h14" />
        <path d="M41 175h399l123-23-47 84-54 15H103l-38-27z" />
        <path fill="#235589" d="M440 175l123-23-47 84-54 15h-45z" />
        <path fill="#fffdf3" d="M45 183h395l118-22-3 6-117 21H47z" />
        <path fill="#fd6030" d="M69 226h357l104-15-16 29-52 11H103z" />
        <path fill="#fffdf3" d="M497 183a4 4 0 1 0 8 0 4 4 0 1 0-8 0m18-3a4 4 0 1 0 8 0 4 4 0 1 0-8 0" />
        {[95, 119, 143, 167, 191].map(x => <circle key={x} cx={x} cy="204" r="5" fill="#b9e6f4" />)}
      </g>
      <path fill="#5bbde6" d="M5 235q42-18 97 0t90 0 90 0 90 0 90 0 90 0l44 3-67 13-89 1-56 13H180l-98-14z" />
      <path fill="#1579b5" d="M43 248q58-13 110 0t102-1 116 0 103-1q33-11 88-2l-76 9-57 8H140zM131 276h217l-59 8H176z" />
      <path fill="#fffdf3" d="M9 242l37-6 69 7H49zm156 9 89-11 50 4zm182-9 66 8h-42zm100 8 65-19 52 3-54 4z" />
      <path fill="#71cbe6" d="M41 265h104l-32 6H68zm332 4h114l-78 7zm112-12h75l-51 5zm-276 33h92l-44 4z" />
    </svg>
  )
}
