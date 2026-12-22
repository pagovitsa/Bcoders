'use strict'

const $ = selector => document.querySelector(selector)
const main = $('main')
const thread = $('#thread')
const messages = $('#messages')
const draft = $('#draft')
const questions = document.querySelectorAll('.actions button')
const latest = $('#latest')
const activity = $('#activity')
const design = $('#design')
const note = $('#note')
const brief = $('#project-draft')
const assignment = $('#assignment')
const when = new Intl.DateTimeFormat('el-GR', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Athens'
})
let token = ''
let sending = false
let restoreProjectFocus = false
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
  $('#new-project').disabled = !token || sending
  $('#save-note').disabled = !token || sending || !note.value.trim()
  $('#authorize').disabled = !token || sending || !brief.value.trim() ||
    ($('#scope').value==='fullstack' && !$('#full-version').hidden && !/^[a-f0-9]{64}$/.test($('#full-digest').value))
  $('#back').disabled = sending
  if (restoreProjectFocus && !sending) {
    restoreProjectFocus = false
    if (document.activeElement === document.body) $('#new-project').focus()
  }
}

function workspace(local) {
  design.hidden = !local
  main.hidden = local
  $('#design-tab').setAttribute('aria-pressed',String(local))
  $('#manager-tab').setAttribute('aria-pressed',String(!local))
  document.title=local?'Bcoders · Σχεδιασμός':'General Manager · Bcoders'
  if (!local) {resizeDraft(); bottom()}
}
$('#design-tab').onclick=()=>workspace(true)
$('#manager-tab').onclick=()=>workspace(false)
$('#new-project').onclick=()=>{assignment.showModal();brief.focus()}
$('#back').onclick=()=>assignment.close()
assignment.oncancel=e=>{if(sending)e.preventDefault()}
note.oninput=brief.oninput=controls
$('#save-note').onclick=()=>send(note.value.trim(),false,'design')
$('#authorize').onclick=()=>send(brief.value.trim(),false,'project')
let renderedNotes
function renderNotes(notes) {
  if(renderedNotes===notes[0]?.id&&notes.length)return
  renderedNotes=notes[0]?.id
  $('#notes').replaceChildren()
  for(const entry of notes){
    const card=add($('#notes'),'article','')
    add(card,'time',when.format(new Date(entry.at)))
    add(card,'p',entry.text)
  }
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
  $('#portfolio').replaceChildren()
  archives()
  ticketSignature=''
  $('#metrics').replaceChildren()
  quality()
  evolution()
  for(const id of ['local','pro','owner'])show($('#health-'+id),'Άγνωστο')
  show($('#daily'),'Αναμονή νέων δεδομένων από την HQ.')
  token = ''
  updateOffice(null)
  activity.dataset.state = 'waiting'
  const blocked = response?.status === 401 || response?.status === 403
  let delay = 4000
  if (blocked) {
    assignment.close()
    $('#base-version').replaceChildren()
    baseSignature=''
    renderNotes([])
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
  if(!design.hidden)show($('#note-status'), 'Η αποθήκευση περιμένει σύνδεση με τη VM.')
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
    $('#lab-choice').disabled = $('#lab-choice').hidden = state.fullstackLab !== true
    show($('#notice'), '')
    const status = !state.available ? 'Οι νέες εργασίες μπαίνουν σε αναμονή' :
      state.busy ? 'Εργασία σε εξέλιξη' : 'Διαθέσιμος'
    activity.dataset.state = state.available && !state.busy ? 'online' : 'waiting'
    show(activity, typeof state.activity === 'string' && state.activity.trim() ? state.activity : status)
    render(state.messages)
    renderNotes(state.notes||[])
    updateOffice(state.office)
    dashboard(state.ops,state.office)
    quality(state.assurance, state.insights)
    evolution(state.evolution)
    if (uncertain && (uncertain.channel==='design'?(state.notes||[]):state.messages).some(m=>m.id===uncertain.id)) {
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
  const field=message.channel==='design'?note:message.channel==='project'?brief:draft
  if (!message.quick && field.value.trim() === message.text) field.value = ''
  uncertain = null
  if(message.channel==='design')show($('#note-status'),'Αποθηκεύτηκε τοπικά χωρίς ανάθεση.')
  else {
    if(message.channel==='project'){
      // The modal cannot restore a trigger that is still disabled during the POST.
      restoreProjectFocus = assignment.open
      assignment.close()
      $('#full-action').selectedIndex=0
      $('#full-version').hidden=true
      $('#full-digest').value=''
      $('#base-version').value=''
      $('#platform').value='web'
      $('#scope').value='prototype'
      $('#scope').onchange()
      show($('#project-status'),'')
    }
    show($('#feedback'),message.channel==='project'?'Η εντολή καταγράφηκε.':'Το μήνυμα παραλήφθηκε.')
  }
  resizeDraft()
}

async function send(text, quick, channel='message') {
  if (!token || sending || !text || text.length > 3000) return
  const source=$('#base-version').selectedOptions[0]
  const spec=channel==='project'?{base:source.value||null,digest:source.dataset.digest||null,
    platform:$('#platform').value,scope:$('#scope').value}:undefined
  if(spec?.scope==='fullstack'){
    const [mode,suite]=$('#full-action').value.split(':')
    spec.fullstack={mode,suite,digest:mode==='create'?null:$('#full-digest').value}
  }
  const repeat=uncertain?.text===text&&uncertain.channel===channel&&JSON.stringify(spec)===JSON.stringify(uncertain.spec)
  if(uncertain&&uncertain.channel==='project'&&!repeat){
    show($('#project-status'),'Προηγούμενη εντολή αβέβαιης έκβασης. Έλεγξε πρώτα την κατάστασή της.')
    return
  }
  const id=repeat?uncertain.id:crypto.randomUUID()
  const message = {id, text, quick, channel,spec}
  const feedback=channel==='design'?$('#note-status'):channel==='project'?$('#project-status'):$('#feedback')
  sending = true
  controls()
  clearTimeout(timer)
  reader?.abort()
  reader = null
  show(feedback,channel==='design'?'Αποθήκευση…':'Αποστολή…')
  try {
    const res = await fetch('/office/'+channel, {
      ...options, method: 'POST', signal: AbortSignal.timeout(20000),
      headers: {'Content-Type': 'application/json', 'X-Bcoders-CSRF': token},
      body: JSON.stringify({id, text,options:spec})
    })
    if (!res.ok) {
      if(res.status>=500)uncertain=message
      show(feedback,'Δεν επιβεβαιώθηκε η καταχώριση. Δοκίμασε ξανά.')
      return connectionError(res)
    }
    acknowledge(message)
    bottom()
    await refresh()
  } catch {
    uncertain = message
    show(feedback, 'Δεν επιβεβαιώθηκε η καταχώριση. Έλεγξε την κατάσταση πριν ξαναδοκιμάσεις.')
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

const sheet = $('#office-sheet')
const office = $('#office')
const content = $('#office-content')
const desktop = matchMedia('(min-width: 70rem)')
const views = office.querySelectorAll('[data-page]')
const labels = {paused:'Σε παύση', running:'Σε εξέλιξη', queued:'Στην ουρά', pending:'Επόμενο', done:'Ολοκληρώθηκε', held:'Σε αναμονή'}
let page = 'work'
let snapshot
let signature

function positionOffice() {
  if (desktop.matches) sheet.close()
  ;(desktop.matches ? $('#rail') : sheet).append(office)
}
desktop.onchange = positionOffice
positionOffice()
$('#open-office').onclick = () => sheet.showModal()
$('#close-office').onclick = () => sheet.close()

function add(parent, tag, value, style = '') {
  const node = document.createElement(tag)
  node.className = style
  node.textContent = value
  parent.append(node)
  return node
}

function groupBy(rows, key) {
  const groups = new Map()
  for (const row of rows) {
    const name = row[key] || 'Διοίκηση'
    if (!groups.has(name)) groups.set(name, [])
    groups.get(name).push(row)
  }
  return groups
}

// Frozen R39 counters, generated by experiments/r39/render.py.
const r39Checks = {
  1: [6, 6],
  2: [5, 5],
  3: [6, 5],
  4: [6, 6],
  5: [6, 6],
  6: [6, 6],
  7: [4, 6],
  8: [5, 6],
  9: [5, 6],
  10: [6, 6],
  11: [6, 6],
  12: [6, 6],
  13: [6, 6],
  14: [5, 6],
  15: [6, 6],
  16: [6, 6],
  17: [6, 6],
  18: [6, 6],
  19: [6, 6],
  20: [6, 6],
  21: [6, 6],
  22: [5, 5],
  23: [6, 6],
  24: [6, 5],
  25: [6, 6],
  26: [6, 6],
  27: [6, 6],
  28: [6, 6],
  29: [6, 6],
  30: [6, 6],
  31: [6, 6],
  32: [6, 6],
  33: [6, 6],
  34: [6, 6],
  35: [6, 6],
  36: [6, 6],
  37: [6, 6],
  38: [6, 6],
  39: [6, 6],
  40: [6, 6],
  41: [6, 6],
  42: [6, 6],
  43: [6, 5],
  44: [5, 5],
  45: [6, 6],
  46: [5, 5],
  47: [6, 6],
  48: [5, 6],
  49: [5, 6],
  50: [6, 6],
  51: [6, 6],
}

function chart(catalog) {
  const titles = new Map(catalog.map(role => [role.id, role.name]))
  add(content, 'h4', 'Ιστορικό · ' + catalog.length + ' ρόλοι')
  add(content, 'p', 'Οι παλιές κάρτες παραμένουν για αναφορά. Η ομάδα κάθε νέου έργου επιλέγεται χωριστά.', 'note')
  add(content, 'p', 'R38 · 51/51 σωστές επιλογές με και χωρίς οδηγίες. Δεν αποδείχθηκε βελτίωση. Καμία νέα ενεργοποίηση.', 'note')
  add(content, 'p', 'R39 · 102 σύντομες εργασίες · πρώτη τυφλή κρίση. Τα έξι κριτήρια ανά ρόλο αφορούν δύο δείγματα. Καμία νέα πιστοποίηση.', 'note')
  const gallery = add(content, 'a', 'R42 · Άνοιγμα 45 πρωτοτύπων')
  gallery.href = '/r42/'
  const study = add(content, 'details', '')
  add(study, 'summary', 'R41 · 36 εφαρμογές Next.js · 576/576 λειτουργικοί έλεγχοι')
  add(study, 'p', 'Τρία μικρά έργα, τρεις επαναλήψεις ανά συνθήκη, δύο πλάτη οθόνης. Η κρίση αφορά παρουσίαση και πρόσθετη χρησιμότητα αντίστοιχα.')
  for (const row of ['Α · Βάση · 7/9 και 8/9', 'Β · Εσωτερικές οδηγίες · 8/9 και 5/9', 'Γ · Εξωτερικές μέθοδοι · 8/9 και 0/9', 'Δ · Δυναμική επιλογή · 8/9 και 0/9']) add(study, 'p', row)
  add(study, 'p', 'Η ενεργή πολιτική παραμένει αμετάβλητη.')
  const query=page==='catalog'?normalize($('#role-search').value):''
  const matches=catalog.filter(r=>!query||normalize([r.name,r.candidate,r.office,r.method,...r.skills].join(' ')).includes(query))
  if(query)add(content,'p',matches.length+' αποτελέσματα')
  for (const [name, roles] of groupBy(matches, 'office')) {
    const group = add(content, 'details', '')
    group.open=!!query
    add(group, 'summary', name + ' · ' + roles.length)
    for (const role of roles) {
      const card = add(group, 'details', '')
      add(card, 'summary', role.name)
      const lead = titles.get(role.lead)
      if (lead && role.lead !== role.id) add(card, 'p', 'Αναφέρεται στον ρόλο ' + lead, 'note')
      add(card, 'p', role.mission)
      add(card,'p','Πότε ενεργοποιείται · '+role.activation)
      add(card,'p','Παραλαμβάνει · '+role.input)
      add(card,'p','Μέθοδος · '+role.method)
      add(card,'p','Όριο · '+role.boundary)
      add(card,'p','Ελεγκτής · '+titles.get(role.reviewer))
      add(card,'p','Αναπλήρωση · '+(titles.get(role.fallback)||'Δεν προβλέπεται'))
      add(card,'p','Ενδεικτικά εργαλεία · '+role.tools.join(' · '))
      add(card,'p','Υποψήφιο skill · '+role.candidate)
      if (Number.isInteger(role.id) && role.id >= 1 && role.id <= 51) {
        const sample = [1, 4, 5, 11, 13, 50].includes(role.id) ? 'προσχέδιο skill' : 'σύντομη οδηγία'
        add(card, 'p', 'R38 · ' + sample + ' · ισοπαλία · σε αναμονή', 'note')
      }
      const marks = r39Checks[role.id]
      if (marks) add(card, 'p', 'R39 · χωρίς οδηγίες ' + marks[0] + '/6 · με οδηγίες ' + marks[1] + '/6', 'note')
      add(card,'p','Δοκιμή επάρκειας · '+role.proof)
      if (role.accept) add(card, 'p', 'Κριτήριο · ' + role.accept)
      add(card, 'p', ['Ιστορική έκδοση ' + role.version, role.scope==='consultation'?'Συμβουλευτική μέσω Pro':role.available ? 'Διαθέσιμος' : 'Μη διαθέσιμος',
        role.certified ? 'Πιστοποιημένος' : 'Χωρίς πιστοποίηση'].join(' · '), 'note')
      if (role.skills?.length) add(card, 'p', role.skills.join(' · '), 'note')
    }
  }
}

function specialties(data) {
  const project = data.project
  const selected = project?.matchesProfile ? project.steps : []
  add(content, 'h3', data.specialties.length + ' ειδικότητες · Έκδοση ' + data.profileVersion)
  if (selected.length) add(content, 'p', 'Επιλογή για το έργο «' + project.title + '»', 'note')
  else add(content, 'p', 'Διαθεσιμότητα για νέα έργα', 'note')
  const list = add(content, 'ul', '', 'specialties')
  for (const role of data.specialties) {
    const steps = selected.filter(s => s.id === role.id)
    const executions = steps.reduce((n, s) => n + s.executions, 0)
    const row = add(list, 'li', '')
    add(row, 'strong', role.name + ' · #' + role.id)
    const facts = [role.available ? 'Διαθέσιμη' : 'Ανενεργή']
    if (!role.inRoute) facts.push('Εκτός διαδικασίας Α/Ζ')
    if (selected.length) facts.push(steps.length ? 'Επιλέχθηκε' : 'Δεν επιλέχθηκε')
    if (steps.length) facts.push(executions ? 'Εκτελέσεις ' + executions : 'Χωρίς επιβεβαιωμένη εκτέλεση')
    add(row, 'p', facts.join(' · '), steps.length ? 'note kind' : 'note')
  }
}

function projectView(p) {
  const steps = p.steps
  const kind = step => step.kind === 'Pro' ? (p.simulated ? 'Προσομοίωση' : 'Pro') : 'Τοπικά'
  const current = steps.filter(s => s.state === 'running')
  add(content, 'h3', (p.state === 'done' ? 'Ιστορικό · ' : '') + p.title)
  add(content, 'p', [labels[p.state], p.stage, 'Σχήμα ' + p.mode,
    p.profileVersion ? 'Ομάδα v' + p.profileVersion : 'Χωρίς έκδοση ομάδας'].join(' · '), 'note')
  if(p.targets)add(content,'p',p.targets)
  if(p.selection?.reason)add(content,'p',p.selection.reason,'focus')
  if (p.hold) add(content, 'p', p.hold, 'focus hold')
  if (current.length) add(content, 'p', 'Τώρα · ' + current.map(s => s.role + ' — ' + s.label + ' (' + kind(s) + ')').join('\n'), 'focus')
  if (p.pending.length) add(content, 'p', 'Εκκρεμούν εγκρίσεις\n' + p.pending.join('\n'), 'focus hold')
  const facts = [(p.simulated ? 'Συνθετικές συνεδρίες ' : 'Συνεδρίες Pro ') + p.calls, 'Τοπικές δοκιμές ' + p.localChecks]
  if (p.qa != null) facts.push('Έλεγχοι QA ' + p.qa)
  if (p.review != null) facts.push('Έλεγχοι ακεραιότητας ' + p.review)
  add(content, 'p', facts.join(' · '), 'note')
  if (page === 'team') {
    add(content, 'h4', 'Επιλογή του General Manager')
    add(content, 'p', p.reason)
    for (const [name, members] of groupBy(steps, 'group')) {
      add(content, 'h4', name)
      for (const [role, work] of groupBy(members, 'role')) {
        add(content, 'strong', role)
        for (const step of work) add(content, 'p', [step.label, kind(step), labels[step.state], 'Εκτελέσεις ' + step.executions].join(' · '), 'note')
      }
    }
    return
  }
  if (p.decision) {
    add(content, 'h4', 'Απόφαση του GM')
    add(content, 'p', p.decision)
  }
  const details = add(content, 'details', '')
  add(details, 'summary', 'Αίτημα και επιλογή ομάδας')
  add(details, 'p', p.brief)
  add(details, 'p', p.reason, 'note')
  add(content, 'h4', 'Χρονολόγιο')
  for (const step of steps) {
    const row = add(content, 'div', '', 'step ' + (Object.hasOwn(labels, step.state) ? step.state : ''))
    add(row, 'strong', step.label)
    add(row, 'p', [step.role, kind(step), labels[step.state]].join(' · '), 'note kind')
    if (step.summary) add(row, 'p', step.summary)
    const times = [step.started, step.ended].filter(t => t && Number.isFinite(Date.parse(t))).map(t => when.format(new Date(t)))
    if (step.attempts) times.push('Προσπάθειες ' + step.attempts)
    if (times.length) add(row, 'p', times.join(' · '), 'note')
  }
}

function updateOffice(data, switched = false) {
  $('#role-search').hidden=page!=='catalog'
  const key = JSON.stringify([page, data,$('#role-search').value])
  if (key === signature) return
  signature = key
  snapshot = data
  const scroll = switched ? 0 : content.scrollTop
  const same = !switched && content.dataset.project === (data?.project?.id || '')
  const open = same ? [...content.querySelectorAll('details')].map(d => d.open) : []
  const focus = [...content.querySelectorAll('summary')].indexOf(document.activeElement)
  content.dataset.project = data?.project?.id || ''
  content.replaceChildren()
  show($('#office-status'), data ? [data.paused ? 'Γενική παύση' : data.aiPaused?'Παύση AI · Ουρά':'Εργασίες στην ουρά', data.queue].join(' · ') : 'Δεν υπάρχουν διαθέσιμα στοιχεία')
  if (!data) return
  if (page === 'catalog') chart(data.catalog)
  else {
    for (const [label, job] of [['Εκτελείται', data.current], ['Επόμενο', data.next]]) {
      if (!job) continue
      const line = add(content, 'div', '', 'work-summary')
      add(line, 'strong', label + ' ' + job.title + ' · ' + job.stage)
      add(line, 'p', job.team.map(r => r.name + ' (#' + r.id + ')').join(' · '), 'note')
    }
    if (!data.project) add(content, 'p', 'Δεν υπάρχει ενεργό έργο.', 'note')
    if (page === 'team' || !data.project) specialties(data)
    if (data.project) projectView(data.project)
    else if (page === 'work') chart(data.catalog)
  }
  content.querySelectorAll('details').forEach((d,i) => { d.open = open[i]??d.open })
  if (same && focus >= 0) content.querySelectorAll('summary')[focus]?.focus({preventScroll:true})
  content.scrollTop = same ? scroll : 0
}
for (const view of views) view.onclick = () => {
  page = view.dataset.page
  for (const option of views) option.setAttribute('aria-pressed', String(option === view))
  updateOffice(snapshot, true)
}
let ticketSignature='',baseSignature='',edition=''
const normalize=s=>s.toLocaleLowerCase('el').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ς/g,'σ')
$('#role-search').oninput=()=>updateOffice(snapshot,true)
$('#full-digest').oninput=controls
$('#full-action').onchange=()=>{
 $('#full-version').hidden=$('#full-action').value.startsWith('create:')
 $('#full-digest').value=''
 controls()
}
$('#scope').onchange=()=>{
 const full=$('#scope').value==='fullstack'
 $('#full-request').hidden=!full
 $('#base-version').disabled=full
 $('#platform').disabled=full
 if(full){
  $('#base-version').value=''
  $('#platform').value='web'
 }
 controls()
 const prototype=$('#scope').value==='prototype'
 show($('#scope-info'),prototype?'Η προσομοίωση δεν πιστοποιεί φυσική συσκευή.':'Το αίτημα θα καταγραφεί σε αναμονή ειδικού ελέγχου χωρίς κλήση Pro.')
 show($('#authorize'),prototype?'Ανάθεση στον Manager':'Καταγραφή σε αναμονή')
}
const actions={pause:'Παύση',resume:'Συνέχεια',cancel:'Ακύρωση',urgent:'Επείγον',normal:'Κανονική σειρά'}
async function changeTicket(j,action){
 if(!token||sending||!confirm(actions[action]+' για το έργο '+(j.title||j.id.slice(0,8))+' έκδοση '+j.version+';'))return
 sending=true
 controls()
 reader?.abort()
 reader=null
 clearTimeout(timer)
 try{
  const res=await fetch('/office/control',{...options,method:'POST',signal:AbortSignal.timeout(12000),
   headers:{'Content-Type':'application/json','X-Bcoders-CSRF':token},
   body:JSON.stringify({id:j.id,version:j.version,action})})
  show($('#op-status'),res.ok?'Καταγράφηκε η εντολή «'+actions[action]+'».':res.status===409?'Το έργο άλλαξε. Έλεγξε τη νέα κατάσταση.':'Η εντολή δεν επιβεβαιώθηκε.')
 }catch{show($('#op-status'),'Αβέβαιη έκβαση. Έλεγξε την ανανεωμένη κατάσταση.')}
 finally{sending=false;controls();await refresh()}
}
function tickets(ops){
 const key=JSON.stringify(ops.projects)
 if(key===ticketSignature)return
 ticketSignature=key
 const place=$('#portfolio')
 place.replaceChildren()
 const active=ops.projects.filter(p=>!p.cancelled&&p.state!=='done')
 if(active.length)add(place,'h2','Έργα της HQ')
 for(const job of active){
  const card=add(place,'article','','ticket')
  add(card,'h3',job.title||'Αίτημα '+job.id.slice(0,8))
  add(card,'p',[job.platform,job.paused?'Παύση':labels[job.state],'Έκδοση '+job.version,job.priority?'Επείγον':'Κανονική σειρά'].join(' · '))
  if(job.reason)add(card,'p',job.reason)
  const choices=['cancel']
  if(job.state!=='held')choices.unshift(job.paused?'resume':'pause')
  if(job.state==='queued'&&!job.paused)choices.unshift(job.priority?'normal':'urgent')
  for(const action of choices){
   const b=add(card,'button',actions[action])
   b.dataset.action=action
   b.onclick=()=>changeTicket(job,action)
  }
 }
}
const number = new Intl.NumberFormat('el-GR').format
const innovation = row => row.opportunities ? number(row.innovation) + ' / ' + number(row.opportunities) : 'Χωρίς δείγμα'

function reportTotals(totals, rows) {
  for (const [name, value] of rows) {
    const cell = add(totals, 'div', '')
    add(cell, 'dt', name)
    add(cell, 'dd', value)
  }
}

function qualityRows(selector, rows, empty) {
  const list = $(selector + ' ul')
  list.replaceChildren()
  if (!rows.length && empty) add(add(list, 'li', ''), 'span', empty)
  for (const [title, subtitle, ...counts] of rows) {
    const item = add(list, 'li', '')
    const label = add(item, 'div', '')
    add(label, 'b', title)
    if (subtitle) add(label, 'span', subtitle)
    for (const [name, value] of counts) add(add(item, 'div', name), 'b', value)
  }
}

let qualitySignature
function quality(check, stats) {
  const key = JSON.stringify([check, stats])
  if (key === qualitySignature) return
  qualitySignature = key
  const status = $('#quality-status')
  status.dataset.alert = String(!check?.passed)
  show(status, check ? 'Κανόνας επιλογής · ' + check.version + ' · ' +
    (check.passed ? 'Επιτυχής έλεγχος' : 'Ο έλεγχος δεν πέρασε') : 'Ο έλεγχος επιλογής δεν είναι διαθέσιμος.')
  $('#quality-check').hidden = !check
  show($('#quality-result'), check ? 'Γνωστά σφάλματα που εντοπίστηκαν ' + check.killed + ' / ' + check.total +
    ' · Ισοδύναμες αλλαγές που πέρασαν ' + check.controls : '')
  show($('#quality-history'), check ? 'Πιστοποιημένες παραδόσεις ' + check.current +
    ' · Για επανέλεγχο ' + check.stale + ' · Αρχείο ' + check.legacy : '')
  show($('#quality-fingerprint'), check?.fingerprint || 'Μη διαθέσιμο')

  $('#quality-period').hidden = !stats
  const totals = $('#quality-totals')
  totals.replaceChildren()
  $('#quality-empty').hidden = !!stats?.projects
  $('#quality-data').hidden = !stats?.projects
  show($('#quality-window'), stats ? 'Τρέχουσα έκδοση · Έργα που καταχωρίστηκαν τις τελευταίες ' + stats.days + ' ημέρες' : '')
  if (!stats?.projects) {
    for (const list of document.querySelectorAll('#quality ul')) list.replaceChildren()
    return
  }
  reportTotals(totals, [
    ['Έργα', number(stats.projects)], ['Παραδόσεις', number(stats.delivered)],
    ['Διορθώσεις', number(stats.repairs)], ['Καινοτομία Ζ', innovation(stats)]
  ])
  qualityRows('#quality-modes', stats.modes.map(row => [
    row.mode === 'A' ? 'Α · Προϊόν και παραγωγή' : row.mode === 'Z' ? 'Ζ · Σύνθεση και κριτική' : row.mode,
    'Έργα ' + number(row.projects), ['Παραδόσεις', number(row.delivered)],
    ['Καινοτομία', row.mode === 'Z' ? innovation(row) : 'Δεν μετράται']
  ]), 'Δεν έχει επιλεγεί δομή.')
  qualityRows('#quality-roles', stats.roles.map(row => [
    row.role, row.skill, ['Αποδοχές', number(row.accepted) + ' / ' + number(row.attempts)]
  ]), 'Δεν έχουν καταγραφεί προσπάθειες.')
}

const candidateStatus = new Map([
  ['shadow', 'Μόνο αξιολόγηση'], ['trial', 'Περιορισμένη χρήση'],
  ['rejected', 'Απορρίφθηκε'], ['reverted', 'Επαναφορά προηγούμενης έκδοσης'], ['expired', 'Έληξε']
])
let evolutionSignature
function evolution(data) {
  const key = JSON.stringify(data)
  if (key === evolutionSignature) return
  evolutionSignature = key
  $('#evolution').hidden = !data
  const totals = $('#evolution-totals')
  totals.replaceChildren()
  const roles = data?.roles || []
  const candidates = data?.candidates || []
  const graph = data?.graph
  const hasResults = !!(data?.total || roles.length || candidates.length)
  const period = data ? 'Τελευταίες ' + number(data.days) + ' ημέρες' : ''
  show($('#evolution-window'), data && !hasResults && !graph?.queries ? period + ' · Δεν υπάρχουν ακόμη καταγραφές.' : period)
  totals.hidden = !hasResults
  if (hasResults) reportTotals(totals, [
    ['Βήματα', number(data.total)], ['Αστοχίες', number(data.failures)], ['Επιτυχείς διορθώσεις', number(data.repairs)],
    ['Μόνο αξιολόγηση', number(data.open)], ['Περιορισμένη χρήση', number(data.active)], ['Επαναφορές', number(data.rollbacks)]
  ])

  $('#evolution-roles').hidden = !roles.length
  qualityRows('#evolution-roles', roles.map(row => [
    row.role + ' · Έκδοση ' + row.version,
    number(row.seconds) + ' δευτ.',
    ['Με την πρώτη', number(row.firstPass) + ' / ' + number(row.samples)],
    ['Αστοχίες / διορθώσεις', number(row.failures) + ' / ' + number(row.repairs)]
  ]))
  $('#evolution-candidates').hidden = !candidates.length
  qualityRows('#evolution-candidates', candidates.map(row => [
    candidateStatus.get(row.status) || 'Άγνωστη κατάσταση',
    [row.name, row.role, row.reviewer && 'Έλεγχος από ' + row.reviewer, 'Έκδοση ' + row.version, row.reason].filter(Boolean).join(' · '),
    ['Επιβεβαιωμένες αστοχίες', number(row.occurrences)], ['Έργα', number(row.projects)]
  ]))

  const studies = data?.studies || []
  $('#evolution-studies').hidden = !studies.length
  const trials = []
  if (studies.length) {
    const { reference, first, second, recovery } = studies[0]
    const score = (a, b) => number(a) + '/' + number(b)
    const trend = (stock, agenda, fault, tips, extra) => [
      ['Απόθεμα · Ατζέντα', score(stock, first[1]) + ' · ' + score(agenda, second[1])],
      ['Ανάκτηση · Υποδείξεις', score(fault, recovery[1]) + ' · ' + score(tips + extra, first[3] + second[3])]
    ]
    trials.push(['Βασική οδηγία', 'Σημείο αναφοράς', ...trend(...reference)])
    for (const row of studies) {
      trials.push([row.name, candidateStatus.get(row.status) + ' · ' + row.reason,
        ...trend(row.first[0], row.second[0], row.recovery[0], row.first[2], row.second[2])])
    }
  }
  qualityRows('#evolution-studies', trials)
  $('#evolution-graph').hidden = !graph?.queries
  show($('#evolution-graph p'), graph?.queries ? 'Αναζητήσεις ' + number(graph.queries) +
    ' · Άμεσα τεκμήρια ' + number(graph.direct) + ' · Μέσω συνδέσεων ' + number(graph.related) : '')
}

let archiveSignature
function archives(rows = []) {
  const key = JSON.stringify(rows)
  if (key === archiveSignature) return
  archiveSignature = key
  const section = $('#archives')
  const list = section.querySelector('ul')
  list.replaceChildren()
  for (const row of rows) {
    if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(row.id)) continue
    const item = add(list, 'li', '')
    const link = add(item, 'a', 'Λήψη ZIP · ' + row.title)
    link.href = '/office/archive/' + row.id + '/project.zip'
    link.download = ''
    add(item, 'p', 'Αρχική έκδοση · ' + row.edition)
    add(item, 'p', 'SHA-256 · ' + row.digest)
  }
  section.hidden = !list.childElementCount
  if (section.hidden) section.open = false
}

function dashboard(ops,officeData){
 archives(ops.archives)
 const m=ops.metrics,ai=ops.ai
 const pretty=d=>d?when.format(new Date(d)):'Άγνωστο'
 const health=(id,msg,alert)=>{const el=$('#health-'+id);show(el,msg);el.dataset.alert=String(alert)}
 const needs=ops.projects.filter(j=>!j.cancelled&&(j.state==='held'||j.paused)).length
 health('local',ops.paused?'Γενική παύση':ops.healthy?'Σε λειτουργία':ops.profile==='local-test'?'Εργαστήριο':'Χωρίς πρόσφατο σήμα',!ops.healthy||ops.paused)
 const slot=ops.slot==='reconcile'?'Άγνωστη έκβαση · απόφαση χειριστή':ops.slot==='active'?'Ενεργή εργασία':!ai?'Προσομοίωση':ai.paused?'Σε παύση':ai.allowed?'Διαθέσιμο':'Αναμονή ελέγχου'
 health('pro',slot+(ops.reviews?' · Απαντήσεις για εξέταση '+ops.reviews:''),!ai?.allowed||!!ops.reviews)
 health('owner',String(needs)+' '+(needs===1?'έργο':'έργα'),needs>0)
 const day=ops.day
 show($('#daily'),'Σήμερα στην HQ · '+day.deliveries+' παραδόσεις · '+day.calls+' κλήσεις με καταγραφή · '+day.failures+' αστοχίες · '+day.lessons+' ανασκοπήσεις')
 if(m){
  const items=[
   ops.profile+' · Πυρήνας '+ops.revision+' · '+officeData.handbook.version,
   'Σήμα υπηρεσίας · '+pretty(ops.heartbeat)+' · Τοπικοί workers πυρήνα '+m.workers+' · Κενά '+m.gaps,
   'Φορτίο 1 λεπτού '+m.load.toFixed(2)+' · Ελεύθερη RAM '+m.freeMiB+' MiB · Δίσκος '+(m.diskMiB/1024).toFixed(1)+' GiB',
   'Αντίγραφο · '+pretty(m.backupAt)+' · Έλεγχος Pro · '+pretty(ai.checkedAt),
   'Σύνδεση Pro · '+(ai.allowed===true?'Διαθέσιμη':'Σε αναμονή'),
   'Επανέλεγχος · '+(ai.nextAt?pretty(ai.nextAt):'Δεν έχει προγραμματιστεί'),
   ai.reason||'Δεν αναφέρεται περιορισμός.']
  $('#metrics').replaceChildren()
  for(const text of items)add($('#metrics'),'p',text)
 }
 if(edition!==officeData.edition){
  edition=officeData.edition
  for(const id of ['levels','platforms','rules'])$('#'+id).replaceChildren()
  for(const x of officeData.handbook.hierarchy)add($('#levels'),'li',x)
  for(const x of Object.values(officeData.platforms))add($('#platforms'),'p',x)
  for(const x of officeData.handbook.rules)add($('#rules'),'p',x)
 }
 const key=JSON.stringify(ops.bases)
 if(key!==baseSignature&&!assignment.open){
  const select=$('#base-version')
  const old=select.value
  baseSignature=key
  select.replaceChildren(new Option('Νέο έργο',''))
  for(const x of ops.bases){
   const option=new Option(x.title+' · '+x.digest.slice(0,8),x.id)
   option.dataset.digest=x.digest
   select.add(option)
  }
  if(ops.bases.some(x=>x.id===old))select.value=old
 }
 tickets(ops)
}
refresh()
