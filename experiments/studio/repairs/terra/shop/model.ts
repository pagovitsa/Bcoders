import { useLayoutEffect, useRef, useState } from 'react'

type Product = {
  name: string
  category: 'table' | 'hang'
  base: number
  stock: [number, number]
}

export const products: Product[] = [
  { name: 'Αψίδα', category: 'table', base: 8950, stock: [2, 1] },
  { name: 'Κώνος', category: 'hang', base: 12400, stock: [1, 0] },
  { name: 'Ίριδα', category: 'table', base: 9900, stock: [3, 2] },
  { name: 'Θόλος', category: 'hang', base: 15950, stock: [2, 2] },
  { name: 'Κυψέλη', category: 'table', base: 6750, stock: [0, 2] },
  { name: 'Τροχιά', category: 'hang', base: 21000, stock: [1, 1] },
]

const euros = new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' })
export const money = (cents: number) => euros.format(cents / 100)
export const price = (i: number, variant: number) => products[i].base + variant * 1250

// Each product occupies two positions in catalogue order, natural then black.
const key = 'terra.shop.v1'
const limits = products.flatMap(product => product.stock)
const empty = limits.map(() => 0)

function validUnits(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === limits.length &&
    value.every((count, i) => Number.isInteger(count) && count >= 0 && count <= limits[i])
}

export function useCart() {
  const [{ units, changed }, setCart] = useState({ units: empty, changed: false })
  const [warning, setWarning] = useState('')
  const readFailed = useRef(false)

  useLayoutEffect(() => {
    if (readFailed.current) return
    try {
      const raw = window.localStorage.getItem(key)
      if (raw === null) return
      const stored: unknown = raw.length <= 256 ? JSON.parse(raw) : null
      if (validUnits(stored)) {
        setCart({ units: stored, changed: false })
        return
      }
    } catch {
      // The session remains usable when the browser blocks storage or parsing fails.
    }
    readFailed.current = true
    setWarning('Δεν διαβάστηκε το αποθηκευμένο καλάθι. Ξεκινάτε με άδειο καλάθι και οι αλλαγές δεν θα αποθηκευτούν.')
  }, [])

  useLayoutEffect(() => {
    if (!changed || readFailed.current) return
    try {
      window.localStorage.setItem(key, JSON.stringify(units))
      setWarning('')
    } catch {
      setWarning('Το καλάθι άλλαξε μόνο σε αυτή τη σελίδα. Η αλλαγή δεν αποθηκεύτηκε.')
    }
  }, [units, changed])

  function change(i: number, variant: number, delta: 1 | -1) {
    const position = 2 * i + variant
    setCart(current => {
      const next = current.units.slice()
      next[position] += delta
      return validUnits(next) ? { units: next, changed: true } : current
    })
  }

  return { qty: (i: number, variant: number) => units[2 * i + variant], change, warning }
}
