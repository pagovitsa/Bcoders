"use client"

import { useState, useEffect, type FormEvent } from "react"
import { Login, Counter, Setup, roles } from "./Forms"
import { api, when, RequestError, type State, type Voucher } from "./model"

export default function Desk({ logoutAction }: { logoutAction: () => Promise<void> }) {
  const [state, setState] = useState<State | null>(null)
  const [busy, setBusy] = useState(true)
  const [message, setMessage] = useState("Ανάκτηση στοιχείων…")
  const [error, setError] = useState("")
  const [ticket, setTicket] = useState<Voucher | null>(null)
  const [retry, setRetry] = useState<{ fingerprint: string, key: string } | null>(null)

  useEffect(() => {
    let active = true
    api<State>("state").then(data => {
      if (active) setState(data)
    }).catch(err => {
      if (active && err.status !== 401) setError("Η υπηρεσία δεν απαντά. Ανανεώστε τη σελίδα.")
    }).finally(() => {
      if (active) { setBusy(false); setMessage("") }
    })
    return () => { active = false }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const path = form.id || "board"
    const body: Record<string, string | number> = Object.fromEntries(
      Array.from(new FormData(form).entries(), ([key, value]) => [key, String(value)]))
    setBusy(true)
    setError("")
    setMessage("Παρακαλώ περιμένετε…")
    setTicket(null)
    let saved = false
    try {
      if (path === "logout") {
        await logoutAction()
        setState(null)
        setRetry(null)
        setMessage("")
        return
      }
      if (path === "search") {
        const result = await api<Voucher>("vouchers?code=" + encodeURIComponent(String(body.code).trim()))
        setTicket(result)
        setMessage("Η κράτηση βρέθηκε.")
        return
      }
      if (path !== "refresh") {
        if (path === "departures") body.startsAt = new Date(body.startsAt!).toISOString()
        if (path === "vehicles") body.capacity = Number(body.capacity)
        if (path === "bookings") {
          body.seats = Number(body.seats)
          const fingerprint = JSON.stringify(body)
          const attempt = retry?.fingerprint === fingerprint ? retry : { fingerprint, key: crypto.randomUUID() }
          setRetry(attempt)
          body.key = attempt.key
        }
        const result = await api<Voucher>(path, body)
        saved = true
        if (path === "bookings") {
          setRetry(null)
          setTicket(result)
        }
        form.reset()
      }
      setState(await api<State>("state"))
      setMessage(path === "bookings" ? "Το voucher εκδόθηκε." : path === "board" ? "Επιβιβάστηκε" :
        path === "refresh" || path === "login" ? "Η λίστα ενημερώθηκε." : "Η προσθήκη ολοκληρώθηκε.")
    } catch (err) {
      setMessage("")
      if (err instanceof RequestError && err.status === 401) {
        setState(null)
        setTicket(null)
        setRetry(null)
        setError(path === "login" ? "Λάθος στοιχεία σύνδεσης." : "Συνδεθείτε ξανά.")
      } else if (saved) {
        setError("Η καταχώριση ολοκληρώθηκε. Ανανεώστε τη σελίδα για τα νέα στοιχεία.")
      } else if (!(err instanceof RequestError) || err.status >= 500) {
        setError("Δεν λάβαμε επιβεβαίωση. Ελέγξτε τη λίστα πριν επαναλάβετε την ενέργεια.")
      } else {
        setError(path === "search" ? "Το voucher δεν βρέθηκε." :
          path === "bookings" ? "Η κράτηση απορρίφθηκε. Ελέγξτε τα σκέλη και τις διαθέσιμες θέσεις." :
          "Η ενέργεια απορρίφθηκε. Ελέγξτε τα στοιχεία και τα δικαιώματά σας.")
        if (path === "bookings") {
          setRetry(null)
          setState(await api<State>("state").catch(() => null))
        }
      }
    } finally { setBusy(false) }
  }

  return <>
    <div role="status">{message}</div>
    {error && <div role="alert">{error}</div>}
    <fieldset disabled={busy}>
      {!state ? !busy && <Login submit={submit}/> : <>
        <div className="bar">
          <div><h1>{roles[state.user.role]}</h1>
            <p>{state.user.tenant} · {state.user.username}</p></div>
          <form id="logout" onSubmit={submit}><button>Έξοδος</button></form>
        </div>
        {state.user.role === "admin" && <Setup state={state} submit={submit}/>}
        {state.user.role === "staff" && <Counter state={state} submit={submit} ticket={ticket}/>}
        <section>
          <div className="bar"><h2>Αναχωρήσεις</h2>
            <form id="refresh" onSubmit={submit}><button>Ανανέωση</button></form>
          </div>
          {!state.departures.length && <p>Δεν υπάρχουν διαθέσιμες αναχωρήσεις.</p>}
          {state.departures.map(d => {
            const passengers = state.vouchers.filter(v => v.outboundId === d.id || v.returnId === d.id)
            return <article key={d.id}>
              <div className="bar"><div><h3>{d.name}</h3><time dateTime={d.startsAt}>{when(d)}</time></div>
                <strong>{d.available} / {d.capacity} διαθέσιμες θέσεις</strong></div>
              {state.user.role === "driver" && (passengers.length ? passengers.map(v =>
                <div className="bar row" key={v.code} data-code={v.code} data-departure={d.id}>
                  <span>{v.code} · Θέσεις {v.seats}</span>
                  {v.boarded.includes(d.id) ? <strong>Επιβιβάστηκε</strong> :
                    <form onSubmit={submit}>
                      <input type="hidden" name="code" value={v.code}/>
                      <input type="hidden" name="departureId" value={d.id}/>
                      <button>Επιβίβαση</button>
                    </form>}
                </div>) : <p>Καμία κράτηση.</p>)}
            </article>
          })}
        </section>
      </>}
    </fieldset>
  </>
}
