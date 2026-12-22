import './original.css'
import './style.css'
import type { ReactNode } from 'react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Εργαστήριο επισκευών | Αναζήτηση και διαχείριση συσκευών',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="el">
      <body>{children}</body>
    </html>
  )
}
