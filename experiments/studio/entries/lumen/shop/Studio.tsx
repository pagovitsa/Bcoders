"use client"

import { useEffect, useRef, useState } from "react"
import { Lamp } from "./Lamp"

const filters = { all: "Όλα", table: "Επιτραπέζια", hang: "Κρεμαστά" }
const finishes = ["Φυσικό", "Μαύρο"]
const materials = ["Μελί ξύλο φράξου με ορείχαλκο", "Μαύρο ξύλο φράξου σε απόχρωση ανθρακί"]
const products = [
  { name: "Αψίδα", type: "table", base: 8950, stock: [2, 1], width: 34, height: 46 },
  { name: "Κώνος", type: "hang", base: 12400, stock: [1, 0], width: 32, height: 28 },
  { name: "Ίριδα", type: "table", base: 9900, stock: [3, 2], width: 40, height: 36 },
  { name: "Θόλος", type: "hang", base: 15950, stock: [2, 2], width: 54, height: 27 },
  { name: "Κυψέλη", type: "table", base: 6750, stock: [0, 2], width: 24, height: 30 },
  { name: "Τροχιά", type: "hang", base: 21000, stock: [1, 1], width: 60, height: 38 },
].map((product, index) => ({ ...product, index }))
type Product = (typeof products)[number]

const variants = products.flatMap(product =>
  finishes.map((finish, v) => ({
    id: `${product.index}-${v}`,
    name: product.name,
    finish,
    cents: product.base + v * 1250,
    stock: product.stock[v],
  }))
)
const key = "lumen-shop-v1"
const empty = variants.map(() => 0)
type Cart = { counts: number[], changed: boolean }
type Change = (slot: number, step: 1 | -1) => void

function readCounts(raw: string | null): number[] {
  if (!raw) return empty
  try {
    const data: unknown = JSON.parse(raw)
    if (Array.isArray(data) && data.length === variants.length &&
      data.every((n, i) => Number.isInteger(n) && n >= 0 && n <= variants[i].stock)) {
      return data
    }
  } catch {
    return empty
  }
  return empty
}

function money(cents: number) {
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")} €`
}

function normalize(text: string) {
  return text.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ς/g, "σ")
}

function compareWidths(items: Product[]) {
  if (!items.length) return "Άλλαξε τα φίλτρα για να δεις τις διαστάσεις."
  if (items.length === 1) return `${items[0].name} · πλάτος ${items[0].width} εκ. Εμφάνισε κι άλλα σχέδια για σύγκριση.`
  const widths = items.map(item => item.width)
  const max = Math.max(...widths)
  const min = Math.min(...widths)
  if (min === max) return `Όλα έχουν πλάτος ${max} εκ.`
  const names = (width: number) => items.filter(item => item.width === width).map(item => item.name).join(", ")
  return `${names(max)} (${max} εκ.) και ${names(min)} (${min} εκ.) · διαφορά πλάτους ${max - min} εκ.`
}

