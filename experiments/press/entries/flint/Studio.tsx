"use client"

import { useEffect, useRef, useState } from "react"
import { Panel } from "./Panel"
import { initial, loadDraft, same, saveDraft, validField } from "./draft"
import type { Draft } from "./spec"

const first = { entries: [initial], index: 0, status: "Νέο προσχέδιο" }

function downloadPoster(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true) as SVGSVGElement
  // XMLSerializer supplies the SVG namespace even for a client-created node.
  copy.removeAttribute("xmlns")
  const xml = new XMLSerializer().serializeToString(copy)
  const file = new Blob([xml], { type: "image/svg+xml" })
  const url = URL.createObjectURL(file)
  try {
    const link = document.createElement("a")
    link.download = "kyma-18.07.2027.svg"
    link.href = url
    link.click()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
}

export default function Studio() {
  const svgRef = useRef<SVGSVGElement>(null)
  const [{ entries, index, status }, setHistory] = useState(first)
  const draft = entries[index]

  useEffect(() => {
    const stored = loadDraft()
    setHistory(current => current === first
      ? { entries: [stored.draft], index: 0, status: stored.status }
      : current)
  }, [])

  function show(next: Draft[], position: number) {
    setHistory({ entries: next, index: position, status: saveDraft(next[position]) })
  }

  function edit(change: Partial<Draft>) {
    const next = { ...draft, ...change }
    if (same(draft, next)) return
    const stack = entries.slice(Math.max(0, index - 127), index + 1)
    stack.push(next)
    show(stack, stack.length - 1)
  }

  function download() {
    if (!svgRef.current) return
    try {
      downloadPoster(svgRef.current)
      setHistory(current => ({ ...current, status: "Η λήψη ξεκίνησε" }))
    } catch {
      setHistory(current => ({ ...current, status: "Αδυναμία λήψης" }))
    }
  }

  return (
    <Panel draft={draft} svgRef={svgRef} status={status} edit={edit}
      undo={index > 0 ? () => show(entries, index - 1) : undefined}
      redo={index + 1 < entries.length ? () => show(entries, index + 1) : undefined}
      reset={same(draft, initial) ? undefined : () => edit(initial)}
      download={validField(draft.title) && validField(draft.venue) ? download : undefined}/>
  )
}
