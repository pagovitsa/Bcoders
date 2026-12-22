import './original.css'
import './style.css'
import type { ReactNode } from 'react'

export const metadata = {
  title: 'Δημοτική Βιβλιοθήκη — Κατάλογος και δανεισμοί',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="el">
      <body>{children}</body>
    </html>
  )
}
