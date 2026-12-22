"use client"

import { useEffect, useRef, useState } from 'react'

const initial = {"borrower":"Εύα","queue":["Νίκος","Άννα"]}
const storage = 'bcoders:library8:book-1'
type Book = { borrower: string | null, queue: string[], revision: number }
type Action = 'return' | 'reserve' | 'loan'

// In this synthetic roster, names identify members after Greek normalization.
function normalize(name: string) {
  return name.trim().toLocaleLowerCase('el').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ')
}

function read(): Book {
  const raw = localStorage.getItem(storage)
  if (raw === null) return { ...initial, revision: 0 }
  const { borrower, queue, revision } = JSON.parse(raw)
  if (!Number.isSafeInteger(revision) || revision < 1 || !Array.isArray(queue) || (borrower === null && queue.length)) {
    throw Error('Invalid loan')
  }
  const names = borrower === null ? queue : [borrower, ...queue]
  if (names.some(name => typeof name !== 'string' || name.length > 60 || !normalize(name).trim()) ||
      new Set(names.map(normalize)).size !== names.length) throw Error('Invalid member')
  return { borrower, queue, revision }
}

function change(book: Book, action: Action, member: string): Book {
  const { borrower, queue } = book
  const revision = book.revision + 1
  if (action === 'return') {
    if (!borrower) throw Error('Το βιβλίο είναι ήδη διαθέσιμο.')
    return { borrower: queue[0] ?? null, queue: queue.slice(1), revision }
  }
  const key = normalize(member)
  if (!key.trim() || member.length > 60) throw Error('Συμπλήρωσε όνομα μέλους έως 60 χαρακτήρες.')
  if (action === 'loan' && !borrower) return { borrower: member, queue: [], revision }
  if (!borrower || action === 'loan') throw Error('Έλεγξε τον τρέχοντα δανεισμό.')
  if (normalize(borrower) === key) throw Error('Το μέλος έχει ήδη το βιβλίο.')
  const position = queue.findIndex(name => normalize(name) === key)
  if (position !== -1) throw Error('Το μέλος βρίσκεται ήδη στην αναμονή.')
  return { borrower, queue: [...queue, member], revision }
}

