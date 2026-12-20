'use client'

import { useEffect, useState } from 'react'
import Lamp from './Lamp'
import Room from './Room'

const models = [
  { name: 'Αψίδα', type: 'table', price: 8950, stock: [2, 1] },
  { name: 'Κώνος', type: 'hang', price: 12400, stock: [1, 0] },
  { name: 'Ίριδα', type: 'table', price: 9900, stock: [3, 2] },
  { name: 'Θόλος', type: 'hang', price: 15950, stock: [2, 2] },
  { name: 'Κυψέλη', type: 'table', price: 6750, stock: [0, 2] },
  { name: 'Τροχιά', type: 'hang', price: 21000, stock: [1, 1] },
]
const categories = { all: 'Όλα', table: 'Επιτραπέζια', hang: 'Κρεμαστά' }
const finishes = ['Φυσικό', 'Μαύρο']
const stock = models.flatMap(lamp => lamp.stock)
const blank = stock.map(() => 0)
const storageKey = 'onyx.shop.v1'
const money = (cents: number) => (cents / 100).toFixed(2).replace('.', ',') + ' €'
const fold = (s: string) => s.trim().normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()

function useBasket() {
  const [lines, setLines] = useState<number[] | null>(null)
  const [edited, setEdited] = useState(false)
  const [offline, setOffline] = useState(false)
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(storageKey)
    } catch {
      setOffline(true)
    }
    try {
      const data: unknown = raw && JSON.parse(raw)
      const valid = Array.isArray(data) && data.length === stock.length &&
        data.every((n, k) => Number.isInteger(n) && n >= 0 && n <= stock[k])
      setInvalid(raw !== null && !valid)
      setLines(valid ? data : blank)
    } catch {
      setInvalid(true)
      setLines(blank)
    }
  }, [])

  useEffect(() => {
    if (!edited || offline || !lines) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(lines))
    } catch {
      setOffline(true)
    }
  }, [edited, offline, lines])

  function change(index: number, step: number) {
    setLines(current => {
      if (!current) return current
      const next = current[index] + step
      if (next < 0 || next > stock[index]) return current
      return current.map((n, k) => k === index ? next : n)
    })
    setEdited(true)
  }
  const warning = offline ? 'Το καλάθι λειτουργεί χωρίς αποθήκευση αλλαγών.'
    : invalid && !edited ? 'Το αποθηκευμένο καλάθι δεν ήταν έγκυρο. Η επόμενη προσθήκη θα ξεκινήσει νέο καλάθι.'
    : ''
  return { qty: lines ?? blank, ready: lines !== null, change, warning }
}

