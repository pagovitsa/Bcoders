"use client"

import { useEffect, useRef, useState } from "react"
import { Desk } from "./Desk"
import { Poster } from "./Poster"
import { palettes, performers, type Draft } from "./design"

const storageKey = "coral:kyma:v1"
const initial: Draft = {
  title: "Ηχώ", venue: "Τεχνόπολη", art: 0, palette: 0, intensity: 5, bonus: false,
}

function isLabel(value: unknown): value is string {
  return typeof value === "string" && value.length <= 36 && !!value.trim() && !/[\r\n]/.test(value)
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max
}

function restore(value: unknown): Draft {
  if (!value || typeof value !== "object") return initial
  const { title, venue, art, palette, intensity, bonus } = value as Partial<Draft>
  if (isLabel(title) && isLabel(venue) && inRange(art, 0, performers.length - 1) &&
      inRange(palette, 0, palettes.length - 1) && inRange(intensity, 1, 9) &&
      typeof bonus === "boolean") {
    return { title, venue, art, palette, intensity, bonus }
  }
  return initial
}

const keys = Object.keys(initial) as (keyof Draft)[]
function same(a: Draft, b: Draft) {
  return keys.every(key => a[key] === b[key])
}

function saveSvg(svg: SVGSVGElement) {
  // XMLSerializer supplies xmlns from the SVG namespace, including after a client render.
  const data = new XMLSerializer().serializeToString(svg)
  const url = URL.createObjectURL(new Blob([data], { type: "image/svg+xml" }))
  const link = document.createElement("a")
  link.href = url
  link.download = "kyma-18-07-2027.svg"
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
}

export default function Studio() {
  const [history, setHistory] = useState({ edits: [initial], index: 0 })
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState("")
  const poster = useRef<SVGSVGElement>(null)
  const { edits, index } = history
  const draft = edits[index]
  const valid = isLabel(draft.title) && isLabel(draft.venue)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) setHistory({ edits: [restore(JSON.parse(saved))], index: 0 })
    } catch {
      // Start with the printable example even if storage is blocked or malformed.
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    if (!valid) {
      setStatus("Λείπουν στοιχεία")
      return
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft))
      setStatus("Αποθηκεύτηκε τοπικά")
    } catch {
      setStatus("Χωρίς τοπική αποθήκευση")
    }
  }, [ready, valid, draft])

  function patch(changes: Partial<Draft>) {
    setHistory(current => {
      const { edits, index } = current
      const next = { ...edits[index], ...changes }
      if (same(next, edits[index])) return current
      const past = edits.slice(Math.max(0, index - 199), index + 1)
      return { edits: [...past, next], index: past.length }
    })
  }

  function step(direction: -1 | 1) {
    setHistory(({ edits, index }) => ({
      edits,
      index: Math.max(0, Math.min(edits.length - 1, index + direction)),
    }))
  }

  function download() {
    if (!valid || !poster.current) return
    try {
      saveSvg(poster.current)
      setStatus("Η λήψη ξεκίνησε")
    } catch {
      setStatus("Η λήψη απέτυχε")
    }
  }

  return (
    <Desk
      draft={draft}
      patch={patch}
      canUndo={index > 0}
      canRedo={index < edits.length - 1}
      canReset={!same(draft, initial)}
      undo={() => step(-1)}
      redo={() => step(1)}
      reset={() => patch(initial)}
      download={download}
      status={status}
      poster={<Poster ref={poster} draft={draft} />}
    />
  )
}
