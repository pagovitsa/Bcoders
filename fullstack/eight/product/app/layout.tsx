import type { ReactNode } from 'react'
import './garden.css'

export const metadata = { title: 'Πότισμα · Κοινόχρηστος κήπος' }

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="el"><body>{children}</body></html>
}
