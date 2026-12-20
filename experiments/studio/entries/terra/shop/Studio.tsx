'use client'

import { memo, useState } from 'react'
import { products, money, price, useCart } from './model'
import { Lamp, direction } from './Lamp'

const Portrait = memo(Lamp)
const finishes = ['Φυσικό', 'Μαύρο']
const categories = { all: 'Όλα', table: 'Επιτραπέζια', hang: 'Κρεμαστά' }
const kinds = { table: 'ΕΠΙΤΡΑΠΕΖΙΟ', hang: 'ΚΡΕΜΑΣΤΟ' }

function normalize(text: string) {
  return text.trim().normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
}

export default function Studio() {
  const { qty, change, warning } = useCart()
  const [selected, setSelected] = useState(() => products.map(() => 0))
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [night, setNight] = useState(false)

  const lines = products.flatMap((product, i) =>
    finishes.map((finish, v) => ({
      i, v, finish, product, units: qty(i, v), cost: price(i, v)
    }))
  ).filter(line => line.units > 0)
  const count = lines.reduce((sum, line) => sum + line.units, 0)
  const subtotal = lines.reduce((sum, line) => sum + line.units * line.cost, 0)
  const shipping = subtotal > 0 && subtotal < 15000 ? 500 : 0
  const total = subtotal + shipping

  const needle = normalize(query)
  const visible = products.map((product, i) => ({ ...product, i })).filter(product =>
    (category === 'all' || category === product.category) && normalize(product.name).includes(needle)
  )

  return (
    <main className="nima" lang="el">
      <header className="mast">
        <h1>
          <svg className="symbol" viewBox="0 0 42 48" aria-hidden="true">
            <path d="M21 1v10M3 29a18 18 0 0 1 36 0ZM13 29c0-10 3-18 8-18s8 8 8 18M16 29a5 5 0 1 0 10 0M21 39v6m-10-9-4 5m24-5 4 5" />
          </svg>
          Νήμα
          <small>ΦΩΤΙΣΤΙΚΑ</small>
        </h1>
        <a href="#basket" className="bag" aria-live="polite">
          <svg className="symbol" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4.5 7h15L21 22H3ZM8 10V6a4 4 0 0 1 8 0v4" />
          </svg>
          <span>Καλάθι (<span data-testid="count" data-value={count}>{count}</span>)</span>
          <strong data-testid="total" data-cents={total}>{money(total)}</strong>
        </a>
      </header>
      {warning && <p className="warning" role="status">{warning}</p>}

      <div className="tools" id="collection" tabIndex={-1}>
        <div className="filters" role="group" aria-label="Τύπος φωτιστικού">
          {Object.entries(categories).map(([key, text]) => (
            <button key={key} data-testid={key} aria-pressed={category === key}
              onClick={() => setCategory(key)}>{text}</button>
          ))}
        </div>
        <label className="find">
          <svg className="symbol" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
          <input type="search" data-testid="search" aria-label="Αναζήτηση με όνομα"
            placeholder="Αναζήτηση" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <button className="reset" data-testid="clear" onClick={() => {
          setQuery('')
          setCategory('all')
        }}>Καθαρισμός</button>
        <button className="trial" data-testid="bonus" aria-pressed={night}
          onClick={() => setNight(on => !on)}>
          <svg className="symbol" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z" />
          </svg>
          Βραδινή δοκιμή
        </button>
      </div>
      {night && (
        <p data-testid="benefit" className="benefit" role="status">
          <b>Με αναμμένα φώτα</b>
          {visible.length === 1
            ? `${visible[0].name} · ${direction(visible[0].i)}.`
            : 'Συγκρίνετε πού πέφτει η δέσμη και πόσο απλώνεται το φως.'}
          {' '}Οι εικόνες είναι ενδεικτικές.
        </p>
      )}
      {!visible.length && (
        <p data-testid="empty" role="status" className="empty">
          Δεν βρέθηκαν φωτιστικά. Δοκιμάστε άλλο όνομα ή πατήστε «Καθαρισμός».
        </p>
      )}

      <section id="catalog" className="catalog" aria-label="Συλλογή φωτιστικών">
        {visible.map(({ i, name, category, stock }) => {
          const variant = selected[i]
          const inCart = qty(i, variant)
          const left = stock[variant] - inCart
          const label = `${name} · ${finishes[variant]}`
          return (
            <article key={i} data-testid={`item-${i}`}>
              <div className="scene">
                <Portrait index={i} black={variant === 1} night={night} />
              </div>
              <div className="kind">0{i + 1} &nbsp; / &nbsp; {kinds[category]}</div>
              {night && <p className="direction">{direction(i)}</p>}
              <div className="caption">
                <h2>{name}</h2>
                <strong>{money(price(i, variant))}</strong>
              </div>
              <div className="finishes" role="group" aria-label={`Φινίρισμα για ${name}`}>
                {finishes.map((finish, v) => (
                  <button key={v} data-testid={`v-${i}-${v}`} aria-pressed={variant === v}
                    onClick={() => setSelected(current => current.map((a, j) => i === j ? v : a))}>
                    <span className={v ? 'black' : 'natural'} aria-hidden="true" />
                    {finish}
                  </button>
                ))}
              </div>
              <div className="purchase">
                <span role="status">
                  {inCart > 0 && <b>{inCart} στο καλάθι</b>}
                  {!stock[variant] ? 'Εξαντλήθηκε' : !left ? 'Στο όριο' :
                    left === 1 ? '1 διαθέσιμο' : `${left} διαθέσιμα`}
                </span>
                <button data-testid={`add-${i}`} disabled={left <= 0}
                  aria-label={`Προσθήκη στο καλάθι · ${label}`} onClick={() => change(i, variant, 1)}>
                  <span aria-hidden="true">+</span> Προσθήκη
                </button>
              </div>
            </article>
          )
        })}
      </section>

      <section id="basket" aria-labelledby="cart-title" tabIndex={-1}>
        <div>
          <h2 id="cart-title">Το καλάθι σας</h2>
          {!lines.length && <p>Το καλάθι σας είναι άδειο.</p>}
          {lines.map(({ i, v, finish, product, units, cost }) => {
            const label = `${product.name} · ${finish}`
            return (
              <div className="line" key={label}>
                <div><b>{label}</b><br />{money(cost)} ανά τεμάχιο</div>
                <div className="step">
                  <button data-testid={`minus-${i}-${v}`} onClick={() => change(i, v, -1)}
                    aria-label={`${units === 1 ? 'Αφαίρεση' : 'Μείωση'} · ${label}`}>−</button>
                  <span data-testid={`qty-${i}-${v}`} data-value={units}>{units}</span>
                  <button data-testid={`plus-${i}-${v}`} disabled={units >= product.stock[v]}
                    aria-label={`Αύξηση · ${label}`} onClick={() => change(i, v, 1)}>+</button>
                </div>
                <strong>{money(cost * units)}</strong>
              </div>
            )
          })}
          <a href="#collection">Επιστροφή στη συλλογή ↑</a>
        </div>
        <div className="summary">
          <dl>
            <div><dt>Υποσύνολο</dt><dd>{money(subtotal)}</dd></div>
            <div><dt>Μεταφορικά</dt><dd>{money(shipping)}</dd></div>
            <div><dt>Σύνολο</dt><dd>{money(total)}</dd></div>
          </dl>
          <p>{shipping > 0
            ? `Άλλα ${money(15000 - subtotal)} για δωρεάν μεταφορικά.`
            : `Δωρεάν μεταφορικά από ${money(15000)}.`}</p>
          <p>Τοπική προσομοίωση καλαθιού</p>
        </div>
      </section>
    </main>
  )
}