export default function Studio() {
  const [book, setBook] = useState<Book | null>(null)
  const [member, setMember] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const saving = useRef(false)
  const unavailable = 'Η τοπική αποθήκευση δεν είναι διαθέσιμη. Έλεγξε τον browser και ανανέωσε τη σελίδα.'

  useEffect(() => {
    try { setBook(read()) } catch { setError(unavailable) }
  }, [])

  async function perform(action: Action) {
    if (!book || saving.current) return
    saving.current = true
    setError('')
    setNotice('')
    try {
      await navigator.locks.request(storage, () => {
        const latest = read()
        if (JSON.stringify(latest) !== JSON.stringify(book)) {
          setBook(latest)
          setError('Η λίστα άλλαξε σε άλλη καρτέλα. Έλεγξε τα νέα στοιχεία πριν συνεχίσεις.')
          return
        }
        let next: Book
        try { next = change(latest, action, member.trim()) }
        catch (reason) {
          setError(reason instanceof Error ? reason.message : 'Η ενέργεια απορρίφθηκε.')
          return
        }
        localStorage.setItem(storage, JSON.stringify(next))
        setBook(next)
        setMember('')
        setNotice(action === 'reserve' ? 'Η κράτηση καταχωρίστηκε.' :
          next.borrower ? 'Νέος δανεισμός σε ' + next.borrower + '.' : 'Το βιβλίο είναι διαθέσιμο.')
      })
    } catch { setError(unavailable) }
    finally { saving.current = false }
  }

  return <main data-ready={book !== null}>
    <style>{`
      body { background:#f7f5ec; color:#163e39; font:1rem/1.5 system-ui,sans-serif }
      main { max-width:52rem; margin:auto; padding:clamp(1rem,5vw,3rem); overflow-wrap:anywhere }
      header, .loan, .actions { display:flex; align-items:center; gap:1rem; flex-wrap:wrap }
      header { border-top:4px solid; padding-block:1.5rem }
      header div { flex:1 1 11rem }
      h1 { font:600 clamp(2rem,6vw,3rem)/1.1 Georgia,serif; margin:.5rem 0 }
      h2, label { font-size:1rem; font-weight:650; margin:0 }
      header small { color:#7e3c2b; font-weight:700; letter-spacing:.08em }
      .loan { background:#164c45; color:white; padding:1rem 1.25rem; justify-content:space-between }
      .loan strong { display:block; font-size:1.35rem }
      .waiting { background:#fffef9; padding:1rem 1.25rem; margin-bottom:1.5rem }
      .waiting span { color:#7e3c2b; margin-left:.5rem }
      ol { padding-left:1.5rem; margin:0 }
      li { border-top:1px solid #d5dad3; margin-top:.5rem; padding:.5rem 0 0 .5rem }
      li::marker { color:#7e3c2b; font-weight:bold }
      input, button { font:inherit; border:1px solid #356860; border-radius:.25rem; min-height:3rem; padding:.5rem 1rem; color:inherit }
      input { width:100%; margin:.5rem 0 1rem; background:white }
      button { background:transparent; font-weight:600; cursor:pointer }
      button:first-child { background:#164c45; color:white }
      .loan button { background:#ffdf9a; color:#163e39 }
      button:hover { text-decoration:underline }
      :focus-visible { outline:3px solid #a84227; outline-offset:3px }
      .loan button:focus-visible { outline-color:white }
      [role=alert] { color:#8b2f17 }
      footer { border-top:1px solid #8da49e; font-size:.875rem; padding-top:.75rem; margin-top:1.5rem }
    `}</style>
    <header>
      <svg width="72" height="100" viewBox="0 0 72 100" aria-hidden="true">
        <rect width="72" height="100" fill="#164c45" />
        <circle cx="40" cy="40" r="20" fill="#ffcf82" />
        <path d="M0 50Q18 34 36 50T72 50V100H0" fill="#b44e32" />
        <path d="M0 65Q18 49 36 65T72 65M0 74Q18 58 36 74T72 74" fill="none" stroke="#fff1d2" strokeWidth="2" />
        <path d="M7 0V100" stroke="#fff1d2" />
      </svg>
      <div><small>ΒΙΒΛΙΟΘΗΚΗ · 001</small><h1>Το νησί του ήλιου</h1>Ένα αντίτυπο</div>
    </header>
    {book ? <>
      <div className="loan">
        <div>{book.borrower ? 'Δανεισμένο σε' : 'Κατάσταση'}<strong data-testid="borrower">{book.borrower ?? 'Διαθέσιμο'}</strong></div>
        {book.borrower && <button data-testid="return" onClick={() => perform('return')}>Επιστροφή</button>}
      </div>
      <section className="waiting">
        <h2>Σειρά αναμονής <span data-testid="count">{book.queue.length}</span></h2>
        <ol data-testid="queue">{book.queue.map((name, i) =>
          <li key={name}><span data-testid={`waiting-${i+1}`}>{name}</span></li>)}</ol>
        <p>{book.queue.length ? 'Με την επιστροφή, το βιβλίο περνά στο πρώτο μέλος.' : 'Δεν υπάρχουν κρατήσεις.'}</p>
      </section>
      <label htmlFor="member">Όνομα μέλους</label>
      <input id="member" data-testid="member" value={member} maxLength={60} autoComplete="off"
        onChange={event => { setMember(event.target.value); setError(''); setNotice('') }} />
      <div className="actions">
        {book.borrower ? <button data-testid="reserve" onClick={() => perform('reserve')}>Κράτηση</button>
          : <button data-testid="loan" onClick={() => perform('loan')}>Δανεισμός</button>}
      </div>
    </> : !error && <p>Ανάκτηση δανεισμού…</p>}
    {error && <p role="alert" data-testid="error">{error}</p>}
    <p role="status">{notice}</p>
    <footer>Δοκιμή μόνο με συνθετικά ονόματα. Οι αλλαγές αποθηκεύονται σε αυτόν τον browser.</footer>
  </main>
}
