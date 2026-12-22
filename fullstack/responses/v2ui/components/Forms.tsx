import type { FormEventHandler } from "react"
import { when, type State, type Voucher } from "./model"

type Submit = { submit: FormEventHandler<HTMLFormElement> }

export function Login({ submit }: Submit) {
  return <form id="login" onSubmit={submit}>
    <h1>Σύνδεση</h1>
    <p>Μπείτε με τον λογαριασμό της επιχείρησής σας.</p>
    <label>Όνομα χρήστη<input name="username" required autoComplete="username"/></label>
    <label>Κωδικός<input name="password" type="password" required autoComplete="current-password"/></label>
    <button>Σύνδεση</button>
  </form>
}

export function Setup({ submit, state }: Submit & { state: State }) {
  const drivers = state.staff.filter(u => u.active && u.role === "driver")
  const ready = drivers.length > 0 && state.vehicles.length > 0
  return <div className="grid">
    <form id="vehicles" onSubmit={submit}>
      <h2>Στόλος</h2>
      <label>Όνομα οχήματος<input name="name" required/></label>
      <label>Χωρητικότητα<input type="number" min="1" name="capacity" required/></label>
      <button>Προσθήκη οχήματος</button>
      {state.vehicles.map(v => <p key={v.id}>{v.name} · {v.capacity} θέσεις</p>)}
    </form>
    <form id="staff" onSubmit={submit}>
      <h2>Προσωπικό</h2>
      <label>Όνομα χρήστη<input name="username" autoComplete="off" required minLength={3} pattern="[a-zA-Z0-9._\-]+"/></label>
      <label>Κωδικός (12+ χαρακτήρες)<input name="password" autoComplete="new-password" type="password" required minLength={12}/></label>
      <label>Ρόλος<select name="role"><option value="staff">Υπάλληλος</option><option value="driver">Οδηγός</option></select></label>
      <button>Προσθήκη χρήστη</button>
      {state.staff.map(u => <p key={u.id}>{u.username} · {roles[u.role]}{!u.active && " · Ανενεργός"}</p>)}
    </form>
    <form id="departures" onSubmit={submit}>
      <h2>Νέα αναχώρηση</h2>
      <label>Διαδρομή<input name="name" required/></label>
      <label>Τοπική ώρα συσκευής<input name="startsAt" type="datetime-local" required/></label>
      <label>Όχημα<select name="vehicleId" required>
        {state.vehicles.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
      </select></label>
      <label>Οδηγός<select name="driverId" required>
        {drivers.map(d => <option key={d.id} value={d.id}>{d.username}</option>)}
      </select></label>
      {!ready && <p>Προσθέστε πρώτα όχημα και οδηγό.</p>}
      <button disabled={!ready}>Προσθήκη αναχώρησης</button>
    </form>
  </div>
}

export const roles = { admin: "Διαχείριση", staff: "Κρατήσεις", driver: "Επιβιβάσεις" }

export function Passengers() {
  return <>
    <label>Θέσεις συνολικά<input name="seats" type="number" min="1" max="200" defaultValue="1" required/></label>
    <label>Παιδιά στις παραπάνω θέσεις<input name="children" type="number" min="0" max="199" defaultValue="0" required/></label>
    <label>Προσφορά<select name="offer">
      <option value="">Χωρίς έκπτωση</option>
      <option value="SAVE10">SAVE10 · 10% στην υπηρεσία</option>
    </select></label>
    <p>Τουλάχιστον ένας ενήλικας ανά κράτηση. Μετάβαση Ιούνιο–Αύγουστο 16 € ανά ενήλικα, αλλιώς 12 €. Παιδιά στη μισή τιμή. Επιπλέον 50 € ανά θέση επί του οχήματος.</p>
    <p>Οι ώρες αναχώρησης εμφανίζονται σε ώρα Ελλάδας.</p>
  </>
}

export function Counter({ submit, state, ticket }: Submit & { state: State, ticket: Voucher | null }) {
  const options = state.departures.map(d =>
    <option key={d.id} value={d.id} disabled={d.available < 1}>{d.name} · {when(d)} · {d.available} διαθέσιμες</option>)
  return <div className="grid">
    <form id="bookings" onSubmit={submit}>
      <h2>Νέα κράτηση</h2>
      <label>Μετάβαση<select name="outboundId" required><option value="">Επιλογή αναχώρησης</option>{options}</select></label>
      <label>Επιστροφή<select name="returnId" required><option value="">Επιλογή επιστροφής</option>{options}</select></label>
      <Passengers/>
      <button>Έκδοση voucher</button>
    </form>
    <form id="search" onSubmit={submit}>
      <h2>Εύρεση κράτησης</h2>
      <label>Κωδικός voucher<input name="code" required autoComplete="off"/></label>
      <button>Αναζήτηση</button>
      {ticket && <article>
        <strong data-voucher={ticket.code}>{ticket.code}</strong>
        <p>Θέσεις · {ticket.seats}</p>
        <p data-status={ticket.status}>Κατάσταση · {{ held: "Σε δέσμευση", confirmed: "Επιβεβαιωμένη", cancelled: "Ακυρωμένη", refunded: "Επιστράφηκε", expired: "Έληξε" }[ticket.status]}</p>
        {[ticket.outboundId, ticket.returnId].map((id, i) => {
          const d = state.departures.find(item => item.id === id)
          return d && <p key={id}>{i ? "Επιστροφή" : "Μετάβαση"} · {d.name} · {when(d)}
            {ticket.boarded.includes(id) && " · Επιβιβάστηκε"}</p>
        })}
      </article>}
    </form>
  </div>
}
