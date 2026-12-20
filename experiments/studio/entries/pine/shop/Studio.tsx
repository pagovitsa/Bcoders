'use client'

import { useState } from 'react'
import { Lamp, Scale } from './Lamp'
import { lamps, price, euros, useBasket } from './model'

type Basket = ReturnType<typeof useBasket>
const categories = [['all', 'Όλα'], ['table', 'Επιτραπέζια'], ['hang', 'Κρεμαστά']] as const
const finishes = ['Φυσικό', 'Μαύρο']

function fold(text: string) {
  return text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ')
}

function Masthead({ count, total }: Basket) {
  return <header lang="el">
    <div className="wrap between">
      <h1>
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M24 1v10C24 22 4 22 4 33s40 11 40 0S24 22 24 11" />
          <path d="M24 11c0 12-13 13-13 22s26 9 26 0-13-10-13-22Zm0 0c0 12-6 14-6 22s12 8 12 0-6-10-6-22Z" />
          <circle cx="24" cy="33" r="3" fill="currentColor" />
        </svg>
        Νήμα
      </h1>
      <span className="postage">Δωρεάν μεταφορικά από {euros(15000)}</span>
      <a href="#basket" className="summary" aria-live="polite" aria-atomic="true">
        <svg width="22" height="24" viewBox="0 0 22 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M3 7h16l1.5 15h-19ZM7 10V6a4 4 0 0 1 8 0v4" />
        </svg>
        <span>Καλάθι (<span data-testid="count" data-value={count}>{count}</span>)</span>
        <strong data-testid="total" data-cents={total}>{euros(total)}</strong>
      </a>
    </div>
  </header>
}

function Product({ i, v, select, basket }: {
  i: number, v: number, select: (next: number) => void, basket: Basket
}) {
  const { name, category, stock } = lamps[i]
  const left = stock[v] - basket.quantity(i, v)
  const status = stock[v] === 0 ? 'Εξαντλήθηκε' : left === 0 ? 'Όλα στο καλάθι'
    : left === 1 ? 'Απομένει 1' : `Απομένουν ${left}`
  return <article data-testid={`item-${i}`} aria-label={name}>
    <Lamp index={i} finish={v} />
    <div className="between details">
      <span className="category">0{i + 1}  /  {category === 'table' ? 'Επιτραπέζιο' : 'Κρεμαστό'}</span>
      <span className={left ? 'available' : 'limit'} id={`stock-${i}`} aria-live="polite">{status}</span>
    </div>
    <div className="between title">
      <h3>{name}</h3>
      <span>{euros(price(i, v))}</span>
    </div>
    <div className="between actions">
      <div className="materials" data-lamp={i} role="group" aria-label={`Φινίρισμα για ${name}`}>
        {finishes.map((finish, n) =>
          <button key={n} data-testid={`v-${i}-${n}`} aria-pressed={v === n} onClick={() => select(n)}>
            <span className={n ? 'black' : 'natural'} />{finish}
          </button>)}
      </div>
      <button className="add" data-testid={`add-${i}`} disabled={left <= 0}
        aria-label={`Προσθήκη στο καλάθι, ${name}, ${finishes[v]}`} aria-describedby={`stock-${i}`}
        onClick={() => basket.adjust(i, v, 1)}>
        <span aria-hidden="true">+</span> Προσθήκη
      </button>
    </div>
  </article>
}

