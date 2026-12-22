'use client';

import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { apply, initial, type Action, type State } from '../lib/domain';

const storageKey = 'office-cc1db05e-d146-4a05-9dcf-1573473d4c47:repairs:v1';
const fallback = initial();
const listeners = new Set<() => void>();
type Snapshot = { state: State; warning: string };
let snapshot: Snapshot | null = null;

function isState(value: unknown): value is State {
  if (!value || typeof value !== 'object' || !('jobs' in value) || !('parts' in value)) return false;
  if (!Array.isArray(value.jobs) || typeof value.parts !== 'number' || !Number.isSafeInteger(value.parts) || value.parts < 0) return false;
  const ids = new Set<number>();
  let done = 0;
  for (const job of value.jobs as unknown[]) {
    if (!job || typeof job !== 'object' || !('id' in job) || !('device' in job) || !('tech' in job) || !('status' in job)) return false;
    if (typeof job.id !== 'number' || !Number.isSafeInteger(job.id) || job.id < 1 || job.id > value.jobs.length || ids.has(job.id)) return false;
    if (typeof job.device !== 'string' || !job.device.trim() || typeof job.tech !== 'string' || !job.tech.trim()) return false;
    if (job.status !== 'open' && job.status !== 'working' && job.status !== 'done') return false;
    if (job.status === 'done') done++;
    ids.add(job.id);
  }
  return value.parts + done === fallback.parts;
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
    snapshot = { state: read(), warning: '' };
  } catch {
    snapshot = { state: initial(), warning: 'Αδυναμία ανάγνωσης. Οι εγγραφές έχουν σταματήσει για προστασία των δεδομένων.' };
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
function getServerSnapshot() { return null; }

async function dispatch(action: Action) {
  if (!navigator.locks) throw new Error('Δεν υποστηρίζεται ασφαλής αποθήκευση σε αυτό το περιβάλλον.');
  const before = snapshot?.state;
  return navigator.locks.request(storageKey, () => {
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
    snapshot = { state, warning: '' };
    notify();
    return action.type === 'add' ? state.jobs.length : action.id;
  });
}

const statuses = {
  open: 'Ανοιχτή',
  working: 'Σε εξέλιξη',
  done: 'Έτοιμη',
} as const;

function normalize(text: string) {
  return text.toLocaleLowerCase('el').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ');
}

type IconName = 'brand' | 'box' | 'search' | 'plus' | 'arrow' | 'check' | 'device' | 'person' | 'local';

function Icon({ name }: { name: IconName }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {name === 'brand' && <><path d="M14.2 4.1a5.6 5.6 0 0 0-6.9 7L2.9 15.5a3.7 3.7 0 0 0 5.3 5.3l4.4-4.4a5.6 5.6 0 0 0 7.1-7l-3.6 3.5-3.8-1-1-3.9 3.5-3.5Z"/><circle cx="5.6" cy="18.2" r=".65"/><path d="M19 2v4m-2-2h4"/></>}
    {name === 'box' && <><path d="m3 7 9-5 9 5v10l-9 5-9-5Z"/><path d="m3 7 9 5 9-5M12 12v10M7.5 4.5l9 5V13"/></>}
    {name === 'search' && <><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/></>}
    {name === 'plus' && <path d="M12 5v14M5 12h14"/>}
    {name === 'arrow' && <path d="M4 12h16m-6-6 6 6-6 6"/>}
    {name === 'check' && <path d="m5 12 4.5 4.5L19 7"/>}
    {name === 'device' && <><rect x="5.5" y="2.5" width="13" height="19" rx="2.5"/><path d="M10 18.5h4M10 5h4"/></>}
    {name === 'person' && <><circle cx="12" cy="7.5" r="3.5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></>}
    {name === 'local' && <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4M8 10l3 3 5-5"/></>}
  </svg>;
}

function Workbench() {
  return <svg className="workbench" aria-hidden="true" viewBox="0 0 200 130" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M29 91C7 58 38 14 92 16s90 13 83 65c-6 35-118 46-146 10Z" fill="#e6efeb"/>
    <g stroke="#28534f" strokeWidth="2.5">
      <path d="M20 105h160M39 105l-4 15m125-15 4 15M47 111h106"/>
      <rect x="63" y="32" width="75" height="59" rx="6" fill="#fffdf8"/>
      <path d="M70 39h61v43H70Z" fill="#c7e1d8"/>
      <path d="M62 91h77l12 10a3 3 0 0 1-3 4H53a3 3 0 0 1-3-4Z" fill="#fffdf8"/>
      <path d="M92 98h17M76 46h11"/>
      <g transform="translate(83 42) scale(1.5)"><path d="M14 4a5 5 0 0 0-6 6l-5 5a3 3 0 0 0 4 4l5-5a5 5 0 0 0 6-6l-3 3-4-1-1-4Z" fill="#ed925f"/></g>
      <path d="M33 105V78h17v27M37 78l-4-17m11 17 4-24M154 105V76l12-12-9-16"/>
      <path d="M145 48q8-11 17-3l-15 14q-5-5-2-11Z" fill="#ed925f"/>
    </g>
    <path d="M43 32v12m-6-6h12m103-19v10m-5-5h10" stroke="#d76b35" strokeWidth="2.5"/>
  </svg>;
}

export default function Page() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const state = current?.state ?? fallback;
  const [device, setDevice] = useState('');
  const [tech, setTech] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const query = normalize(search.trim());
  const jobs = state.jobs.filter(job => normalize(job.device).includes(query));
  const working = state.jobs.filter(job => job.status === 'working').length;
  const open = state.jobs.filter(job => job.status === 'open').length;

  async function perform(action: Action) {
    try {
      const number = await dispatch(action);
      if (action.type !== 'add') document.getElementById(`job-${action.id}`)?.focus();
      setError('');
      setNotice(`Εργασία ${number}. ` + (action.type === 'add' ? 'Η εργασία καταχωρίστηκε.' : action.type === 'start' ? 'Η επισκευή ξεκίνησε.' : 'Η επισκευή ολοκληρώθηκε. Χρησιμοποιήθηκε ένα ανταλλακτικό.'));
      return true;
    } catch (reason) {
      setNotice('');
      setError(reason instanceof Error ? reason.message : 'Η ενέργεια δεν ολοκληρώθηκε.');
      return false;
    }
  }

  const submitting = useRef(false);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    try {
      if (!device.trim() || !tech.trim()) {
        setNotice('');
        setError('Συμπληρώστε τη συσκευή και το όνομα του τεχνικού.');
        return;
      }
      if (await perform({ type: 'add', device: device.trim(), tech: tech.trim() })) {
        setDevice('');
        setTech('');
        setSearch('');
        document.getElementById('device')?.focus();
      }
    } finally {
      submitting.current = false;
    }
  }

  return <main data-ready={current ? 'true' : 'false'}>
    <header className="masthead">
      <div className="wrap topbar">
        <div className="brand"><span className="mark"><Icon name="brand"/></span><span>Πάγκος</span></div>
        <span className="local"><Icon name="local"/>Συνθετικά δεδομένα · Τοπικά</span>
      </div>
      <div className="wrap hero">
        <div>
          <p className="eyebrow">ΕΡΓΑΣΤΗΡΙΟ ΕΠΙΣΚΕΥΩΝ</p>
          <h1>Οι εργασίες μου</h1>
          <div className="summary"><span><i className="dot open"/>{open} ανοιχτές</span><span><i className="dot working"/>{working} σε εξέλιξη</span><span><i className="dot done"/>{state.jobs.length - open - working} έτοιμες</span></div>
        </div>
        <div className={`stock${state.parts === 0 ? ' empty-stock' : ''}`}>
          <span className="stock-icon"><Icon name="box"/></span>
          <div><span className="stock-label">Ανταλλακτικά</span><div className="stock-value"><strong id="parts" aria-live="polite">{state.parts}</strong><span>{state.parts === 0 ? 'Εξαντλήθηκαν' : 'σε απόθεμα'}</span></div></div>
        </div>
      </div>
    </header>
    <div className="wrap body">
      {current?.warning && <p className="alert" role="alert">{current.warning}</p>}
      <div className="columns">
        <aside className="panel entry">
          <div className="panel-title"><span className="plus"><Icon name="plus"/></span><h2>Νέα εργασία</h2></div>
          <form onSubmit={add} noValidate>
            <label htmlFor="device">Συσκευή</label>
            <div className="field"><Icon name="device"/><input id="device" value={device} onChange={event => setDevice(event.target.value)} placeholder="π.χ. Φορητός υπολογιστής" required autoComplete="off"/></div>
            <label htmlFor="tech">Τεχνικός</label>
            <div className="field"><Icon name="person"/><input id="tech" value={tech} onChange={event => setTech(event.target.value)} placeholder="Όνομα τεχνικού" required autoComplete="off"/></div>
            <button id="add" className="primary" disabled={!current} type="submit"><Icon name="plus"/>Προσθήκη εργασίας</button>
          </form>
          <div className="tip"><Icon name="box"/><p>Κάθε ολοκλήρωση επισκευής χρησιμοποιεί ένα ανταλλακτικό.</p></div>
        </aside>
        <section className="panel queue" aria-labelledby="queue-title">
          <div className="queue-head">
            <div className="panel-title"><h2 id="queue-title">Λίστα εργασιών</h2><span className="count">{jobs.length}</span></div>
            <div className="field search"><Icon name="search"/><input id="search" type="search" aria-label="Αναζήτηση συσκευής" placeholder="Αναζήτηση συσκευής" value={search} onChange={event => setSearch(event.target.value)}/></div>
          </div>
          {error && <p className="alert" role="alert">{error}</p>}
          <p className="sr-only" role="status">{notice}</p>
          {!current ? <div className="empty"><p>Φόρτωση εργασιών…</p></div> : jobs.length === 0 ? <div className="empty">
            {state.jobs.length === 0 ? <><Workbench/><h3>Ο πάγκος είναι ελεύθερος</h3><p>Συμπληρώστε τη συσκευή και τον τεχνικό στη φόρμα για να καταχωρίσετε την πρώτη επισκευή.</p></> : <><span className="no-results"><Icon name="search"/></span><h3>Δεν βρέθηκε συσκευή</h3><p>Δοκιμάστε διαφορετικό όρο αναζήτησης.</p><button className="clear" type="button" onClick={() => { setSearch(''); document.getElementById('search')?.focus(); }}>Καθαρισμός αναζήτησης</button></>}
          </div> : <ul className="jobs">
            {jobs.map(job => <li key={job.id} id={`job-${job.id}`} tabIndex={-1} data-testid={`job-${job.id}`} className="job">
              <div className="identity"><span className="job-number">#{String(job.id).padStart(2, '0')}</span><div><h3>{job.device}</h3><p><Icon name="person"/>{job.tech}</p></div></div>
              <span className={`badge ${job.status}`}><i className={`dot ${job.status}`}/>{statuses[job.status]}</span>
              <div className="action">
                {job.status === 'open' && <button type="button" data-testid="start" onClick={() => perform({ type: 'start', id: job.id })}>Έναρξη<Icon name="arrow"/></button>}
                {job.status === 'working' && <button type="button" className="finish" data-testid="finish" onClick={() => perform({ type: 'finish', id: job.id })}><Icon name="check"/>Ολοκλήρωση</button>}
                {job.status === 'done' && <span className="completed"><Icon name="check"/>Ολοκληρώθηκε</span>}
              </div>
            </li>)}
          </ul>}
        </section>
      </div>
      <footer><span>Πάγκος</span><span>Τα δεδομένα αποθηκεύονται σε αυτό το πρόγραμμα περιήγησης.</span></footer>
    </div>
  </main>;
}
