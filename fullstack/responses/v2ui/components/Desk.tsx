"use client"

import { useState, useEffect, type FormEvent } from "react"
import { Login, Counter, Setup, roles } from "./Forms"
import { Operations, Permissions, Reports } from "./Operations"
import { type Report, type Fare, api, when, RequestError, type State, type Voucher } from "./model"

export default function Desk({ logoutAction }: { logoutAction: () => Promise<void> }) {
  const [state, setState] = useState<State | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [token, setToken] = useState("")
  const [receipt, setReceipt] = useState("")
  const [offline, setOffline] = useState(false)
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

  const actor = state?.user.id
  useEffect(() => {
    if (!actor || busy) return
    let current: AbortController | undefined
    async function sync() {
      current?.abort()
      const request = new AbortController()
      current = request
      try {
        const data = await api<State>("state", undefined, request.signal)
        if (request.signal.aborted) return
        if (data.user.id !== actor) {
          window.location.reload()
          return
        }
        setState(data)
        setOffline(false)
      } catch (err) {
        if (request.signal.aborted) return
        if (err instanceof RequestError && (err.status === 401 || err.status === 403)) {
          setState(null)
          setToken("")
          setReport(null)
          setReceipt("")
          setTicket(null)
          setRetry(null)
          setMessage("")
          setError("Η πρόσβαση διακόπηκε. Συνδεθείτε ξανά.")
        } else setOffline(true)
      }
    }
    function disconnected() { setOffline(true) }
    const timer = window.setInterval(sync, 3000)
    window.addEventListener("online", sync)
    window.addEventListener("offline", disconnected)
    return () => {
      current?.abort()
      window.clearInterval(timer)
      window.removeEventListener("online", sync)
      window.removeEventListener("offline", disconnected)
    }
  }, [actor, busy])

  const selected = state?.vouchers.find(v => v.code === ticket?.code) ?? ticket
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const path = form.id || "board"
    const body: Record<string, string | number | Fare> = Object.fromEntries(
      Array.from(new FormData(form).entries(), ([key, value]) => [key, String(value)]))
    setBusy(true)
    setError("")
    setMessage("Παρακαλώ περιμένετε…")
    if (path === "search") setTicket(null)
    if (path !== "refresh") setReport(null)
    setReceipt("")
    let outcome = ""
    let saved = false
    try {
      if (path === "logout") {
        await logoutAction()
        setTicket(null)
        setToken("")
        setState(null)
        setRetry(null)
        setMessage("")
        return
      }
      if (path === "report" && state) {
        const params = new URLSearchParams({ tenant: state.user.tenant })
        if (body.day) params.set("day", String(body.day))
        if (body.shift && !body.day) {
          setMessage("")
          setError("Επιλέξτε ημέρα για την αναφορά βάρδιας.")
          return
        }
        if (body.shift) params.set("shift", String(body.shift))
        setReport(await api<Report>("report?" + params))
        setMessage("Η αναφορά είναι έτοιμη.")
        return
      }
      if (path === "search") {
        const result = await api<Voucher>("vouchers?code=" + encodeURIComponent(String(body.code).trim()))
        setTicket(result)
        setMessage("Η κράτηση βρέθηκε.")
        return
      }
      if (path !== "refresh") {
        if (path === "departures") body.startsAt = new Date(String(body.startsAt)).toISOString()
        if (path === "vehicles") body.capacity = Number(body.capacity)
        if (path === "bookings" || path === "holds") {
          if (path === "holds") body.ttlSeconds = Number(body.ttlSeconds)
          body.seats = Number(body.seats)
          const children = Number(body.children)
          const adults = body.seats - children
          if (adults < 1) {
            setMessage("")
            setError("Οι θέσεις πρέπει να περιλαμβάνουν τουλάχιστον έναν ενήλικα.")
            return
          }
          body.fare = { adults, children, offer: body.offer === "SAVE10" ? "SAVE10" : null }
          delete body.children
          delete body.offer
          const fingerprint = JSON.stringify(body)
          const attempt = retry?.fingerprint === fingerprint ? retry : { fingerprint, key: crypto.randomUUID() }
          setRetry(attempt)
          body.key = attempt.key
        }
        if (path === "bookings" || path === "holds") {
          setTicket(await api<Voucher>(path, body))
          setRetry(null)
        } else if (path === "share") {
          setToken((await api<{ token: string }>(path, body)).token)
        } else if (path === "pay") {
          const result = await api<{ review: true } | { review?: false, receipt: { number: string } }>(path, body)
          if (!result.review) setReceipt(String(result.receipt.number))
          outcome = result.review ? "Εκπρόθεσμη πληρωμή σε έλεγχο." : "Η πληρωμή προσομοιώθηκε."
        } else await api(path, body)
        saved = true
        form.reset()
      }
      setState(await api<State>("state"))
      setOffline(false)
      setMessage(outcome || (path === "holds" ? "Οι θέσεις δεσμεύτηκαν." : path === "bookings" ? "Το voucher εκδόθηκε." : path === "board" ? "Επιβιβάστηκε" :
        path === "refresh" || path === "login" ? "Η λίστα ενημερώθηκε." : ["vehicles", "departures", "staff"].includes(path) ? "Η προσθήκη ολοκληρώθηκε." : "Η ενέργεια ολοκληρώθηκε."))
    } catch (err) {
      setMessage("")
      if (err instanceof RequestError && err.status === 401) {
        setState(null)
        setTicket(null)
        setRetry(null)
        setToken("")
        setError(path === "login" ? "Λάθος στοιχεία σύνδεσης." : "Συνδεθείτε ξανά.")
      } else if (saved) {
        setError("Η καταχώριση ολοκληρώθηκε. Ανανεώστε τη σελίδα για τα νέα στοιχεία.")
      } else if (!(err instanceof RequestError) || err.status >= 500) {
        setError("Δεν λάβαμε επιβεβαίωση. Ελέγξτε τη λίστα πριν επαναλάβετε την ενέργεια.")
      } else {
        setError(path === "search" ? "Το voucher δεν βρέθηκε." :
          path === "bookings" ? "Η κράτηση απορρίφθηκε. Ελέγξτε τα σκέλη και τις διαθέσιμες θέσεις." :
          "Η ενέργεια απορρίφθηκε. Ελέγξτε τα στοιχεία και τα δικαιώματά σας.")
        if (path === "bookings" || path === "holds") {
          setRetry(null)
          const updated = await api<State>("state").catch(() => null)
          if (updated) setState(updated)
          else setOffline(true)
        }
      }
    } finally { setBusy(false) }
  }

  return <>
    <div role="status">{message}</div>
    {error && <div role="alert">{error}</div>}
    {state && offline && <p role="alert">Χωρίς σύνδεση. Το προσχέδιο μένει ανοιχτό. Περιμένετε την ενημέρωση της λίστας.</p>}
    {state && receipt && <p data-receipt={receipt}>Εικονική απόδειξη · {receipt}</p>}
    <fieldset disabled={busy}>
      {!state ? !busy && <Login submit={submit}/> : <>
        <div className="bar">
          <div><h1>{roles[state.user.role]}</h1>
            <p>{state.user.tenant} · {state.user.username} · Έκδοση <span data-version={state.version}>{state.version}</span></p></div>
          <form id="logout" onSubmit={submit}><button>Έξοδος</button></form>
        </div>
        {state.user.role === "admin" && <Setup state={state} submit={submit}/>}
        {state.user.role === "staff" && <Counter state={state} submit={submit} ticket={selected}/>}
        {state.user.role === "staff" && <Operations state={state} submit={submit} ticket={selected}/>}
        {state.user.role === "admin" && <Permissions state={state} submit={submit} token={token}/>}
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
        {state.user.role !== "driver" && <Reports state={state} submit={submit} report={report}/>}
      </>}
    </fieldset>
  </>
}
