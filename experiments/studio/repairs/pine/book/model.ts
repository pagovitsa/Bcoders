import { useEffect, useRef, useState } from 'react'

export const sessions = [
  { day: 'Σάββατο 12', time: '10:00' },
  { day: 'Σάββατο 12', time: '14:00' },
  { day: 'Κυριακή 13', time: '10:00' },
  { day: 'Κυριακή 13', time: '14:00' },
]

const initial = [4, 2, 0, 5]
const storageKey = 'pine-ichnos-v1'
const currency = new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' })
export const euros = (cents: number) => currency.format(cents / 100)
const charge = (size: number) => size * 2450 * (size >= 3 ? 9 : 10) / 10

type Group = { id: number, slot: number, size: number }
type Ledger = { groups: Group[], edited: boolean }

function remaining(groups: Group[]) {
  const left = initial.slice()
  for (const group of groups) left[group.slot] -= group.size
  return left
}

function validBookings(value: unknown): value is Group[] {
  if (!Array.isArray(value) || value.length > initial.reduce((a, b) => a + b, 0)) return false
  const ids = new Set<number>()
  for (const group of value) {
    if (!group || typeof group !== 'object' || Object.keys(group).length !== 3) return false
    const { id, slot, size } = group
    if (!Number.isSafeInteger(id) || id < 1 || ids.has(id)) return false
    if (!Number.isInteger(slot) || slot < 0 || slot >= initial.length) return false
    if (!Number.isInteger(size) || size < 1 || size > 4) return false
    ids.add(id)
  }
  return remaining(value).every(n => n >= 0)
}

export function usePlanner() {
  const [ledger, setLedger] = useState<Ledger>({ groups: [], edited: false })
  const [warning, setWarning] = useState('')
  const [slot, chooseSlot] = useState(0)
  const [size, chooseSize] = useState(1)
  const readFailed = useRef(false)

  useEffect(() => {
    if (readFailed.current) return
    let saved: string | null
    try {
      saved = localStorage.getItem(storageKey)
    } catch {
      readFailed.current = true
      setWarning('Δεν ήταν δυνατή η ανάκτηση των κρατήσεων. Οι αλλαγές σου δεν θα αποθηκευτούν και θα χαθούν αν ανανεώσεις τη σελίδα.')
      return
    }
    try {
      if (saved === null) return
      const groups: unknown = JSON.parse(saved)
      if (!validBookings(groups)) {
        setWarning('Οι αποθηκευμένες ομάδες δεν είναι έγκυρες. Η λίστα κρατήσεων ξεκινά κενή.')
        return
      }
      setLedger(current => current.edited ? current : { groups, edited: false })
    } catch {
      setWarning('Δεν ήταν δυνατή η ανάκτηση των κρατήσεων. Μπορείς να ξεκινήσεις με κενή λίστα.')
    }
  }, [])

  useEffect(() => {
    if (!ledger.edited || readFailed.current) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(ledger.groups))
      setWarning('')
    } catch {
      setWarning('Η λίστα άλλαξε, αλλά δεν αποθηκεύτηκε. Η αλλαγή θα χαθεί αν ανανεώσεις τη σελίδα.')
    }
  }, [ledger])

  function reserve() {
    setLedger(current => {
      if (remaining(current.groups)[slot] < size) return current
      let id = 1
      while (current.groups.some(group => group.id === id)) id++
      return { groups: [...current.groups, { id, slot, size }], edited: true }
    })
  }

  function cancel(id: number) {
    setLedger(current => ({
      groups: current.groups.filter(group => group.id !== id),
      edited: true,
    }))
  }

  const left = remaining(ledger.groups)
  const bookings = ledger.groups.map(group => ({ ...group, cents: charge(group.size) }))
  return {
    slot, chooseSlot, size, chooseSize, left, quote: charge(size), fits: left[slot] >= size,
    reserve, cancel, bookings, warning,
  }
}
