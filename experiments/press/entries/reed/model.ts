export type Draft = {
  title: string
  venue: string
  art: number
  palette: number
  intensity: number
  bonus: boolean
}

export type Paint = {
  paper: string
  ink: string
  accent: string
  mid: string
  light: string
}

export const initial: Draft = {
  title: 'Ηχώ', venue: 'Τεχνόπολη', art: 0, palette: 0, intensity: 5, bonus: false,
}

export const paints: Paint[] = [
  { paper: '#fff3d4', ink: '#132686', accent: '#fa4525', mid: '#2586d9', light: '#ffbd30' },
  { paper: '#ddf7e6', ink: '#431636', accent: '#e32a6b', mid: '#078b87', light: '#ffb17c' },
  { paper: '#161739', ink: '#fff3dd', accent: '#c4f34c', mid: '#5045df', light: '#ff8196' },
]

export const scenes = ['Βουτιά', 'Σερενάτα', 'Τροχιά']
export const colors = ['Αιγαίο', 'Κήπος', 'Νύχτα']

// Exclude line breaks, invalid XML characters and unpaired surrogates.
export function isLabel(value: unknown) {
  return typeof value === 'string' && value.length <= 36 && value.trim().length > 0
    && !/[\u0000-\u0008\u000A-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u.test(value)
}
