'use strict'

const $ = selector => document.querySelector(selector)
const main = $('main')
const thread = $('#thread')
const messages = $('#messages')
const draft = $('#draft')
const questions = document.querySelectorAll('.actions button')
const latest = $('#latest')
const activity = $('#activity')
const when = new Intl.DateTimeFormat('el-GR', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Athens'
})
let token = ''
let sending = false
let uncertain = null
let timer
let reader
let previous = new Map()

function show(element, text) {
  if (element.textContent !== text) element.textContent = text
}

function preview(id) {
  const base = '/office/delivery/' + id + '/'
  const figure = $('#preview').content.firstElementChild.cloneNode(true)
  const link = figure.querySelector('.image')
  const img = link.querySelector('img')
  const fallback = link.querySelector('span')
  const options = figure.querySelectorAll('button')
  figure.querySelector('.download').href = base + 'project.zip'
  function choose(view) {
    for (const option of options) option.setAttribute('aria-pressed', String(option.dataset.view === view))
    img.hidden = false
    fallback.hidden = true
    img.alt = view === 'mobile' ? 'Προεπισκόπηση σε κινητό' : 'Προεπισκόπηση σε υπολογιστή'
    link.href = base + view + '.png'
    img.src = base + view + '.png'
    figure.dataset.view = view
  }
  img.onerror = () => {
    img.hidden = true
    fallback.hidden = false
  }
  for (const option of options) option.onclick = () => choose(option.dataset.view)
  choose(matchMedia('(max-width: 600px)').matches ? 'mobile' : 'desktop')
  return figure
}

function messageNode(message) {
  const item = document.createElement('article')
  item.className = message.role
  const line = document.createElement('div')
  line.className = 'meta'
  line.textContent = message.role === 'owner' ? 'Εσύ' : 'General Manager'
  const date = new Date(message.at)
  if (Number.isFinite(date.getTime())) {
    const time = document.createElement('time')
    time.dateTime = date.toISOString()
    time.textContent = when.format(date)
    line.append(time)
  }
  const text = document.createElement('p')
  text.textContent = message.text
  item.append(line, text)
  if (typeof message.delivery === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(message.delivery)) {
    item.append(preview(message.delivery))
  }
  return item
}

function atEnd() {
  return thread.scrollHeight - thread.scrollTop - thread.clientHeight < 48
}

function bottom() {
  thread.scrollTop = thread.scrollHeight
  latest.hidden = true
}

function render(rows) {
  const follow = previous.size === 0 || atEnd()
  const anchor = [...previous.values()].find(entry => entry.node.getBoundingClientRect().bottom > thread.getBoundingClientRect().top)
  const top = anchor?.node.getBoundingClientRect().top
  const next = new Map()
  let changed = false
  for (const row of rows) {
    const cached = previous.get(row.id)
    const key = JSON.stringify([row.role, row.text, row.at, row.delivery])
    if (cached?.key === key) next.set(row.id, cached)
    else {
      next.set(row.id, {key, node: messageNode(row)})
      changed = true
    }
  }
  for (const [id, entry] of previous) {
    if (next.get(id) !== entry) entry.node.remove()
  }
  let cursor = messages.firstChild
  for (const {node} of next.values()) {
    if (node !== cursor) messages.insertBefore(node, cursor)
    cursor = node.nextSibling
  }
  previous = next
  main.classList.toggle('intro', !next.size)
  if (follow && next.size) bottom()
  else {
    if (anchor?.node.isConnected) thread.scrollTop += anchor.node.getBoundingClientRect().top - top
    if (changed) latest.hidden = atEnd()
  }
}

function controls() {
  for (const button of questions) button.disabled = !token || sending
  $('#send').disabled = !token || sending || !draft.value.trim()
}

function resizeDraft() {
  draft.rows = 1
  const css = getComputedStyle(draft)
  const content = draft.scrollHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)
  draft.rows = Math.max(1, Math.min(8, Math.ceil(content / parseFloat(css.lineHeight))))
  show($('#count'), draft.value.length >= 2700 ? draft.value.length + ' / 3000' : '')
  controls()
}

