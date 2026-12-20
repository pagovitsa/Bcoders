import { useEffect, useRef, useState } from 'react'
import { initial, isLabel, paints, scenes, type Draft } from './model'

const storageKey = 'reed:poster:v1'
const fresh = { edits: [initial], index: 0, stored: false }

function validLabels({ title, venue }: Draft) {
  return isLabel(title) && isLabel(venue)
}

function restore(): Draft | null {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw || raw.length > 1024) return null
    const { title, venue, art, palette, intensity, bonus } = JSON.parse(raw)
    const draft = { title, venue, art, palette, intensity, bonus }
    if (validLabels(draft) && typeof bonus === 'boolean'
      && Number.isInteger(art) && art >= 0 && art < scenes.length
      && Number.isInteger(palette) && palette >= 0 && palette < paints.length
      && Number.isInteger(intensity) && intensity >= 1 && intensity <= 9) return draft
  } catch {
    // Missing storage permission and malformed JSON both leave a fresh canvas.
  }
  return null
}

function persist(draft: Draft) {
  if (!validLabels(draft)) return false
  try {
    localStorage.setItem(storageKey, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

function download(poster: SVGSVGElement) {
  // The XML serializer supplies xmlns from the SVG namespace on the cloned root.
  const copy = poster.cloneNode(true) as SVGSVGElement
  copy.removeAttribute('xmlns')
  const xml = new XMLSerializer().serializeToString(copy)
  const link = document.createElement('a')
  link.download = 'kyma-18.07.2027.svg'
  link.href = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }))
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000)
}

export function useStudio() {
  const posterRef = useRef<SVGSVGElement>(null)
  const [{ edits, index, stored }, setHistory] = useState(fresh)
  const state = edits[index]
  const canSave = validLabels(state)
  const canUndo = index > 0
  const canRedo = index + 1 < edits.length

  useEffect(() => {
    const saved = restore()
    if (saved) {
      setHistory(current => current === fresh ? { edits: [saved], index: 0, stored: true } : current)
    }
  }, [])

  function move(next: Draft[], position: number) {
    setHistory({ edits: next, index: position, stored: persist(next[position]) })
  }

  function change(patch: Partial<Draft>) {
    const keys = Object.keys(patch) as (keyof Draft)[]
    if (keys.every(key => patch[key] === state[key])) return
    const next = edits.slice(Math.max(0, index - 99), index + 1)
    next.push({ ...state, ...patch })
    move(next, next.length - 1)
  }

  function save() {
    if (canSave && posterRef.current) download(posterRef.current)
  }

  return {
    state, posterRef, change, stored, canUndo, canRedo, canSave, save,
    undo() { if (canUndo) move(edits, index - 1) },
    redo() { if (canRedo) move(edits, index + 1) },
    reset() { change(initial) },
  }
}
