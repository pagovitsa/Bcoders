import { useEffect, useRef, useState } from "react"

const key = "r04-reef-tile"

export function useStored(initial: number[], valid: (a: number[]) => boolean):
  [number[], (next: number[]) => void, string] {
  const [values, setValues] = useState(initial)
  const [warning, setWarning] = useState("")
  const access = useRef<"pending" | "ready" | "locked">("pending")

  useEffect(() => {
    if (access.current !== "pending") return
    let raw: string | null
    try {
      raw = window.localStorage.getItem(key)
    } catch {
      access.current = "locked"
      setWarning("Η ανάκτηση απέτυχε. Οι αλλαγές θα ισχύουν μόνο μέχρι να κλείσεις ή να ανανεώσεις τη σελίδα.")
      return
    }

    access.current = "ready"
    if (raw === null) return
    try {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.every(Number.isInteger) && valid(parsed)) {
        setValues(parsed)
      }
    } catch {
      // Invalid JSON. Preserve the stored value until the user makes an edit.
    }
  }, [initial, valid])

  function save(next: number[]) {
    setValues(next)
    if (access.current !== "ready") return
    try {
      window.localStorage.setItem(key, JSON.stringify(next))
      setWarning("")
    } catch {
      setWarning("Αδυναμία αποθήκευσης. Με την ανανέωση θα χαθούν οι τελευταίες αλλαγές.")
    }
  }

  return [values, save, warning]
}