function Cart({ lines, subtotal, shipping, total, adjust }: Basket) {
  return <section className="cart" aria-labelledby="basket">
    <div className="between">
      <h2 id="basket" tabIndex={-1}>Καλάθι</h2>
      <a href="#collection">Στη συλλογή ↑</a>
    </div>
    <div className="invoice">
      <div>
        {lines.length === 0 && <p>Το καλάθι είναι άδειο.</p>}
        {lines.map(({ i, v, qty }) => {
          const label = `${lamps[i].name} · ${finishes[v]}`
          const key = `${i}-${v}`
          const full = qty >= lamps[i].stock[v]
          return <div key={key} className="line">
            <div className="thumbnail"><Lamp index={i} finish={v} /></div>
            <div>
              <strong>{label}</strong>
              <p>{euros(price(i, v))} ανά τεμάχιο{full && ' · Στο όριο'}</p>
            </div>
            <div className="stepper">
              <button data-testid={`minus-${key}`} aria-label={`${qty === 1 ? 'Αφαίρεση' : 'Μείωση ποσότητας'}, ${label}`}
                onClick={() => adjust(i, v, -1)}>−</button>
              <span data-testid={`qty-${key}`} data-value={qty}>{qty}</span>
              <button data-testid={`plus-${key}`} aria-label={`Αύξηση ποσότητας, ${label}`} disabled={full}
                onClick={() => adjust(i, v, 1)}>+</button>
            </div>
            <strong>{euros(qty * price(i, v))}</strong>
          </div>
        })}
      </div>
      <div className="receipt">
        <p className="between">Προϊόντα <span>{euros(subtotal)}</span></p>
        <p className="between">Μεταφορικά <span>{euros(shipping)}</span></p>
        <p className="between">Σύνολο <strong>{euros(total)}</strong></p>
        <small>Δωρεάν μεταφορικά από {euros(15000)}</small>
      </div>
    </div>
    <p className="local">Δοκιμαστική συλλογή με εικονικά προϊόντα. Το καλάθι λειτουργεί μόνο σε αυτή τη συσκευή.</p>
  </section>
}

export default function Studio() {
  const basket = useBasket()
  const [choices, setChoices] = useState<number[]>(() => lamps.map(() => 0))
  const [category, setCategory] = useState<(typeof categories)[number][0]>('all')
  const [query, setQuery] = useState('')
  const [compare, setCompare] = useState(false)
  const search = fold(query)
  const matches = lamps.map((lamp, i) => ({ ...lamp, i })).filter(lamp =>
    (category === 'all' || lamp.category === category) && fold(lamp.name).includes(search))

  function clear() {
    setQuery('')
    setCategory('all')
  }

  return <>
    <Masthead {...basket} />
    <main className="wrap" lang="el">
      {basket.warning && <p role="alert">{basket.warning}</p>}
      <div className="between collection">
        <h2 id="collection" tabIndex={-1}>Φωτιστικά<sup aria-live="polite">0{matches.length}</sup></h2>
        <button className="compare" data-testid="bonus" aria-pressed={compare}
          aria-expanded={compare} onClick={() => setCompare(!compare)}>
          <svg width="22" height="20" viewBox="0 0 22 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M0 18h22M3 18V8h5v10m5 0V2h5v16" />
          </svg>
          Σύγκριση ύψους
        </button>
      </div>
      {compare && <section data-testid="benefit" className="scale">
        <p>Τα έξι φωτιστικά στην ίδια κλίμακα, με τα φινιρίσματα που επιλέξατε. Το ύψος αφορά το σώμα χωρίς τα καλώδια ανάρτησης.</p>
        <Scale finishes={choices} />
      </section>}
      <div className="between filters">
        <div className="types" role="group" aria-label="Τύπος φωτιστικού">
          {categories.map(([key, text]) =>
            <button key={key} data-testid={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{text}</button>)}
        </div>
        <div className="search">
          <label>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="8" cy="8" r="6" /><path d="m12 12 6 6" />
            </svg>
            <input data-testid="search" type="search" value={query} onChange={event => setQuery(event.target.value)}
              placeholder="Αναζήτηση με όνομα" aria-label="Αναζήτηση με όνομα" />
          </label>
          <button data-testid="clear" onClick={clear} aria-label="Καθαρισμός αναζήτησης και φίλτρων">Καθαρισμός</button>
        </div>
      </div>
      {matches.length === 0 && <p data-testid="empty" role="status">Δεν βρέθηκαν φωτιστικά. Δοκιμάστε άλλη λέξη ή καθαρίστε τα φίλτρα.</p>}
      <div className="catalog">
        {matches.map(({ i }) =>
          <Product key={i} i={i} v={choices[i]} basket={basket}
            select={next => setChoices(previous => previous.map((v, index) => index === i ? next : v))} />)}
      </div>
      <Cart {...basket} />
    </main>
  </>
}
