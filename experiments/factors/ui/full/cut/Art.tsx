import { useId } from 'react'

const skies = [['#69bdd2', '#ffd992'], ['#47bfd9', '#ffedba'], ['#ea7862', '#ffd481'], ['#100f37', '#506cad']]

function Lighthouse() {
  return (
    <g fill="#102c42">
      <path d="M75 132l10-81h24l10 81zM79 51h36v6H79zM86 50V32l11-8 11 8v18zM82 34l15-11 15 11zM96 18h2v10h-2z" />
      <path fill="#fff3cf" d="M76 124l10-67h17l3 67zM89 37h15v11H89z" />
      <path fill="#da4b38" d="M83 76h28l2 15H81zM82 34l15-11 15 11z" />
      <path d="M92 65h4v7h-4zM90 100h5v9h-5zM96 36h2v13h-2zM116 132v-21l14-10 15 10v21z" />
      <path fill="#fff3cf" d="M120 111h19v13h-19z" />
      <path fill="#da4b38" d="M113 112l16-12h11l10 12z" />
    </g>
  )
}

function Sunrise() {
  return <>
    <circle cx="221" cy="85" r="36" fill="#fff9d8" />
    <path d="M0 49l74 1-74 7zm139 11 39-4h54l-17 4zM320 75h-89l30-6h59z" fill="#ffe4ba" />
    <path d="M0 113l35-17 43 14 56-3 32-5 51 9 44-15 30-2 29-19v55H0z" fill="#508897" />
    <path d="M0 112h320v68H0z" fill="#23899b" />
    <path d="M206 112h32l-13 4 21 5-44 1 26 5-36 4 49 1-19 6-33 3 49 4-25 16z" fill="#ffe6ad" />
    <Lighthouse />
    <path d="M0 93l43 8 21 14 38-2 55 12 22 17-44 4-47 34H0z" fill="#46735c" />
    <path d="M0 98l62 32 22-8 45 4 28 11 30 23 43 20H0zM275 173l26-14 19 2v19h-60z" fill="#103348" />
    <path d="M34 180l18-39-5 39zm43-12 17-37 14 4zm39-3 7-25 29 4z" fill="#27616b" />
    <path d="M152 43q12 0 16 6 6-10 18-9-11 3-17 14-7-8-17-11m30-13q7-1 10 3 5-7 12-6-7 3-11 10z" fill="#123548" />
  </>
}

function Breaker() {
  return <>
    <path d="M0 119h215l39-9 13-9 9 3 44-23v99H0z" fill="#338fa1" />
    <path d="M0 131C70 130 62 30 147 27s64 62 60 59C167 42 129 135 320 116v64H0z" fill="#0c647f" />
    <path d="M0 152C128 114 60 30 179 36 84 54 93 164 287 146L147 180H0z" fill="#0b3458" />
    <path d="M0 135C87 123 48 36 156 29 69 55 100 110 0 154zm102 45C160 162 122 95 158 63q-18 83 162 63v54z" fill="#0da8ad" />
    <path d="M0 104C55 95 72 22 142 23s78 62 55 69C221 31 92 3 68 111l-4-10-25 20 4-10L0 134z" fill="#73e0d0" />
    <path d="M0 106Q17 85 36 90q-1-11 19-17 0-19 21-21 1-25 30-22 8-21 34-10 15-15 29 1 29-6 28 15 36 5 16 34 3-19-14-14 8 4 2 22-12-34-33-23 15-24-21-19l7-7Q97 31 68 84l1-9-30 30 3-9z" fill="#fffae5" />
    <path d="M14 163Q106 143 119 74M73 174q41-23 45-59M167 83q3 52 128 46M124 90q-1 55 68 66" fill="none" stroke="#75d9cd" strokeWidth="2" />
    <path d="M0 177q46-40 106-19 47 17 95-5 30-26 46-13 9-27 39-8 5-20 34-14v62H0z" fill="#eaffeb" />
    <path d="M24 180q34-30 92-10 64 18 123-11l-23 17 104-31v35z" fill="#127993" />
    {[[44,73,3],[65,45,2],[97,20,5],[114,9,2],[191,13,4],[217,28,2],[228,55,5],[219,83,3],[200,100,2],[234,117,3],[265,118,5],[300,104,3]].map(([x,y,r]) =>
      <circle key={x} cx={x} cy={y} r={r} fill="#fffde8" />)}
  </>
}

