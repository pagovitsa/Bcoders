'use client';

import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { apply, normalize, initial, type Action, type State } from '../lib/domain';

const storageKey = 'municipal-library:office-979050be:v1';
type Snapshot = { state: State; ready: boolean; warning: string };
const serverSnapshot: Snapshot = { state: initial(), ready: false, warning: '' };
let snapshot = serverSnapshot;
const listeners = new Set<() => void>();

function isState(value: unknown): value is State {
  if (!value || typeof value !== 'object' || !('books' in value) || !Array.isArray(value.books)) return false;
  const ids = new Set<number>();
  const size = value.books.length;
  return value.books.every((book: unknown) => {
    if (!book || typeof book !== 'object' || !('id' in book) || typeof book.id !== 'number' || !Number.isSafeInteger(book.id) || book.id < 1 || book.id > size || ids.has(book.id)) return false;
    ids.add(book.id);
    return 'title' in book && typeof book.title === 'string' && !!book.title.trim() &&
      'borrower' in book && (book.borrower === null || (typeof book.borrower === 'string' && !!book.borrower.trim())) &&
      'queue' in book && Array.isArray(book.queue) && book.queue.every((name: unknown) => typeof name === 'string' && !!name.trim() && (typeof book.borrower !== 'string' || normalize(name) !== normalize(book.borrower))) &&
      new Set(book.queue.map(normalize)).size === book.queue.length && (book.borrower !== null || book.queue.length === 0);
  });
}

function notify() {
  listeners.forEach(listener => listener());
}

function read() {
  const raw = window.localStorage.getItem(storageKey);
  const state: unknown = raw === null ? initial() : JSON.parse(raw);
  if (!isState(state)) throw new Error('invalid snapshot');
  return state;
}

function refresh() {
  try {
    snapshot = { state: read(), ready: true, warning: '' };
  } catch {
    snapshot = { state: initial(), ready: true, warning: 'Αδυναμία ανάγνωσης. Οι εγγραφές έχουν σταματήσει για προστασία των δεδομένων.' };
  }
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  refresh();
  function changed(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) refresh();
  }
  window.addEventListener('storage', changed);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', changed);
  };
}

function getSnapshot() { return snapshot; }
function getServerSnapshot() { return serverSnapshot; }

async function commit(action: Action) {
  if (!navigator.locks) throw new Error('Δεν υποστηρίζεται ασφαλής αποθήκευση σε αυτό το περιβάλλον.');
  const before = snapshot?.state;
  await navigator.locks.request(storageKey, () => {
    let latest: State;
    try {
      latest = read();
    } catch {
      throw new Error('Η εγγραφή ακυρώθηκε. Ελέγξτε τα τοπικά δεδομένα.');
    }
    if (action.type !== 'add' && JSON.stringify(latest) !== JSON.stringify(before)) {
      refresh();
      throw new Error('Άλλαξαν τα δεδομένα. Ελέγξτε τη νέα κατάσταση.');
    }
    const state = apply(latest, action);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      throw new Error('Δεν αποθηκεύτηκε η αλλαγή. Ελέγξτε τον χώρο αποθήκευσης.');
    }
    snapshot = { state, ready: true, warning: '' };
    notify();
  });
}

function BookMark() {
  return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className="mark">
    <rect width="48" height="48" rx="14" fill="currentColor" />
    <path d="M8 14c6-1 11 .5 16 4 5-3.5 10-5 16-4v21c-6-1-11 .5-16 4-5-3.5-10-5-16-4z" fill="#fff7e6" />
    <path d="M24 18v21M12 20c3 0 6 1 8 2.5M12 25c3 0 6 1 8 2.5M28 22.5c2-1.5 5-2.5 8-2.5M28 27.5c2-1.5 5-2.5 8-2.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M31 10h6v15l-3-3-3 3z" fill="#ed945e" />
  </svg>;
}

