import './original.css'
import './style.css'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Δημοτική βιβλιοθήκη — Κατάλογος και δανεισμοί',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="el">
      <body>{children}</body>
    </html>
  )
}
