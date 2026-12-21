import RFB from '/core/rfb.js'

const form = document.querySelector('form')
const status = document.querySelector('[role=status]')
const screen = document.querySelector('#screen')
const stage = document.querySelector('#stage')
const nav = document.querySelector('nav')
const buttons = nav.querySelectorAll('[data-mode]')
const input = form.querySelector('input')
const button = form.querySelector('button')
const modes = {
  desktop: {display:'app', width:1280, height:884, left:0, total:1670},
  mobile: {display:'app', width:390, height:884, left:1280, total:1670},
  system: {display:'system', width:1280, height:760, left:0, total:1280},
}
let mode = location.hash.slice(1)
if (!Object.hasOwn(modes, mode)) mode = innerWidth < 650 ? 'mobile' : 'desktop'
let active, password

function layout() {
  const {width, height, left, total} = modes[mode]
  const scale = Math.min(stage.clientWidth/width, stage.clientHeight/height)
  Object.assign(screen.style, {
    width: total+'px', height: height+'px',
    left: ((stage.clientWidth - width*scale)/2 - left*scale)+'px',
    top: ((stage.clientHeight - height*scale)/2)+'px',
    transform: 'scale('+scale+')',
    clipPath: 'inset(0 '+(total-width-left)+'px 0 '+left+'px)',
  })
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.mode === mode))
}

function exit(message) {
  password = undefined
  const previous = active
  active = undefined
  previous?.disconnect()
  screen.replaceChildren()
  nav.hidden = true
  form.hidden = false
  status.textContent = message
  button.disabled = false
  input.focus()
}

function connect() {
  layout()
  const previous = active
  active = undefined
  previous?.disconnect()
  const surface = document.createElement('div')
  surface.style.cssText = 'height:100%;width:100%'
  screen.replaceChildren(surface)
  let rejected = false
  const url = 'wss://' + location.host + '/websockify?display=' + modes[mode].display
  const rfb = new RFB(surface, url, {credentials: {password}, shared:true})
  active = rfb
  rfb.viewOnly = true
  rfb.qualityLevel = 9
  rfb.scaleViewport = false
  rfb.resizeSession = false
  rfb.addEventListener('connect', () => {
    if (active !== rfb) return
    form.hidden = true
    nav.hidden = false
    layout()
  })
  rfb.addEventListener('securityfailure', () => { rejected = true })
  rfb.addEventListener('disconnect', () => {
    if (active !== rfb) return
    active = undefined
    exit(rejected ? 'Η είσοδος απορρίφθηκε.' : 'Η σύνδεση έκλεισε.')
  })
}

button.disabled = false
form.addEventListener('submit', event => {
  event.preventDefault()
  button.disabled = true
  status.textContent = 'Σύνδεση…'
  password = input.value
  input.value = ''
  connect()
})
for (const b of buttons) b.addEventListener('click', () => {
  const previous = modes[mode].display
  mode = b.dataset.mode
  history.replaceState(null, '', '#'+mode)
  if (previous !== modes[mode].display) connect()
  else layout()
})
document.querySelector('#leave').addEventListener('click', () => exit('Έχεις αποσυνδεθεί.'))
window.addEventListener('resize', layout)
window.addEventListener('pagehide', () => exit('Έχεις αποσυνδεθεί.'))