function Illustration() {
  return <svg className="illustration" viewBox="0 0 340 226" fill="none" aria-hidden="true">
    <path d="M60 206V108a110 110 0 0 1 220 0v98" fill="#28605b" />
    <circle cx="208" cy="69" r="39" fill="#f3c477" />
    <path d="M35 105h130m-102 9h70m109-19h65m-40 9h31" stroke="#a4c6b6" strokeWidth="2" strokeLinecap="round" opacity=".55" />
    <path d="M40 204h264" stroke="#b2cfbe" strokeWidth="3" strokeLinecap="round" />
    <rect x="77" y="66" width="37" height="136" rx="5" fill="#ed9768" />
    <path d="M77 80h37m-37 6h37m-37 99h37m-37 6h37" stroke="#8d443a" strokeWidth="2" />
    <rect x="89" y="103" width="13" height="54" rx="2" fill="#ffe7bc" />
    <rect x="116" y="98" width="29" height="104" rx="4" fill="#f8eaca" />
    <path d="M121 110h19m-19 6h19m-19 68h19" stroke="#b47748" strokeWidth="2" />
    <g transform="rotate(12 166 202)">
      <rect x="148" y="56" width="36" height="146" rx="4" fill="#92bdac" />
      <path d="M148 70h36m-36 6h36m-36 108h36" stroke="#24534e" strokeWidth="2" />
      <path d="M166 99l8 13-8 13-8-13z" fill="#24534e" />
    </g>
    <path d="M203 176h83v26h-83a13 13 0 0 1 0-26z" fill="#dc805c" />
    <path d="M206 181h80v16h-80a8 8 0 0 1 0-16z" fill="#fff0ce" />
    <path d="M277 189h-67" stroke="#d5b78b" strokeWidth="1.5" />
    <path d="M205 150h67a13 13 0 0 1 0 26h-67z" fill="#efbd64" />
    <path d="M205 155h65a8 8 0 0 1 0 16h-65z" fill="#f9ebce" />
    <path d="M220 155v23l6-5 6 5v-23z" fill="#b94f39" />
    <path d="M46 51v24M34 63h24m231-33v18m-9-9h18" stroke="#f4d49b" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="305" cy="132" r="4" fill="#e9aa79" />
  </svg>;
}

type Book = State['books'][number];

function BookRow({ book }: { book: Book }) {
  const [member, setMember] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const borrowed = book.borrower !== null;
  const inputId = `member-${book.id}`;
  const [memberError, setMemberError] = useState(false);
  const errorId = `error-${book.id}`;

  async function perform(kind: 'loan' | 'reserve' | 'return') {
    setMemberError(false);
    setError('');
    setNotice('');
    try {
      if (kind === 'return') {
        await commit({ type: 'return', id: book.id });
        document.getElementById(inputId)?.focus();
        setNotice(book.queue.length ? `Αυτόματος δανεισμός σε ${book.queue[0]}.` : 'Η επιστροφή ολοκληρώθηκε.');
      } else {
        const name = member.trim();
        setMemberError(true);
        if (!normalize(name).trim()) throw new Error('Συμπληρώστε το όνομα του μέλους.');
        if (kind === 'reserve') {
          if (book.borrower !== null && normalize(name) === normalize(book.borrower)) throw new Error('Το μέλος έχει ήδη δανειστεί το βιβλίο.');
          if (book.queue.some((queued) => normalize(queued) === normalize(name))) throw new Error('Το μέλος βρίσκεται ήδη στη σειρά αναμονής.');
        }
        setMemberError(false);
        await commit({ type: kind, id: book.id, member: name });
        setNotice(kind === 'loan' ? 'Ο δανεισμός καταχωρίστηκε.' : `Η κράτηση καταχωρίστηκε. Θέση ${book.queue.length + 1}.`);
      }
      setMember('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Η ενέργεια δεν ολοκληρώθηκε.');
    }
  }

  return <li className="book-row" data-testid={`book-${book.id}`}>
    <div className="book-info">
      <div className={`spine tone-${book.id % 4}`} aria-hidden="true"><span>{String(book.id).padStart(2, '0')}</span></div>
      <div className="book-copy">
        <p className="book-number">ΑΡ. {String(book.id).padStart(3, '0')}</p>
        <h3>{book.title}</h3>
        <div className="status-line">
          <span className={borrowed ? 'status out' : 'status available'}>{borrowed ? 'Σε δανεισμό' : 'Διαθέσιμο'}</span>
          {borrowed && <span className="borrower">{book.borrower}</span>}
        </div>
        {borrowed && <div className="queue">
          <span>Αναμονή ({book.queue.length})</span>
          {book.queue.length > 0 && <ol>{book.queue.map((name, index) => <li key={`${index}-${name}`}><span>{index + 1}</span>{name}</li>)}</ol>}
        </div>}
      </div>
    </div>
    <form className="member-form" onSubmit={(event) => { event.preventDefault(); perform(borrowed ? 'reserve' : 'loan'); }}>
      <label htmlFor={inputId}>Όνομα μέλους</label>
      <div className="member-controls">
        <input id={inputId} data-testid="member" value={member} placeholder="Ονοματεπώνυμο" autoComplete="off" aria-invalid={memberError && !!error} aria-describedby={memberError && error ? errorId : undefined} onChange={(event) => { setMember(event.target.value); setError(''); setNotice(''); }} />
        <button type="submit" data-testid={borrowed ? 'reserve' : 'loan'}>{borrowed ? 'Κράτηση' : 'Δανεισμός'}</button>
        {borrowed && <button className="secondary" type="button" data-testid="return" onClick={() => perform('return')}>Επιστροφή</button>}
      </div>
      {error && <p className="error" role="alert" id={errorId}>{error}</p>}
      <div role="status" aria-atomic="true">{notice && <p className="notice">{notice}</p>}</div>
    </form>
  </li>;
}

