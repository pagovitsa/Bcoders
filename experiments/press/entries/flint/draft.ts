import { palettes, plates } from "./series"
import type { Draft } from "./spec"

export const initial: Draft = {
  title: "Ηχώ", venue: "Τεχνόπολη", art: 0, palette: 0, intensity: 5, slips: false,
}

export function same(a: Draft, b: Draft) {
  return a.title === b.title && a.venue === b.venue && a.art === b.art &&
    a.palette === b.palette && a.intensity === b.intensity && a.slips === b.slips
}

// Limit stored and pasted names to one line of XML-compatible text.
export function validField(value: unknown): value is string {
  return typeof value === "string" && value.length <= 36 && !!value.trim() &&
    !/[^\t\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(value)
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max
}

function decode(raw: string): Draft | null {
  const parsed: Partial<Draft> | null = JSON.parse(raw)
  if (!parsed) return null
  const { title, venue, art, palette, intensity, slips } = parsed
  if (validField(title) && validField(venue) && typeof slips === "boolean" &&
    inRange(art, 0, plates.length - 1) && inRange(palette, 0, palettes.length - 1) &&
    inRange(intensity, 1, 9)) {
    return { title, venue, art, palette, intensity, slips }
  }
  return null
}

const key = "flint:kyma:v1"
const offline = "Χωρίς αποθήκευση"

export function loadDraft() {
  let raw: string | null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return { draft: initial, status: offline }
  }
  if (raw === null) return { draft: initial, status: "Νέο προσχέδιο" }
  try {
    const draft = decode(raw)
    if (draft) return { draft, status: "Τοπικό προσχέδιο" }
  } catch {
    // Keep an unreadable draft intact until the first valid edit.
  }
  return { draft: initial, status: "Αδυναμία ανάκτησης" }
}

export function saveDraft(draft: Draft) {
  if (!validField(draft.title) || !validField(draft.venue)) return "Έλεγξε τα στοιχεία"
  try {
    localStorage.setItem(key, JSON.stringify(draft))
    return "Αποθηκεύτηκε τοπικά"
  } catch {
    return offline
  }
}