function Receipt({ counts, change, error }: { counts: number[], change: Change, error: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const subtotal = counts.reduce((sum, qty, slot) => sum + qty * variants[slot].cents, 0)
  const shipping = subtotal > 0 && subtotal < 15000 ? 500 : 0
  const total = subtotal + shipping

  return (
    <aside className="receipt" id="basket" tabIndex={-1} aria-labelledby="basket-title">
      <h2 id="basket-title" tabIndex={-1} ref={heading}>Το καλάθι σου</h2>
      {subtotal === 0 ? <p className="empty-cart">Το καλάθι σου είναι άδειο.</p> : (
        <ul className="lines">
          {counts.map((qty, slot) => {
            if (!qty) return null
            const { id, name, finish, stock, cents } = variants[slot]
            const label = `${name}, ${finish}`
            return (
              <li className="line" key={id}>
                <div className="line-info">
                  <strong>{name}</strong>
                  <span>{finish} · {money(cents)} / τεμ.</span>
                </div>
                <div className="stepper" role="group" aria-label={`Ποσότητα για ${label}`}>
                  <button data-testid={`minus-${id}`}
                    aria-label={`${qty === 1 ? "Αφαίρεση" : "Μείωση ποσότητας"} για ${label}`}
                    onClick={() => {
                      if (qty === 1) heading.current?.focus({ preventScroll: true })
                      change(slot, -1)
                    }}>−</button>
                  <span data-testid={`qty-${id}`} data-value={qty}>{qty}</span>
                  <button data-testid={`plus-${id}`} aria-label={`Αύξηση ποσότητας για ${label}`}
                    disabled={qty >= stock} onClick={() => change(slot, 1)}>+</button>
                </div>
                <strong className="line-sum">{money(qty * cents)}</strong>
              </li>
            )
          })}
        </ul>
      )}
      <dl className="totals">
        <div><dt>Υποσύνολο</dt><dd>{money(subtotal)}</dd></div>
        <div><dt>Μεταφορικά</dt><dd>{money(shipping)}</dd></div>
        <div className="grand" aria-live="polite" aria-atomic="true">
          <dt>Σύνολο</dt><dd data-testid="total" data-cents={total}>{money(total)}</dd>
        </div>
      </dl>
      <p className="shipping">
        {subtotal === 0 ? "Δωρεάν μεταφορικά από 150,00 €." :
          shipping ? `Άλλα ${money(15000 - subtotal)} για δωρεάν μεταφορικά.` : "Δωρεάν μεταφορικά."}
      </p>
      {error && <p role="status">Οι αλλαγές στο καλάθι ισχύουν μόνο μέχρι την ανανέωση της σελίδας.</p>}
    </aside>
  )
}

export default function Studio() {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const [scale, setScale] = useState(false)
  const [selected, setSelected] = useState(() => products.map(() => 0))
  const [cart, setCart] = useState<Cart | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let counts = empty
    try {
      counts = readCounts(localStorage.getItem(key))
    } catch {
      setError(true)
    }
    setCart({ counts, changed: false })
  }, [])

  useEffect(() => {
    if (!cart?.changed || error) return
    try {
      localStorage.setItem(key, JSON.stringify(cart.counts))
    } catch {
      setError(true)
    }
  }, [cart, error])

  const change: Change = (slot, step) => {
    setCart(current => {
      if (!current || !variants[slot]) return current
      const next = current.counts[slot] + step
      if (next < 0 || next > variants[slot].stock) return current
      const counts = current.counts.slice()
      counts[slot] = next
      return { counts, changed: true }
    })
  }

  const counts = cart?.counts ?? empty
  const count = counts.reduce((total, qty) => total + qty, 0)
  const search = normalize(query)
  const visible = products.filter(item =>
    (filter === "all" || item.type === filter) && normalize(item.name).includes(search)
  )

  return (
    <div className="shop" lang="el">
      <header className="masthead">
        <h1 className="wordmark">
          <svg width="40" height="44" viewBox="0 0 40 44" fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 2v10C10 12 4 21 4 31h32c0-10-6-19-16-19Z" />
            <path d="M11 31c0-10 5-19 9-19s9 9 9 19M20 12v19m-6 0a6 6 0 0 0 12 0" />
          </svg>
          Νήμα
        </h1>
        <a className="basket-link" href="#basket" aria-live="polite" aria-atomic="true">
          Καλάθι <span data-testid="count" data-value={count}>{count}</span>
        </a>
      </header>
      <div className="toolbar">
        <div className="filters" role="group" aria-label="Τύπος φωτιστικού">
          {Object.entries(filters).map(([id, label]) => (
            <button key={id} data-testid={id} aria-pressed={filter === id}
              onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
        <label className="search">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor"
            strokeWidth="1.5" aria-hidden="true">
            <circle cx="8" cy="8" r="6" /><path d="m12.5 12.5 5 5" />
          </svg>
          <input type="search" data-testid="search" aria-label="Αναζήτηση με όνομα"
            placeholder="Αναζήτηση με όνομα" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <button className="clear" data-testid="clear" onClick={() => {
          setQuery("")
          setFilter("all")
        }}>Καθαρισμός</button>
        <button className="scale" data-testid="bonus" aria-pressed={scale} onClick={() => setScale(value => !value)}>
          <svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor"
            strokeWidth="1.4" aria-hidden="true">
            <path d="M1 3h20v10H1zM5 3v4m4-4v6m4-6v4m4-4v6" />
          </svg>
          Κοινή κλίμακα
        </button>
      </div>
      {scale && (
        <div className="comparison" data-testid="benefit" role="status">
          <strong>{compareWidths(visible)}</strong>
          <span>Ίδια κλίμακα για όλα τα σχέδια. Πλάτος × ύψος χωρίς το καλώδιο.</span>
        </div>
      )}
      <div className="showroom">
        <section className="catalogue" aria-label="Φωτιστικά">
          {!visible.length && <p className="empty" data-testid="empty" role="status">
            Δεν βρέθηκαν φωτιστικά. Δοκίμασε άλλη λέξη ή καθάρισε τα φίλτρα.
          </p>}
          {visible.map(({ index: i, name, type, width, height }) => {
            const v = selected[i]
            const slot = i * 2 + v
            const { stock, cents, finish } = variants[slot]
            const left = stock - counts[slot]
            return (
              <article className="product" key={i} data-testid={`item-${i}`} aria-labelledby={`name-${i}`}>
                <div className="art" role="img" aria-label={`${name} · ${materials[v]}`}>
                  <Lamp index={i} black={v === 1} scale={scale} />
                </div>
                <div className="details">
                  <div className="product-info">
                    <h2 id={`name-${i}`}>{name}</h2>
                    <span className="price" aria-live="polite">{money(cents)}</span>
                  </div>
                  <div className="specs">
                    <span>{type === "table" ? "Επιτραπέζιο" : "Κρεμαστό"}</span>
                    {scale && <span className="size">{width} × {height} εκ.</span>}
                  </div>
                  <div className="finishes" role="group" aria-label={`Φινίρισμα για ${name}`}>
                    {finishes.map((label, choice) => (
                      <button key={choice} data-testid={`v-${i}-${choice}`} title={materials[choice]}
                        aria-pressed={v === choice}
                        onClick={() => setSelected(current => current.map((value, j) => j === i ? choice : value))}>
                        <span className={choice ? "swatch black" : "swatch natural"} aria-hidden="true" />
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="purchase">
                    <span className="stock" role="status">
                      {!stock ? "Εξαντλήθηκε" : !left ? "Όλα στο καλάθι" :
                        left === 1 ? "1 διαθέσιμο" : `${left} διαθέσιμα`}
                    </span>
                    <button className="add" data-testid={`add-${i}`} disabled={!cart || left <= 0}
                      aria-label={`Προσθήκη στο καλάθι, ${name}, ${finish}`} onClick={() => change(slot, 1)}>
                      Προσθήκη <span aria-hidden="true">+</span>
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </section>
        <Receipt counts={counts} change={change} error={error} />
      </div>
    </div>
  )
}