export default function Studio() {
  const { qty, ready, change, warning } = useBasket()
  const [chosen, setChosen] = useState(models.map(() => 0))
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const options = models.flatMap(({ name, price }, model) =>
    finishes.map((_, finish) => {
      const k = model * 2 + finish
      return { model, finish, name, cents: price + finish * 1250, left: stock[k] - qty[k] }
    })
  )
  const count = qty.reduce((sum, n) => sum + n, 0)
  const subtotal = qty.reduce((sum, n, k) => sum + n * options[k].cents, 0)
  const shipping = subtotal > 0 && subtotal < 15000 ? 500 : 0
  const total = subtotal + shipping
  const query = fold(search)
  const visible = models.map(({ name, type }) =>
    (category === 'all' || category === type) && fold(name).includes(query)
  )
  const found = visible.filter(Boolean).length

  return (
    <main id="shop" lang="el">
      <header className="row mast">
        <h1>
          <svg width="37" height="44" viewBox="0 0 40 48" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M13 35C13 26 3 26 3 16a17 15 0 0 1 34 0c0 10-10 10-10 19Z" />
            <path d="M17 35C17 23 9 10 14 10s7 16 12 16 3-16 0-16-8 16-12 16-3-7-3-7M23 35l1-8M14 39h12m-10 4h8m-6 3h4" />
          </svg>
          Νήμα
        </h1>
        <span className="signature">Συλλογή φωτιστικών</span>
        <a href="#receipt" className="summary" aria-live="polite" aria-atomic="true">
          <span>Καλάθι <b data-testid="count" data-value={count}>{count}</b></span>
          <strong data-testid="total" data-cents={total}>{money(total)}</strong>
        </a>
      </header>
      {warning && <p role="alert">{warning}</p>}
      <div className="layout">
        <section aria-label="Φωτιστικά">
          <div className="tools">
            <div className="filters" role="group" aria-label="Κατηγορία">
              {Object.entries(categories).map(([id, label]) => (
                <button key={id} data-testid={id} aria-pressed={category === id}
                  onClick={() => setCategory(id)}>{label}</button>
              ))}
            </div>
            <label className="find">
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor"
                strokeWidth="1.6" aria-hidden="true">
                <circle cx="8" cy="8" r="6" /><path d="m13 13 5 5" />
              </svg>
              <input data-testid="search" type="search" value={search} aria-label="Αναζήτηση με όνομα"
                placeholder="Αναζήτηση" onChange={event => setSearch(event.target.value)} />
            </label>
            <button data-testid="clear" className="clear" onClick={() => {
              setSearch('')
              setCategory('all')
            }}>Εκκαθάριση</button>
          </div>
          <div className="chooser">
            <span role="status">{found} {found === 1 ? 'σχέδιο' : 'σχέδια'}</span>
            <Room options={options} />
          </div>
          {found === 0 && <p data-testid="empty">Δεν βρέθηκε φωτιστικό. Δοκιμάστε άλλη κατηγορία ή όνομα.</p>}
          <div className="lamps">
            {models.map(({ name, type }, i) => {
              if (!visible[i]) return null
              const v = chosen[i]
              const k = i * 2 + v
              const { cents, left } = options[k]
              return (
                <article key={i} data-testid={`item-${i}`}>
                  <div className="stage">
                    <Lamp model={i} finish={v} />
                    <span>0{i + 1} / {type === 'hang' ? 'Κρεμαστό' : 'Επιτραπέζιο'}</span>
                  </div>
                  <div className="row headline">
                    <h2>{name}</h2><strong>{money(cents)}</strong>
                  </div>
                  <div className="finishes" role="group" aria-label={'Φινίρισμα για ' + name}>
                    {finishes.map((label, j) => (
                      <button key={j} data-testid={`v-${i}-${j}`} aria-pressed={v === j}
                        onClick={() => setChosen(old => old.map((f, index) => index === i ? j : f))}>
                        <span className={j ? 'black' : 'wood'} />{label}
                      </button>
                    ))}
                  </div>
                  <div className="row order">
                    <span>{left ? `Διαθέσιμα · ${left}` : qty[k] ? 'Όλα στο καλάθι' : 'Εξαντλήθηκε'}</span>
                    <button className="add" data-testid={`add-${i}`} disabled={!ready || !left}
                      aria-label={`Προσθήκη στο καλάθι · ${name} · ${finishes[v]}`}
                      onClick={() => change(k, 1)}>+ Προσθήκη</button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
        <aside id="receipt" tabIndex={-1} aria-label="Ανάλυση καλαθιού">
          <h2>Το καλάθι σας</h2>
          {!count && <p>Επιλέξτε φινίρισμα και προσθέστε το πρώτο σας φωτιστικό.</p>}
          {options.map(({ model, finish, name, cents, left }, k) => {
            if (!qty[k]) return null
            const id = model + '-' + finish
            const title = name + ' · ' + finishes[finish]
            return (
              <div className="line" key={id}>
                <div className="row"><strong>{title}</strong>{money(cents * qty[k])}</div>
                <div className="row">
                  <span>{money(cents)} / τεμ.</span>
                  <div className="stepper">
                    <button data-testid={'minus-' + id} onClick={() => change(k, -1)}
                      aria-label={(qty[k] === 1 ? 'Αφαίρεση ' : 'Μείωση ') + title}>−</button>
                    <span data-testid={'qty-' + id} data-value={qty[k]}>{qty[k]}</span>
                    <button data-testid={'plus-' + id} disabled={!left} onClick={() => change(k, 1)}
                      aria-label={'Αύξηση ' + title}>+</button>
                  </div>
                </div>
              </div>
            )
          })}
          <div className="row"><span>Υποσύνολο</span>{money(subtotal)}</div>
          <div className="row"><span>Μεταφορικά</span>{money(shipping)}</div>
          <div className="row final"><span>Σύνολο</span>{money(total)}</div>
          <p>{shipping ? `Άλλα ${money(15000 - subtotal)} για δωρεάν αποστολή.` :
            count ? 'Η αποστολή είναι δωρεάν.' : 'Δωρεάν αποστολή από 150,00 €.'}</p>
          <p>Τοπική δοκιμή καλαθιού. Δεν πραγματοποιείται αγορά.</p>
          <a href="#shop">Επιστροφή στη συλλογή ↑</a>
        </aside>
      </div>
    </main>
  )
}