function Sail() {
  return <>
    <circle cx="110" cy="83" r="51" fill="#fff4b7" />
    <path fill="#f29668" d="M0 55h111L0 66zM320 41l-153-4 92-4h61zM43 85h115L0 96z" />
    <path fill="#9d6373" d="M0 61l80 42 36 3 48 7 87-22 69-37v70H0z" />
    <path fill="#283d59" d="M0 81l38 8 22 13 54 14 120-6 53-19 33-4v52H0z" />
    <path fill="#21667b" d="M0 117h320v63H0z" />
    <path fill="#ffc677" d="M82 117h55l-18 6 37 4-69 4 80 4-54 4 32 3-62 5 79 4-65 6 57 8-91 15 28-23-32-3 41-15-50-1 55-12-36-3z" />
    <path fill="#102c42" d="M131 127l134-5-21 16h-88zM193 128l-4-104 3-1 4 105z" />
    <path fill="#fff7d9" d="M188 39q-15 25-52 82l55-5zM196 39q27 29 55 77l-52-5z" />
    <path fill="#fa5930" d="M188 39q-15 25-52 82l45-17zM192 23l-32 6 32 5zM135 130l125-4-6 5-108 4z" />
    <path fill="#11354a" d="M0 155q47 20 102 13t115 0q68 2 103-23v35H0zM145 145l111-5-65 9 41 3-37 12z" />
  </>
}

function Moonlight() {
  return <>
    {Array.from({ length: 48 }, (_, i) => <circle key={i} cx={(i*71)%320} cy={(i*i*23)%100} r={i%5 ? 0.8 : 1.6} fill="#ffebce" />)}
    <path fill="#fff3d4" d="M248 22a33 33 0 1 0 9 57q-59-3-9-57M143 12l2 7 6 2-6 2-2 7-2-7-6-2 6-2z" />
    <path fill="#28396d" d="M0 70l63 28 60-10 55 23 57-4 85-36v50H0z" />
    <path fill="#11234f" d="M0 111h320v69H0z" />
    <path fill="#75baea" d="M211 111h39l-25 5 19 3-44 5 53 5-26 4 20 8-40 3 47 2-56 8 35 6-78 3 41-19-23-5 42-9-28-3z" />
    <path fill="#fff5c9" opacity=".45" d="M83 76l237-47v21L83 79z" />
    <g transform="translate(46 60) scale(.38)"><Lighthouse /></g>
    <path fill="#090f2d" d="M0 70l38 28 45 5 44 14H0zm0 69 61 7 47 24 114 2 55-26 43-18v52H0z" />
  </>
}

const shots = [Sunrise, Breaker, Sail, Moonlight]
export default function Art({ id }: { id: number }) {
  const sky = useId()
  const Shot = shots[id]
  return (
    <svg aria-hidden="true" width="100%" style={{ display: 'block' }} viewBox="0 0 320 180">
      <defs><linearGradient id={sky} x2="0" y2="100%"><stop stopColor={skies[id][0]} /><stop offset="70%" stopColor={skies[id][1]} /></linearGradient></defs>
      <rect width="320" height="180" fill={`url(#${sky})`} />
      <Shot />
      <path stroke="#fff9d9" opacity=".63" d="M20 124h34m10 11h30m-83 9h52m-5 8h29m84-35h14m62 9h47m-37 8h18m2 9h32m-96 7h67m-52 6h13" />
    </svg>
  )
}
