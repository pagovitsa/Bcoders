import { useId } from 'react'

export default function Art({ id }: { id: number }) {
  const night = id === 3, sky = useId(), sea = useId()
  const [upper,haze,deep,light] = [
    ['#56b2c8','#fbe5bd','#064466','#31adba'], ['#4c96bc','#ffdfb8','#073055','#29b4bd'],
    ['#947daf','#ffbd82','#302f60','#547892'], ['#081539','#28629a','#06152e','#174473']
  ][id]
  const [x,y,r] = [[79,67,30],[266,58,25],[217,80,40],[88,57,23]][id]
  const sun = night ? '#fff5ce' : '#ffe992', ink = '#102840', foam = '#faffeb'
  return (
    <svg aria-hidden="true" width="100%" style={{ display: 'block' }} viewBox="0 0 320 180" strokeLinejoin="round">
      <defs>
        <linearGradient id={sky} x2="0" y2="1"><stop stopColor={upper}/><stop offset="1" stopColor={haze}/></linearGradient>
        <linearGradient id={sea} x2="0" y2="1"><stop stopColor={light}/><stop offset="1" stopColor={deep}/></linearGradient>
      </defs>
      <path fill={`url(#${sky})`} d="M0 0h320v113H0z"/>
      <circle cx={x} cy={y} r={r*1.6} fill={sun} opacity=".10"/>
      <circle cx={x} cy={y} r={r*1.25} fill={sun} opacity=".17"/>
      <circle cx={x} cy={y} r={r} fill={sun}/>
      <path fill={foam} opacity={night ? .09 : .38} d="M0 71l23-2 14-7 11 4 7-1 33 8H0zm320-31-26-3-7-6-10 2-17-2-9 5-51 4zM102 95l38-5 16-9 12 4 6-1 26 9z"/>
      {night ? Array.from({length:44}, (_,i) =>
        <path key={i} fill={foam} transform={`translate(${(i*61)%320} ${(i*i*11+23)%97}) scale(${i%7===0 ? 1 : .35})`} d="M0-5L1-1L4 0L1 1L0 5L-1 1L-4 0L-1-1Z"/>) :
        <path fill={ink} d="M112 43q7-1 10 4 1-6 10-8-7 4-9 11zm20 10q5-2 9 2 3-5 8-4l-8 7zm10-24q5 0 8 3 2-5 8-5l-8 8z"/>}
      <path fill={deep} opacity=".55" d="M0 87l22 4 19 9 9-2 16 6 14 1 21 9H0zm320 6-22-8-23 11-11 1-23 12-24 5h103z"/>
      <path fill={`url(#${sea})`} d="M0 112h320v68H0z"/>
      {Array.from({length:38}, (_,i) =>
        <path key={i} opacity=".32" fill={i%3 ? haze : deep} d={`M${(i*73)%340-20} ${114+i*23%66}l${7+i*19%45} -1 -9 2z`}/>)}
      {Array.from({length:15}, (_,i) =>
        <path key={i} opacity={1-i*.045} fill={sun} d={`M${x-(i*17)%28-5} ${113+i*4}l${12+(i*29)%40} -1 -8 2z`}/>)}

      {(id===0 || night) && <g transform={night ? 'translate(266 107) scale(.5)' : 'translate(230 92)'}>
        {night && <path fill={sun} opacity=".26" d="M0-59L-380-108L-380-15z"/>}
        <path fill={night ? ink : '#c35036'} d="M-17 10l8-58H9l8 58z"/>
        <path fill={night ? '#244169' : foam} d="M-13-21H13l2 13h-30zm3-23h20l2 11h-24z"/>
        <path fill={ink} opacity=".38" d="M3-49h6l9 60H2z"/>
        <path fill={ink} d="M-14-52h28l-5 6H-9zM-9-53v-12h-4l12-8v-6h2v6l12 8H9v12zM-3-1v-8a3 3 0 016 0v8zm1-39h4v6h-4z"/>
        <path fill={sun} d="M-7-63h6v9h-6zm8 0h6v9H1z"/>
        <path fill={night ? deep : foam} d="M18 1v-15l7-7 7 7h15V1z"/>
        <path fill={night ? ink : '#ce5035'} d="M16-12l9-10h18l8 10H33l-8-7-6 7z"/>
        <path fill={ink} d="M-110 74l18-14 17-3 15-30 14-4 12-17 20-9 28 4 24-5 21 3 18-13 47 7v112z"/>
        <path fill={night ? deep : '#ba633f'} d="M-94 61l18-7 16-27 14-4 12-17 20-9-16 13-9 21-14 1-5 20-6-6-11 14zm66-29L3 4l29-5-26 13-17 34 3-25z"/>
        <path fill={night ? '#19406a' : '#5a7774'} d="M-86 73l41-24 5-14 15-2-14 28zm102-21L32 14l21-4L75-7l-4 25-33 9z"/>
        <path fill={foam} d="M-122 71l44-9 28 8-25-3zm38 9 46-5 23 7-25-4z"/>
      </g>}

      {id===1 && <g>
        <path fill="#11899d" d="M0 120C62 101 76 41 142 30Q199 19 211 69C181 48 137 98 202 130Q238 152 320 98V180H0Z"/>
        <path fill="#0c517c" d="M0 140Q48 119 86 75Q74 99 59 112Q127 43 159 50Q105 64 77 136Q111 71 178 59Q101 126 237 165L320 139V180H0Z"/>
        <path fill={deep} d="M0 153Q59 138 88 107L61 148Q112 93 137 93Q114 111 111 139Q128 112 149 108Q141 139 210 166L320 147V180H0Z"/>
        <path fill="#80dfd3" d="M0 110Q61 90 91 56Q140 1 196 31Q206 34 219 69Q176 26 128 53Q110 58 86 82L95 67Q50 117 0 126ZM148 72Q127 122 210 146Q109 131 148 72"/>
        <path fill={foam} d="M0 96q28 3 42-11t19-11q2-9 13-11 1-12 15-14 2-13 19-17 8-12 24-9 12-11 28-4 23-8 33 8 23 4 21 21 17 10 5 35-1-16-13-17 8 15-5 24 6-26-26-31 13-4 21-1-26-21-66-14l18-9q-52 11-79 54l5-14Q31 114 0 107z"/>
        <path fill={foam} d="M0 157q42 3 76-25l-13 17 23-6q-31 27-86 20zm160 23q48-15 57-36-5-14 11-14 9-24 23-10 12-13 31-2l38-21v16q-46 6-70 35l8-16q-40 44-98 48"/>
        {Array.from({length:39}, (_,i) => <circle key={i} fill={foam} cx={176+i*17%81} cy={9+i*i*7%95} r={i%5*.53+.48}/>)}
      </g>}

      {id===2 && <g>
        <path fill={ink} d="M0 115V88l36 9 30 18zm94 8 148-5-24 22H116zM150 17h3v111h-3z"/>
        <path fill="#e7643c" d="M94 123l148-5-6 6-134 5zm63-86q41 25 68 74l-68 5zM150 18l-23 4 23 6z"/>
        <path fill={foam} d="M146 28Q131 85 81 115l65-5zm17 20q26 20 48 60l-49 2z"/>
        <path fill="#edb479" d="M146 28q-8 57-36 80l36 2zm19 25 33 54-35 3z"/>
        <path fill="none" stroke={ink} d="M84 115l64-89 84 93m-89-6-43 11m120-12-47 10"/>
        <path fill={haze} d="M29 135l83-3 35 6 63-4 32-10-17 14 35 1-63 2-14 6-57-6z"/>
        <path fill={deep} d="M116 145l98 4-44 4 14 5-25 7 4-10-35-6z"/>
      </g>}
    </svg>
  )
}
