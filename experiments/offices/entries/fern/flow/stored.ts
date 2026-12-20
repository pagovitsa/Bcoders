import { useLayoutEffect, useRef, useState } from "react"

const key = "r04-fern-flow"
const offline = "Η αποθήκευση δεν είναι διαθέσιμη. Οι αλλαγές ισχύουν μέχρι την ανανέωση της σελίδας."

export function useStored(initial: number[], valid: (raw: unknown) => raw is number[]) {
  const [values, setValues] = useState(initial)
  const [warning, setWarning] = useState("")
  const access = useRef<"pending" | "ready" | "blocked">("pending")

  useLayoutEffect(() => {
    if (access.current !== "pending") return
    let text: string | null
    try {
      text = window.localStorage.getItem(key)
      access.current = "ready"
    } catch {
      access.current = "blocked"
      setWarning(offline)
      return
    }
    if (text === null) return
    try {
      const parsed: unknown = JSON.parse(text)
      if (valid(parsed)) setValues(parsed)
    } catch {
      // Discard malformed JSON. Only an explicit edit can replace it.
    }
  }, [initial, valid])

  function save(next: number[]) {
    setValues(next)
    if (access.current !== "ready") return
    try {
      window.localStorage.setItem(key, JSON.stringify(next))
    } catch {
      access.current = "blocked"
      setWarning(offline)
    }
  }

  return [values, save, warning] as const
}
