import { useLayoutEffect, useRef, useState } from 'react'

type Booking = { slot: number, size: number }
const capacity = [4, 2, 0, 5]
const key = 'terra.book.v1'
const euros = new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' })
export const money = (cents: number) => euros.format(cents / 100)
export const cost = (size: number) => 2450 * size * (size >= 3 ? 90 : 100) / 100

function available(rows: Booking[]) {
  const left = capacity.slice()
  for (const { slot, size } of rows) left[slot] -= size
  return left
}

function validRow(value: unknown): value is Booking {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 2 ||
      !('slot' in value) || !('size' in value)) return false
  const { slot, size } = value
  return typeof slot === 'number' && Number.isInteger(slot) && slot >= 0 && slot < capacity.length &&
    typeof size === 'number' && Number.isInteger(size) && size >= 1 && size <= 4
}

function validList(value: unknown): value is Booking[] {
  return Array.isArray(value) && value.length <= capacity.reduce((sum, n) => sum + n, 0) &&
    value.every(validRow) && available(value).every(n => n >= 0)
}

export function useBookings() {
  const [{ rows, changed }, setBookings] = useState<{ rows: Booking[], changed: boolean }>({
    rows: [], changed: false
  })
  const [warning, setWarning] = useState('')
  const readFailed = useRef(false)

  useLayoutEffect(() => {
    if (readFailed.current) return
    try {
      const raw = window.localStorage.getItem(key)
      if (raw === null) return
      const stored: unknown = raw.length <= 1024 ? JSON.parse(raw) : null
      if (validList(stored)) {
        setBookings({ rows: stored, changed: false })
        return
      }
    } catch {
      // An unreadable list cannot safely release or consume any seats.
    }
    readFailed.current = true
    setWarning('Δεν διαβάστηκαν οι αποθηκευμένες κρατήσεις. Η λίστα ξεκινά κενή και οι αλλαγές δεν θα αποθηκευτούν.')
  }, [])

  useLayoutEffect(() => {
    if (!changed || readFailed.current) return
    try {
      window.localStorage.setItem(key, JSON.stringify(rows))
      setWarning('')
    } catch {
      setWarning('Η αλλαγή ισχύει μόνο σε αυτή τη σελίδα. Δεν αποθηκεύτηκε.')
    }
  }, [rows, changed])

  function reserve(slot: number, size: number) {
    setBookings(current => {
      const next = [...current.rows, { slot, size }]
      return validList(next) ? { rows: next, changed: true } : current
    })
  }

  function cancel(index: number) {
    const group = rows[index]
    setBookings(current => {
      if (!group || current.rows[index] !== group) return current
      return { rows: current.rows.filter((_, i) => i !== index), changed: true }
    })
  }

  return { rows, left: available(rows), reserve, cancel, warning }
}