export default function Page() {
  const { state, ready, warning } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [title, setTitle] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const borrowed = state.books.filter((book) => book.borrower !== null).length;
  const reservations = state.books.reduce((total, book) => total + book.queue.length, 0);
  const query = normalize(search);
  const filtered = state.books.filter((book) => normalize(book.title).includes(query));

  const submitting = useRef(false);

  async function addBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    try {
      setError('');
      setNotice('');
      const cleanTitle = title.trim();
      if (!cleanTitle) throw new Error('Συμπληρώστε τον τίτλο του βιβλίου.');
      await commit({ type: 'add', title: cleanTitle });
      setTitle('');
      setSearch('');
      setNotice(`Το βιβλίο «${cleanTitle}» προστέθηκε.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Η προσθήκη δεν ολοκληρώθηκε.');
    } finally {
      submitting.current = false;
    }
  }

  return <main data-ready={ready ? 'true' : 'false'}>
    <header className="masthead">
      <div className="brand"><BookMark /><div><strong>Δημοτική Βιβλιοθήκη</strong><span>Διαχείριση συλλογής</span></div></div>
      <div className="local"><span aria-hidden="true" />Συνθετικά δεδομένα · Τοπικά στη συσκευή</div>
    </header>
    <section className="hero" aria-labelledby="page-heading">
      <div className="hero-copy">
        <p className="eyebrow">ΕΠΙΣΚΟΠΗΣΗ ΣΥΛΛΟΓΗΣ</p>
        <h1 id="page-heading">Η βιβλιοθήκη μας</h1>
        <dl className="stats">
          <div><dt>Βιβλία</dt><dd>{state.books.length}</dd></div>
          <div><dt>Διαθέσιμα</dt><dd>{state.books.length - borrowed}</dd></div>
          <div><dt>Σε δανεισμό</dt><dd>{borrowed}</dd></div>
          <div><dt>Κρατήσεις</dt><dd>{reservations}</dd></div>
        </dl>
      </div>
      <Illustration />
    </section>
    {warning && <p className="warning" role="alert">{warning}</p>}
    <section className="add-panel" aria-labelledby="add-heading">
      <div className="add-intro">
        <span className="plus-icon" aria-hidden="true">+</span>
        <h2 id="add-heading">Νέο βιβλίο</h2>
      </div>
      <form className="add-form" onSubmit={addBook}>
        <label htmlFor="title">Τίτλος βιβλίου</label>
        <div className="add-controls">
          <input id="title" placeholder="π.χ. Ο μικρός πρίγκιπας" value={title} autoComplete="off" aria-invalid={!!error} aria-describedby={error ? 'add-error' : undefined} onChange={(event) => { setTitle(event.target.value); setError(''); setNotice(''); }} />
          <button type="submit" id="add" disabled={!ready}>Προσθήκη</button>
        </div>
        {error && <p className="error" id="add-error" role="alert">{error}</p>}
        <div role="status" aria-atomic="true">{notice && <p className="notice">{notice}</p>}</div>
      </form>
    </section>
    <section className="catalog" aria-labelledby="catalog-heading">
      <div className="catalog-header">
        <div className="catalog-title"><h2 id="catalog-heading">Κατάλογος</h2><span aria-live="polite">{query ? `${filtered.length} / ${state.books.length}` : state.books.length}</span></div>
        <div className="search-box">
          <label className="visually-hidden" htmlFor="search">Αναζήτηση με τίτλο</label>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.75" stroke="currentColor" strokeWidth="2" /><path d="m16 16 5 5" stroke="currentColor" strokeLinecap="round" strokeWidth="2" /></svg>
          <input id="search" type="search" placeholder="Αναζήτηση με τίτλο" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
      </div>
      {!ready ? <div className="empty" role="status">Φόρτωση καταλόγου…</div> : filtered.length > 0 ? <ul className="books">{filtered.map((book) => <BookRow key={book.id} book={book} />)}</ul> : <div className="empty">
        <div className="empty-icon"><BookMark /></div>
        <h3>{query ? 'Δεν βρέθηκε βιβλίο' : 'Η πρώτη σελίδα είναι κενή'}</h3>
        <p>{query ? 'Δοκιμάστε έναν διαφορετικό τίτλο ή λιγότερες λέξεις.' : 'Προσθέστε έναν τίτλο παραπάνω για να ξεκινήσετε τη συλλογή και να καταχωρίσετε τον πρώτο δανεισμό.'}</p>
        {query ? <button className="secondary" type="button" onClick={() => { setSearch(''); document.getElementById('search')?.focus(); }}>Καθαρισμός αναζήτησης</button> : <button className="text-button" type="button" onClick={() => document.getElementById('title')?.focus()}>Προσθήκη πρώτου βιβλίου <span aria-hidden="true">↑</span></button>}
      </div>}
    </section>
    <footer><span>Δημοτική Βιβλιοθήκη</span><span>Με την επιστροφή, το βιβλίο δανείζεται αυτόματα στο πρώτο μέλος της σειράς αναμονής.</span></footer>
  </main>;
}
