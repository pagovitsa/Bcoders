import type { ReactNode } from "react"
import { Cat } from "./Cat"
import { Heron, Octopus } from "./Others"

export type Draft = {
  title: string
  venue: string
  art: number
  palette: number
  intensity: number
  bonus: boolean
}

export type Palette = {
  name: string
  paper: string
  ink: string
  pop: string
  accent: string
}

export const palettes: Palette[] = [
  { name: "Λιακάδα", paper: "#FFF0CE", ink: "#161629", pop: "#FF5329", accent: "#345BDF" },
  { name: "Τσιχλόφουσκα", paper: "#FBD0E1", ink: "#441747", pop: "#EE2667", accent: "#088D70" },
  { name: "Νύχτα", paper: "#122450", ink: "#FFF4D8", pop: "#FF6F9B", accent: "#3CC5BD" },
]

export type ArtProps = { p: Palette; intensity: number }

export const performers = [
  { name: "Γάτα", Art: Cat },
  { name: "Ερωδιός", Art: Heron },
  { name: "Χταπόδι", Art: Octopus },
]

export type DeskProps = {
  draft: Draft
  patch: (values: Partial<Draft>) => void
  undo: () => void
  redo: () => void
  reset: () => void
  download: () => void
  canUndo: boolean
  canRedo: boolean
  canReset: boolean
  status: string
  poster: ReactNode
}
