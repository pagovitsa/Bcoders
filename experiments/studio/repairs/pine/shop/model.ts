import { useEffect, useRef, useState } from 'react'

type Lamp = {
  name: string
  category: 'table' | 'hang'
  base: number
  stock: [number, number]
}

export const lamps: Lamp[] = [
  { name: 'Αψίδα', category: 'table', base: 8950, stock: [2, 1] },
  { name: 'Κώνος', category: 'hang', base: 12400, stock: [1, 0] },
  { name: 'Ίριδα', category: 'table', base: 9900, stock: [3, 2] },
  { name: 'Θόλος', category: 'hang', base: 15950, stock: [2, 2] },
  { name: 'Κυψέλη', category: 'table', base: 6750, stock: [0, 2] },
  { name: 'Τροχιά', category: 'hang', base: 21000, stock: [1, 1] },
]

const currency = new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' })
export const euros = (cents: number) => currency.format(cents / 100)
export const price = (i: number, v: number) => lamps[i].base + v * 1250

// Two adjacent quantities per design, in the catalogue's original order.
const storageKey = 'pine-nima-v1'
const limits = lamps.flatMap(lamp => lamp.stock)
const empty = limits.map(() => 0)

function validCart(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === limits.length &&
    value.every((qty, index) => Number.isInteger(qty) && qty >= 0 && qty <= limits[index])
}

export function useBasket() {
  const [cart, setCart] = useState({ units: empty, edited: false })
  const [warning, setWarning] = useState('')
  const readFailed = useRef(false)

  useEffect(() => {
    if (readFailed.current) return
    let saved: string | null
    try {
      saved = localStorage.getItem(storageKey)
    } catch {
      readFailed.current = true
      setWarning('Δεν ήταν δυνατή η ανάκτηση του καλαθιού. Οι αλλαγές σας δεν θα αποθηκευτούν και θα χαθούν αν ανανεώσετε τη σελίδα.')
      return
    }
    try {
      if (saved === null) return
      const units: unknown = JSON.parse(saved)
      if (!validCart(units)) {
        setWarning('Τα αποθηκευμένα τεμάχια δεν είναι έγκυρα. Ξεκινάτε με άδειο καλάθι.')
        return
      }
      setCart(current => current.edited ? current : { units, edited: false })
    } catch {
      setWarning('Δεν ήταν δυνατή η ανάκτηση του καλαθιού. Μπορείτε να ξεκινήσετε με άδειο καλάθι.')
    }
  }, [])

  useEffect(() => {
    if (!cart.edited || readFailed.current) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(cart.units))
      setWarning('')
    } catch {
      setWarning('Το καλάθι άλλαξε, αλλά δεν αποθηκεύτηκε. Η αλλαγή θα χαθεί αν ανανεώσετε τη σελίδα.')
    }
  }, [cart])

  function adjust(i: number, v: number, delta: 1 | -1) {
    const index = 2 * i + v
    setCart(current => {
      const next = current.units[index] + delta
      if (next < 0 || next > limits[index]) return current
      const units = current.units.slice()
      units[index] = next
      return { units, edited: true }
    })
  }

  const quantity = (i: number, v: number) => cart.units[2 * i + v]
  const lines = cart.units.flatMap((qty, index) =>
    qty ? [{ i: Math.floor(index / 2), v: index % 2, qty }] : [])
  const count = lines.reduce((sum, line) => sum + line.qty, 0)
  const subtotal = lines.reduce((sum, { i, v, qty }) => sum + price(i, v) * qty, 0)
  const shipping = subtotal > 0 && subtotal < 15000 ? 500 : 0
  return { quantity, adjust, lines, count, subtotal, shipping, total: subtotal + shipping, warning }
}
