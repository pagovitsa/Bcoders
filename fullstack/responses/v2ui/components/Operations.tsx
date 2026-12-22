import type { FormEventHandler } from "react"
import { Passengers } from "./Forms"
import { when, type State, type Report, type Voucher } from "./model"

type Submit = FormEventHandler<HTMLFormElement>
type Props = { state: State, submit: Submit }

function euros(cents: number) {
  return (cents / 100).toLocaleString("el-GR", { style: "currency", currency: "EUR" })
}

function Legs({ state }: { state: State }) {
  const options = state.departures.map(d => <option key={d.id} value={d.id}>{d.name} · {when(d)}</option>)
  return <>
    <label>Μετάβαση<select name="outboundId" required><option value="">Επιλογή</option>{options}</select></label>
    <label>Επιστροφή<select name="returnId" required><option value="">Επιλογή</option>{options}</select></label>
  </>
}

export function Permissions({ state, submit, token }: Props & { token: string }) {
  const options = state.departures.map(d => <option key={d.id} value={d.id}>{d.name} · {when(d)}</option>)
  return <section>
    <h2>Κοινό όχημα και πρόσβαση</h2>
    <p>Συνδέστε δύο κενές αναχωρήσεις με ίδια ώρα και χωρητικότητα.</p>
    <div className="grid">
      <form id="share" onSubmit={submit}>
        <label>Δική μας αναχώρηση<select name="departureId" required>{options}</select></label>
        <label>Συνεργάτης<select name="partner"><option value={state.user.tenant === "a" ? "b" : "a"}>
          {state.user.tenant === "a" ? "Β" : "Α"}</option></select></label>
        <button>Δημιουργία πρόσκλησης</button>
        {token && <p>Κωδικός · <strong data-token={token}>{token}</strong></p>}
      </form>
      <form id="accept" onSubmit={submit}>
        <label>Αντίστοιχη αναχώρηση<select name="departureId" required>{options}</select></label>
        <label>Κωδικός πρόσκλησης<input name="token" autoComplete="off" required/></label>
        <button>Αποδοχή πρόσκλησης</button>
      </form>
      <form id="revoke" onSubmit={submit}>
        <label>Ενεργός χρήστης<select name="userId" required>
          <option value="">Επιλογή χρήστη</option>
          {state.staff.filter(u => u.active && u.role !== "admin").map(u =>
            <option key={u.id} value={u.id}>{u.username}</option>)}
        </select></label>
        <p>Η πρόσβαση του χρήστη θα διακοπεί άμεσα.</p>
        <button>Ανάκληση πρόσβασης</button>
      </form>
    </div>
  </section>
}

export function Operations({ state, submit, ticket }: Props & { ticket: Voucher | null }) {
  const active = ticket && ["confirmed", "held"].includes(ticket.status)
  const code = <input type="hidden" name="code" value={ticket?.code ?? ""}/>
  return <>
    <div className="grid">
      <form id="holds" onSubmit={submit}>
        <h2>Προσωρινή δέσμευση</h2>
        <Legs state={state}/>
        <Passengers/>
        <label>Διάρκεια σε δευτερόλεπτα<input name="ttlSeconds" type="number" defaultValue="300" min="1" max="900" required/></label>
        <button>Δέσμευση θέσεων</button>
      </form>
      {ticket && <section>
        <h2>{ticket.code}</h2>
        {ticket.fare && <>
          <p>Ενήλικες · {ticket.fare.adults} · Παιδιά · {ticket.fare.children}</p>
          <p>{ticket.fare.season === "peak" ? "Θερινός ναύλος" : "Κανονικός ναύλος"}</p>
          {ticket.fare.offer && <p>Έκπτωση {ticket.fare.offer} · {euros(ticket.fare.discountCents)}</p>}
        </>}
        <p>Υπηρεσία · {euros(ticket.serviceCents)}</p>
        <p>Επί του οχήματος · {euros(ticket.onboardCents)}</p>
        {ticket.status === "held" && ticket.expiresAt &&
          <p>Λήξη · {new Date(ticket.expiresAt).toLocaleString("el-GR")}</p>}
        {ticket.paid && <strong>Καταχωρισμένη πληρωμή</strong>}
        {ticket.status === "confirmed" && <p>Εκτύπωση PDF · {[48, 80, 102].map(width =>
          <a key={width} href={"/api/pdf?code=" + encodeURIComponent(ticket.code) + "&width=" + width} download> {width} mm </a>)}</p>}
      </section>}
    </div>
    {ticket && active && <div className="grid" key={ticket.code}>
      {!ticket.paid && <form id="pay" onSubmit={submit}>
        <h2>Προσομοίωση πληρωμής</h2>
        {code}
        <label>Αναγνωριστικό συναλλαγής<input name="transactionId" required minLength={3} maxLength={100}/></label>
        <button>Εικονική πληρωμή</button>
      </form>}
      {!ticket.boarded.length && ticket.status === "confirmed" && <form id="change" onSubmit={submit}>
        <h2>Αλλαγή κράτησης</h2>
        {code}<Legs state={state}/>
        <button>Αλλαγή σκελών</button>
      </form>}
      {!ticket.boarded.length && <form id={ticket.paid ? "refund" : "cancel"} onSubmit={submit}>
        <h2>Αποδέσμευση θέσεων</h2>
        {code}
        <p>Αφορά και τα δύο σκέλη του {ticket.code}.</p>
        <button>{ticket.paid ? "Εικονική επιστροφή" : "Ακύρωση κράτησης"}</button>
      </form>}
    </div>}
  </>
}

export function Reports({ submit, state, report }: Props & { report: Report | null }) {
  const params = new URLSearchParams({ tenant: state.user.tenant })
  if (report?.day) params.set("day", report.day)
  if (report?.shift) params.set("shift", report.shift)
  return <section>
    <div className="bar">
      <h2>Αναφορές</h2>
      <a href={"/api/export?" + params.toString()} download>Εξαγωγή JSON</a>
    </div>
    <div className="grid">
      <form id="report" onSubmit={submit}>
        <label>Ημέρα Ελλάδας (προαιρετικά)<input type="date" name="day"/></label>
        <label>Βάρδια (ώρα Ελλάδας)<select name="shift">
          <option value="">Όλες οι βάρδιες</option>
          <option value="morning">Πρωί · 00:00–11:59</option>
          <option value="evening">Απόγευμα · 12:00–23:59</option>
        </select></label>
        <button>Προβολή αναφοράς</button>
      </form>
      {report && <article data-report="">
        <p>{report.day || "Όλες οι ημέρες"} · {report.shift === "morning" ? "Πρωί" : report.shift === "evening" ? "Απόγευμα" : "Όλες οι βάρδιες"}</p>
        <p>Voucher · {report.vouchers.length}</p>
        <p>Επιβιβάσεις · {report.boardings.length}</p>
        <p>Αποδείξεις · {report.receipts.length}</p>
        <p>Σε έλεγχο · {report.reviews.length}</p>
        <p>Υπηρεσία · {euros(report.serviceCents)}</p>
        <p>Επί του οχήματος · {euros(report.onboardCents)}</p>
        <p>Επιστροφές · {euros(report.refundCents)}</p>
      </article>}
    </div>
  </section>
}
