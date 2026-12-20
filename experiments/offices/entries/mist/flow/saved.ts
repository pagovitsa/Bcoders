import { useEffect, useRef, useState } from "react"

const key = "r04-mist-flow"
const memoryOnly = "Η αποθήκευση δεν είναι διαθέσιμη. Οι αλλαγές θα χαθούν όταν κλείσετε ή ανανεώσετε τη σελίδα."

type Saved = [number[], (next: number[]) => void, string]

export function useSaved(initial: number[], valid: (raw: unknown) => boolean): Saved {
  const [value, setValue] = useState(initial)
  const [message, setMessage] = useState("")
  // undefined before first read, null after failure. Never retry a failed read.
  const store = useRef<Storage | null | undefined>(undefined)

  useEffect(() => {
    if (store.current !== undefined) return
    let raw: string | null
    try {
      const storage = window.localStorage
      raw = storage.getItem(key)
      store.current = storage
    } catch {
      store.current = null
      setMessage(memoryOnly)
      return
    }

    if (raw === null) return
    try {
      const parsed = JSON.parse(raw)
      if (valid(parsed)) setValue(parsed)
    } catch {
      // Invalid JSON leaves the default intact until the user's first edit.
    }
  }, [initial, valid])

  function save(next: number[]) {
    setValue(next)
    try {
      if (store.current) {
        store.current.setItem(key, JSON.stringify(next))
        return
      }
    } catch {
      // Continue this session in memory if a write fails.
    }
    store.current = null
    setMessage(memoryOnly)
  }

  return [value, save, message]
}
