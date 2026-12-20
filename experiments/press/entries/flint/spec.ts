import type { Ref } from "react"

export type Draft = {
  title: string
  venue: string
  art: number
  palette: number
  intensity: number
  slips: boolean
}

export type Ink = { paper: string; ink: string; red: string; gold: string }
export type ArtProps = { colors: Ink; intensity: number }
export type PosterProps = { draft: Draft; svgRef: Ref<SVGSVGElement> }

export type PanelProps = PosterProps & {
  edit: (change: Partial<Draft>) => void
  undo?: () => void
  redo?: () => void
  reset?: () => void
  download?: () => void
  status: string
}
