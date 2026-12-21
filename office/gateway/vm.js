import RFB from '/vm/core/rfb.js'

const form = document.querySelector('form')
const status = document.querySelector('[role=status]')
const screen = document.querySelector('#screen')
const input = form.querySelector('input')
const button = form.querySelector('button')
const leave = document.querySelector('#leave')
let active

function exit(text) {
  const previous = active
  active = undefined
  previous?.disconnect()
  screen.replaceChildren()
  input.value = ''
  form.hidden = false
  leave.hidden = true
  button.disabled = false
  status.textContent = text
  input.focus()
}

button.disabled = false
form.addEventListener('submit', event => {
  event.preventDefault()
  if (active || !input.value) return
  button.disabled = true
  status.textContent = 'Σύνδεση στην οθόνη…'
  try {
    const rfb = new RFB(screen, 'wss://' + location.host + '/vm/websockify', {
      credentials: {password: input.value}, shared: true, wsProtocols: ['binary']
    })
    input.value = ''
    active = rfb
    rfb.viewOnly = true
    rfb.scaleViewport = true
    rfb.resizeSession = false
    rfb.qualityLevel = 9
    let rejected = false
    rfb.addEventListener('connect', () => {
      if (active !== rfb) return
      form.hidden = true
      leave.hidden = false
      leave.focus()
    })
    rfb.addEventListener('securityfailure', () => { rejected = true })
    rfb.addEventListener('disconnect', () => {
      if (active === rfb) exit(rejected ? 'Ο κωδικός δεν έγινε δεκτός.' : 'Η σύνδεση έκλεισε.')
    })
  } catch {
    exit('Η προβολή δεν είναι διαθέσιμη. Προσπάθησε ξανά.')
  }
})
leave.addEventListener('click', () => exit('Έχεις αποσυνδεθεί.'))
window.addEventListener('pagehide', () => exit('Έχεις αποσυνδεθεί.'))