function connectionError(response) {
  token = ''
  activity.dataset.state = 'waiting'
  const blocked = response?.status === 401 || response?.status === 403
  let delay = 4000
  if (blocked) {
    render([])
    latest.hidden = true
    show(activity, 'Έλεγχος πρόσβασης')
    show($('#notice'), 'Δεν επιβεβαιώθηκε η πρόσβαση. Έλεγξε τη σύνδεση Tailscale. Η εφαρμογή θα προσπαθήσει ξανά.')
  } else if (response?.status === 429) {
    const wait = response.headers.get('Retry-After')
    const ms = /^\d+$/.test(wait) ? Number(wait) * 1000 : Date.parse(wait) - Date.now()
    if (Number.isFinite(ms)) delay = Math.min(2147483647, Math.max(delay, ms))
    show(activity, 'Προσωρινή αναμονή')
    show($('#notice'), 'Πολλά αιτήματα μαζί. Η σύνδεση θα ανανεωθεί αυτόματα.')
  } else {
    show(activity, 'Επανασύνδεση…')
    show($('#notice'), 'Η συνομιλία δεν ενημερώθηκε. Η εφαρμογή θα προσπαθήσει ξανά.')
  }
  controls()
  clearTimeout(timer)
  timer = setTimeout(refresh, delay)
}

const options = {mode: 'same-origin', credentials: 'same-origin', cache: 'no-store', redirect: 'error'}

async function refresh() {
  const request = new AbortController()
  reader = request
  const timeout = setTimeout(() => request.abort(), 12000)
  try {
    const res = await fetch('/office/state', {...options, signal: request.signal})
    if (reader !== request) return
    if (!res.ok) return connectionError(res)
    const state = await res.json()
    if (reader !== request) return
    if (typeof state.csrf !== 'string' || !state.csrf || !Array.isArray(state.messages) ||
        !state.messages.every(m => m && typeof m.id === 'string' && ['owner', 'manager'].includes(m.role) && typeof m.text === 'string')) {
      throw Error('state')
    }
    token = state.csrf
    show($('#notice'), '')
    const status = !state.available ? 'Οι νέες εργασίες μπαίνουν σε αναμονή' :
      state.busy ? 'Εργασία σε εξέλιξη' : 'Διαθέσιμος'
    activity.dataset.state = state.available && !state.busy ? 'online' : 'waiting'
    show(activity, typeof state.activity === 'string' && state.activity.trim() ? state.activity : status)
    render(state.messages)
    if (uncertain && state.messages.some(m => m.id === uncertain.id && m.role === 'owner')) {
      acknowledge(uncertain)
    }
    controls()
    timer = setTimeout(refresh, 4000)
  } catch {
    if (reader === request) connectionError()
  } finally {
    clearTimeout(timeout)
  }
}

function acknowledge(message) {
  if (!message.quick && draft.value.trim() === message.text) draft.value = ''
  uncertain = null
  show($('#feedback'), 'Το μήνυμα παραλήφθηκε.')
  resizeDraft()
}

async function send(text, quick) {
  if (!token || sending || !text || text.length > 3000) return
  const id = uncertain?.text === text ? uncertain.id : crypto.randomUUID()
  const message = {id, text, quick}
  sending = true
  controls()
  clearTimeout(timer)
  reader?.abort()
  reader = null
  show($('#feedback'), 'Αποστολή…')
  try {
    const res = await fetch('/office/message', {
      ...options, method: 'POST', signal: AbortSignal.timeout(20000),
      headers: {'Content-Type': 'application/json', 'X-Bcoders-CSRF': token},
      body: JSON.stringify({id, text})
    })
    if (!res.ok) {
      show($('#feedback'), 'Το μήνυμα δεν στάλθηκε. Προσπάθησε ξανά.')
      return connectionError(res)
    }
    acknowledge(message)
    bottom()
    await refresh()
  } catch {
    uncertain = message
    show($('#feedback'), 'Δεν επιβεβαιώθηκε η αποστολή. Έλεγξε τη συνομιλία πριν ξαναστείλεις το μήνυμα.')
    connectionError()
  } finally {
    sending = false
    controls()
  }
}

thread.onscroll = () => { if (atEnd()) latest.hidden = true }
latest.onclick = () => { bottom(); thread.focus() }
draft.oninput = () => {
  if (!sending && !uncertain) show($('#feedback'), '')
  resizeDraft()
}
draft.onkeydown = event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !matchMedia('(pointer: coarse)').matches) {
    event.preventDefault()
    if (!event.repeat) $('form').requestSubmit()
  }
}
$('form').onsubmit = event => {
  event.preventDefault()
  send(draft.value.trim(), false)
}
for (const button of questions) button.onclick = () => send(button.textContent.trim(), true)
refresh()
