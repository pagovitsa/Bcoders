'use client'
import { useState, type FormEvent } from 'react'
import type { state } from '../lib/stock'

type Inventory = Awaited<ReturnType<typeof state>>
const products = new Map([['P1','Φακός'], ['P2','Μπαταρία']])
const locationName = (code: string) => 'Αποθήκη ' + code.toUpperCase()

export default function Desk({ initial }: { initial: Inventory | null }) {
  const [data, setData] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const manager = data?.user.role === 'manager'
  const operation = manager ? 'transfer' : 'reserve'

  async function send(path: string, fields: Record<string, unknown> = {}) {
    if (busy) return
    setBusy(true)
    setNotice('')
    setError('')
    let pending = ''
    try {
      if (path === 'transfer' || path === 'reserve') {
        fields.quantity = Number(fields.quantity)
        if (manager) fields.to = fields.from === 'a' ? 'b' : 'a'
        else fields.warehouse = data?.user.warehouse
        pending = JSON.stringify([data?.user.id, path, fields])
        const key = sessionStorage.getItem(pending) ?? crypto.randomUUID()
        sessionStorage.setItem(pending, key)
        fields.key = key
      }
      if (path !== 'state') {
        const response = await fetch('/api/' + path, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields)
        })
        const result = await response.json()
        if (response.status === 401 || path === 'logout') {
          setData(null)
          if (!response.ok) setError(result.error)
          return
        }
        if (!response.ok) setError(result.error)
        else {
          if (pending) sessionStorage.removeItem(pending)
          if (path !== 'login') setNotice('Η κίνηση καταχωρίστηκε.')
        }
      }
      const fresh = await fetch('/api/state', { cache: 'no-store' })
      if (fresh.status === 401) setData(null)
      else if (fresh.ok) setData(await fresh.json())
      else setError('Η ενημέρωση απέτυχε.')
    } catch {
      setError('Η σύνδεση διακόπηκε. Ελέγξτε τις κινήσεις με Ανανέωση.')
    } finally { setBusy(false) }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void send(event.currentTarget.id, Object.fromEntries(new FormData(event.currentTarget)))
  }

  return <main aria-busy={busy}>
    <header><strong>Ράφι</strong>{data && <button className="plain" disabled={busy}
      onClick={() => send('logout')}>Έξοδος</button>}</header>
    <div role="alert">{error}</div><div role="status">{notice}</div>
    {!data ? <form id="login" onSubmit={submit}>
      <h1>Σύνδεση</h1>
      <label>Χρήστης<input name="username" required autoComplete="username"/></label>
      <label>Κωδικός<input name="password" type="password" required autoComplete="current-password"/></label>
      <button disabled={busy}>Σύνδεση</button>
    </form> : <>
      <p>{data.user.username} · {manager ? 'Διαχείριση' : locationName(data.user.warehouse!)}</p>
      <div className="heading"><h1>Διαθέσιμα</h1>
        <button className="plain" disabled={busy} onClick={() => send('state')}>Ανανέωση</button>
      </div>
      <div className="stock">{data.stock.map(item => <article key={item.warehouse + item.sku}>
        <small>{locationName(item.warehouse)} · {item.sku}</small>
        <div>{products.get(item.sku)}</div>
        <b data-stock={item.warehouse + '-' + item.sku}>{item.available}</b> τεμ.
      </article>)}</div>
      <form id={operation} onSubmit={submit}>
        <h2>{manager ? 'Μεταφορά' : 'Νέα δέσμευση'}</h2>
        {manager && <label>Διαδρομή<select name="from">
          <option value="a">Από A προς B</option><option value="b">Από B προς A</option>
        </select></label>}
        <label>Προϊόν<select name="sku">{Array.from(products, ([sku,name]) =>
          <option key={sku} value={sku}>{sku} · {name}</option>)}</select></label>
        <label>Τεμάχια<input type="number" name="quantity" defaultValue="1" min="1" max="10000" required/></label>
        <button disabled={busy}>{manager ? 'Μεταφορά' : 'Δέσμευση'}</button>
      </form>
      <h2>Δεσμεύσεις</h2>
      {!data.reservations.length && <p>Δεν υπάρχουν δεσμεύσεις.</p>}
      {data.reservations.map(row => <div className="row" data-reservation={row.id} key={row.id}>
        <span>{locationName(row.warehouse)} · {row.sku} × {row.quantity}</span>
        {row.returned ? 'Επιστράφηκε' : manager ? 'Σε δέσμευση' :
          <button disabled={busy} onClick={() => send('return', { id: row.id })}>Επιστροφή</button>}
      </div>)}
      {manager && <><h2>Μεταφορές</h2>{data.transfers.length ? data.transfers.map(row =>
        <div className="row" key={row.id}>{locationName(row.from)} → {locationName(row.to)} · {row.sku} × {row.quantity}</div>
      ) : <p>Δεν υπάρχουν μεταφορές.</p>}</>}
    </>}
  </main>
}
