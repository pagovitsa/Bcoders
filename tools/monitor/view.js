import RFB from '/core/rfb.js'

const form = document.querySelector('form')
const status = document.querySelector('[role=status]')
const screen = document.querySelector('#screen')
const input = form.querySelector('input')
const button = form.querySelector('button')
button.disabled = false
form.addEventListener('submit', event => {
  event.preventDefault()
  button.disabled = true
  status.textContent = 'Σύνδεση…'
  let rejected = false
  const rfb = new RFB(screen, 'wss://' + location.host + '/websockify', {
    credentials: {password: input.value}, shared: true,
  })
  input.value = ''
  rfb.viewOnly = true
  rfb.scaleViewport = true
  rfb.resizeSession = false
  rfb.addEventListener('connect', () => { form.hidden = true })
  rfb.addEventListener('securityfailure', () => { rejected = true })
  rfb.addEventListener('disconnect', () => {
    form.hidden = false
    status.textContent = rejected ? 'Η είσοδος απορρίφθηκε.' : 'Η σύνδεση έκλεισε.'
    button.disabled = false
    input.focus()
  })
})
