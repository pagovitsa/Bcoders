const greens = ['#145443', '#338260', '#296844', '#74a748']

function Calathea() {
  const leaves = [[-46,105], [27,112], [54,89], [-15,118], [-70,83], [7,89], [73,76], [-34,73]]
  return leaves.map(([tilt, size], i) => (
    <g key={tilt} transform={`translate(120 122) rotate(${tilt}) scale(${size/100})`}>
      <path d="M0 0Q-5-26 0-58" fill="none" stroke="#425c39" strokeWidth="2" />
      <path fill={greens[i%3]} d="M0-29Q-42-55 0-100Q40-62 0-29" />
      <path fill={i%2 ? '#9ebc63' : '#62a275'} d="M0-32L-1-42Q-12-43-15-56L-1-48V-58Q-16-62-17-74L-1-64V-77L-11-84 0-82 10-89 1-76V-64L15-76Q14-62 1-58V-48L16-58Q13-43 1-42z" />
    </g>
  ))
}

function Palm() {
  return [-57, 48, -13, 16, -80, 72].map((tilt, i) => (
    <g key={tilt} transform={`translate(120 123) rotate(${tilt / 2}) scale(${tilt < 0 ? -1 : 1} ${1 - Math.abs(tilt)/210})`} fill={greens[i%3]}>
      <path d="M0 0Q0-128 74-88Q5-123 3 0" />
      {[[5,53,12],[10,70,21],[17,83,35],[25,91,55],[35,96,77],[47,97,96],[61,94,110]].map(([x,y,a]) =>
        <path key={x} transform={`translate(${x} -${y}) rotate(${a})`} d="M0 0Q-11-2-28 17Q-22-3 0-2Q18-8 22 17Q10 1 0 0" />
      )}
    </g>
  ))
}

function Hearts({ leaves }: { leaves: number[][] }) {
  return leaves.map(([x, y, angle], i) => (
    <g key={x} transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path fill={greens[i%4]} d="M0 1C-14-17-38 7 0 41C33 10 20-16 0 1" />
      <path fill="#dbe889" opacity=".8" d="M0 4L-1 16-10 5Q-11 13-1 19L-1 23-8 20 0 34 1 18Q12 13 12 4L1 15z" />
    </g>
  ))
}

function Pothos() {
  return <>
    <path d="M119 125Q78 29 141 35M121 124Q120 28 186 91M120 105Q101 48 53 89" fill="none" stroke="#548048" strokeWidth="3" />
    <Hearts leaves={[[104,42,96],[128,37,240],[149,58,265],[91,68,72],[160,77,290],[102,71,23],[121,44,-26],[137,84,-20],[82,87,52],[115,78,25]]} />
  </>
}

function Aloe() {
  return [-52, 23, 57, -6, -29, 42, -73, 72, 10, -45].map((tilt, i) => (
    <g key={tilt} transform={`translate(120 123) rotate(${tilt}) scale(1 ${i < 5 ? 1 : .72})`}>
      <path fill={greens[i%3]} d="M0 0Q-19-24-11-55T0-107C15-66 23-16 0 0" />
      <path fill={i%2 ? '#649e6c' : '#8db484'} d="M0 0Q8-35 0-107C15-66 23-16 0 0" />
      <path stroke="#deecb6" strokeWidth="2" strokeLinecap="round" d="M-5-22v1m4-8v2m-5-11v1m6-10v1m-6-10v1m5-13v1m8 28v1" />
    </g>
  ))
}

function Pilea() {
  const leaves = [[79,48,20],[128,29,22],[159,58,24],[60,88,21],[114,69,25],[182,88,17],[91,94,15],[145,96,19]]
  return <>
    {leaves.map(([x,y]) => <path key={x} stroke="#607e3a" strokeWidth="3" fill="none" d={`M119 123Q115 ${y+15} ${x} ${y}`} />)}
    {leaves.map(([x,y,r], i) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${x}) scale(${r/25})`}>
        <ellipse rx="25" ry="23" fill={greens[(i+1)%4]} />
        <path fill="#cfe384" opacity=".6" d="M-4 3L-9-19-2 2 13-17 0 4 22 2 0 6 13 17-3 7-11 19-5 5-23 0z" />
        <circle cx="-3" cy="5" r="3" fill="#ebe38a" />
      </g>
    ))}
  </>
}

function Cactus() {
  return <>
    <path fill="#ff8451" d="M137 31l-9-18 7 2 4-10 3 9 9-5-4 22zM73 76L59 62l11 1 2-7 10 14z" />
    {[[120,128,-8,1],[110,105,-58,.75],[134,103,39,.92],[112,70,-29,.75],[150,70,-10,.85]].map(([x,y,angle,size]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
        <path fill="#276e4f" d="M0 0C-24 0-40-62-4-62S26 0 0 0" />
        <ellipse fill="#78a759" cx="-6" cy="-34" rx="15" ry="26" />
        <path stroke="#ffe8b1" strokeWidth="2" d="M-9-57v6m-10 9 6 4m9-7 4 6m6-11 4-5m-22 25-6-1m16 0 3 5m5-9 7-3m-21 23 3 4m8-6 7-5" />
      </g>
    ))}
  </>
}

const plants = [Calathea, Palm, Pothos, Aloe, Pilea, Cactus]
export default function Art({ id }: { id: number }) {
  const Plant = plants[id]
  return (
    <svg aria-hidden="true" width="100%" style={{ display: 'block' }} viewBox="0 0 240 180">
      <ellipse cx="126" cy="168" rx="53" ry="6" fill="#573624" opacity=".14" />
      <ellipse cx="120" cy="118" rx="40" ry="6" fill="#613727" stroke="#e89861" strokeWidth="4" />
      <Plant />
      <path fill="#d77244" d="M80 118q40 9 80 0v12h-4l-7 36q-27 8-58 0l-7-36h-4z" />
      <path fill="#a54e36" d="M80 130q40 6 80 0h-4l-7 36-21 3q10-11 10-33l-54-3z" />
      <path stroke="#ffca8a" strokeWidth="2.5" fill="none" d="M87 143q33 6 66 0m-65 6q32 6 64 0" />
      {id === 2 && <Hearts leaves={[[81,105,14],[75,125,43],[150,104,-43],[94,105,-22]]} />}
    </svg>
  )
}
